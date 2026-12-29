
import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/src/generated/prisma/client";

import { prisma } from "@/src/lib/prisma";
import { requireAuth } from "@/src/lib/require-auth";
import { invalidateDashboardCache } from "@/src/lib/dashboard-cache";

const createContributionSchema = z.object({
  amount: z.number().positive("Amount must be greater than 0"),

  contributionDate: z.coerce.date(),

  note: z
    .string()
    .trim()
    .max(500, "Note must be less than 500 characters")
    .optional(),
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

// POST - Add Contribution
export async function POST(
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

    const result = createContributionSchema.safeParse(body);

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

    const { amount, contributionDate, note } = result.data;

    const contributionAmount = new Prisma.Decimal(amount);

    // Retry serialization conflicts caused by concurrent requests.
    let contribution;
    let goalCompleted = false;

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const transactionResult = await prisma.$transaction(
          async (tx) => {
            const goal = await tx.savingGoal.findFirst({
              where: {
                id,
                userId,
              },
            });

            if (!goal) {
              throw new Error("GOAL_NOT_FOUND");
            }

            if (goal.status !== "ACTIVE") {
              throw new Error("GOAL_NOT_ACTIVE");
            }

            const aggregate = await tx.savingContribution.aggregate({
              where: {
                goalId: id,
              },
              _sum: {
                amount: true,
              },
            });

            const currentAmount =
              aggregate._sum.amount ?? new Prisma.Decimal(0);

            const remainingAmount =
              new Prisma.Decimal(goal.targetAmount).minus(currentAmount);

            if (contributionAmount.greaterThan(remainingAmount)) {
              throw new Error("AMOUNT_EXCEEDS_REMAINING");
            }

            const newTotal = currentAmount.plus(contributionAmount);

            const createdContribution =
              await tx.savingContribution.create({
                data: {
                  goalId: id,
                  amount: contributionAmount,
                  contributionDate,
                  note: note || null,
                },
              });

            const completed = newTotal.equals(goal.targetAmount);

            if (completed) {
              await tx.savingGoal.update({
                where: {
                  id,
                },
                data: {
                  status: "COMPLETED",
                },
              });
            }

            return {
              contribution: createdContribution,
              goalCompleted: completed,
            };
          },
          {
            isolationLevel:
              Prisma.TransactionIsolationLevel.Serializable,
          }
        );

        contribution = transactionResult.contribution;
        goalCompleted = transactionResult.goalCompleted;

        break;
      } catch (error) {
        const isSerializationConflict =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2034";

        if (isSerializationConflict && attempt < 2) {
          continue;
        }

        throw error;
      }
    }

    if (!contribution) {
      throw new Error("CONTRIBUTION_CREATION_FAILED");
    }

    await safelyInvalidateDashboardCache(userId);

    return NextResponse.json(
      {
        success: true,
        message: goalCompleted
          ? "Contribution added. Savings goal completed!"
          : "Contribution added successfully",
        contribution,
        goalCompleted,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "GOAL_NOT_FOUND") {
        return NextResponse.json(
          { success: false, message: "Saving goal not found" },
          { status: 404 }
        );
      }

      if (error.message === "GOAL_NOT_ACTIVE") {
        return NextResponse.json(
          {
            success: false,
            message: "Contributions are allowed only for active goals",
          },
          { status: 400 }
        );
      }

      if (error.message === "AMOUNT_EXCEEDS_REMAINING") {
        return NextResponse.json(
          {
            success: false,
            message: "Contribution exceeds the remaining target amount",
          },
          { status: 400 }
        );
      }
    }

    console.error("Create contribution error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong" },
      { status: 500 }
    );
  }
}

// GET - Get Contribution History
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
      select: {
        id: true,
      },
    });

    if (!goal) {
      return NextResponse.json(
        { success: false, message: "Saving goal not found" },
        { status: 404 }
      );
    }

    const contributions = await prisma.savingContribution.findMany({
      where: {
        goalId: id,
      },
      orderBy: {
        contributionDate: "desc",
      },
    });

    const totalAmount = contributions.reduce(
      (total, contribution) =>
        total.plus(contribution.amount),
      new Prisma.Decimal(0)
    );

    return NextResponse.json({
      success: true,
      count: contributions.length,
      totalAmount: totalAmount.toString(),
      contributions,
    });
  } catch (error) {
    console.error("Get contributions error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong" },
      { status: 500 }
    );
  }
}
