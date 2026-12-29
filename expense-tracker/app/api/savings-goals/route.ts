
import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/src/generated/prisma/client";

import { prisma } from "@/src/lib/prisma";
import { requireAuth } from "@/src/lib/require-auth";
import { invalidateDashboardCache } from "@/src/lib/dashboard-cache";

const createSavingGoalSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Goal name is required")
    .max(100, "Goal name must be less than 100 characters"),

  description: z
    .string()
    .trim()
    .max(500, "Description must be less than 500 characters")
    .optional(),

  targetAmount: z.number().positive(
    "Target amount must be greater than 0"
  ),

  targetDate: z.coerce.date(),

  category: z.string().trim().optional(),

  icon: z.string().trim().optional(),
});

async function safelyInvalidateDashboardCache(userId: string) {
  try {
    await invalidateDashboardCache(userId);
  } catch (error) {
    console.error("Dashboard cache invalidation error:", error);
  }
}

// POST - Create Saving Goal
export async function POST(request: Request) {
  try {
    const userId = await requireAuth();

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
        },
        { status: 401 }
      );
    }

    const body = await request.json();
    const result = createSavingGoalSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid input",
          errors: result.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const {
      name,
      description,
      targetAmount,
      targetDate,
      category,
      icon,
    } = result.data;

    const goal = await prisma.savingGoal.create({
      data: {
        userId,
        name,
        description: description || null,
        targetAmount: new Prisma.Decimal(targetAmount),
        targetDate,
        category: category || null,
        icon: icon || null,
      },
    });

    await safelyInvalidateDashboardCache(userId);

    return NextResponse.json(
      {
        success: true,
        message: "Saving goal created successfully",
        goal,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create saving goal error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong",
      },
      { status: 500 }
    );
  }
}

// GET - Get All Saving Goals
export async function GET() {
  try {
    const userId = await requireAuth();

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
        },
        { status: 401 }
      );
    }

    const goals = await prisma.savingGoal.findMany({
      where: {
        userId,
      },
      include: {
        contributions: {
          select: {
            amount: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const formattedGoals = goals.map((goal) => {
      const currentAmount = goal.contributions.reduce(
        (total, contribution) =>
          total.plus(contribution.amount),
        new Prisma.Decimal(0)
      );

      const targetAmount = new Prisma.Decimal(goal.targetAmount);

      const remainingAmount = Prisma.Decimal.max(
        targetAmount.minus(currentAmount),
        0
      );

      const progress =
        targetAmount.isZero()
          ? 0
          : Number(
              currentAmount
                .div(targetAmount)
                .mul(100)
                .toFixed(2)
            );

      const { contributions, ...goalDetails } = goal;

      return {
        ...goalDetails,
        targetAmount: targetAmount.toString(),
        currentAmount: currentAmount.toString(),
        remainingAmount: remainingAmount.toString(),
        progress,
      };
    });

    return NextResponse.json({
      success: true,
      count: formattedGoals.length,
      goals: formattedGoals,
    });
  } catch (error) {
    console.error("Get saving goals error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong",
      },
      { status: 500 }
    );
  }
}
