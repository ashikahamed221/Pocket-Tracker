
import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/src/generated/prisma/client";

import { prisma } from "@/src/lib/prisma";
import { requireAuth } from "@/src/lib/require-auth";
import { invalidateDashboardCache } from "@/src/lib/dashboard-cache";

const updateSavingGoalSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .optional(),

  description: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional(),

  targetAmount: z.number().positive().optional(),

  targetDate: z.coerce.date().optional(),

  category: z.string().trim().nullable().optional(),

  icon: z.string().trim().nullable().optional(),

  status: z.enum([
    "ACTIVE",
    "PAUSED",
    "CANCELLED",
  ]).optional(),
});

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function safelyInvalidateDashboardCache(userId: string) {
  try {
    await invalidateDashboardCache(userId);
  } catch (error) {
    console.error("Dashboard cache invalidation error:", error);
  }
}

// GET - Get Single Saving Goal
export async function GET(
  request: Request,
  { params }: RouteContext
) {
  try {
    const userId = await requireAuth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    const goal = await prisma.savingGoal.findFirst({
      where: {
        id,
        userId,
      },
      include: {
        contributions: {
          orderBy: {
            contributionDate: "desc",
          },
        },
      },
    });

    if (!goal) {
      return NextResponse.json(
        { success: false, message: "Saving goal not found" },
        { status: 404 }
      );
    }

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

    const progress = Number(
      currentAmount.div(targetAmount).mul(100).toFixed(2)
    );

    return NextResponse.json({
      success: true,
      goal: {
        ...goal,
        targetAmount: targetAmount.toString(),
        currentAmount: currentAmount.toString(),
        remainingAmount: remainingAmount.toString(),
        progress,
      },
    });
  } catch (error) {
    console.error("Get saving goal error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong" },
      { status: 500 }
    );
  }
}

// PATCH - Update Saving Goal
export async function PATCH(
  request: Request,
  { params }: RouteContext
) {
  try {
    const userId = await requireAuth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    const body = await request.json();
    const result = updateSavingGoalSchema.safeParse(body);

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

    if (Object.keys(result.data).length === 0) {
      return NextResponse.json(
        { success: false, message: "No fields provided to update" },
        { status: 400 }
      );
    }

    const existingGoal = await prisma.savingGoal.findFirst({
      where: {
        id,
        userId,
      },
      include: {
        contributions: {
          select: {
            amount: true,
          },
        },
      },
    });

    if (!existingGoal) {
      return NextResponse.json(
        { success: false, message: "Saving goal not found" },
        { status: 404 }
      );
    }

    if (existingGoal.status === "COMPLETED") {
      return NextResponse.json(
        {
          success: false,
          message: "Completed goals cannot be updated",
        },
        { status: 400 }
      );
    }

    const currentAmount = existingGoal.contributions.reduce(
      (total, contribution) =>
        total.plus(contribution.amount),
      new Prisma.Decimal(0)
    );

    const updateData = result.data;

   

    if (updateData.targetAmount !== undefined) {
      const newTarget = new Prisma.Decimal(updateData.targetAmount);

      if (newTarget.lessThanOrEqualTo(currentAmount)) {
        return NextResponse.json(
          {
            success: false,
            message: "Target amount must be greater than the amount already saved",
          },
          { status: 400 }
        );
      }
    }

    const goal = await prisma.savingGoal.update({
      where: { id },
      data: {
        ...updateData,
        targetAmount:
          updateData.targetAmount !== undefined
            ? new Prisma.Decimal(updateData.targetAmount)
            : undefined,
      },
    });

    await safelyInvalidateDashboardCache(userId);

    return NextResponse.json({
      success: true,
      message: "Saving goal updated successfully",
      goal,
    });
  } catch (error) {
    console.error("Update saving goal error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong" },
      { status: 500 }
    );
  }
}

// DELETE - Delete Saving Goal
export async function DELETE(
  request: Request,
  { params }: RouteContext
) {
  try {
    const userId = await requireAuth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    const existingGoal = await prisma.savingGoal.findFirst({
      where: {
        id,
        userId,
      },
      select: {
        id: true,
      },
    });

    if (!existingGoal) {
      return NextResponse.json(
        { success: false, message: "Saving goal not found" },
        { status: 404 }
      );
    }

    await prisma.savingGoal.delete({
      where: {
        id,
      },
    });

    await safelyInvalidateDashboardCache(userId);

    return NextResponse.json({
      success: true,
      message: "Saving goal deleted successfully",
    });
  } catch (error) {
    console.error("Delete saving goal error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong" },
      { status: 500 }
    );
  }
}
