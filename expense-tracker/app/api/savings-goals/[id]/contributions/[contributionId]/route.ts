
import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/src/generated/prisma/client";

import { prisma } from "@/src/lib/prisma";
import { requireAuth } from "@/src/lib/require-auth";
import { invalidateDashboardCache } from "@/src/lib/dashboard-cache";

const updateContributionSchema = z.object({
  amount: z.number().positive(
    "Amount must be greater than 0"
  ).optional(),

  contributionDate: z.coerce.date().optional(),

  note: z
    .string()
    .trim()
    .max(500, "Note must be less than 500 characters")
    .nullable()
    .optional(),
});

type RouteContext = {
  params: Promise<{
    id: string;
    contributionId: string;
  }>;
};

async function safelyInvalidateDashboardCache(userId: string) {
  try {
    await invalidateDashboardCache(userId);
  } catch (error) {
    console.error("Dashboard cache invalidation error:", error);
  }
}

// PATCH - Update Contribution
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

    const { id, contributionId } = await params;

    const body = await request.json();
    const result = updateContributionSchema.safeParse(body);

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

    const updatedContribution = await prisma.$transaction(
      async (tx) => {
        // Lock the goal row so concurrent contribution changes
        // cannot calculate the same remaining balance.
        const lockedGoals = await tx.$queryRaw<
          { id: string; status: string; targetAmount: Prisma.Decimal }[]
        >`
          SELECT "id", "status", "targetAmount"
          FROM "SavingGoal"
          WHERE "id" = ${id}
            AND "userId" = ${userId}
          FOR UPDATE
        `;

        const goal = lockedGoals[0];

        if (!goal) {
          throw new Error("GOAL_NOT_FOUND");
        }

        if (
          goal.status !== "ACTIVE" &&
          goal.status !== "COMPLETED"
        ) {
          throw new Error("GOAL_NOT_ACTIVE");
        }

        const existingContribution =
          await tx.savingContribution.findFirst({
            where: {
              id: contributionId,
              goalId: id,
            },
          });

        if (!existingContribution) {
          throw new Error("CONTRIBUTION_NOT_FOUND");
        }

        const aggregate = await tx.savingContribution.aggregate({
          where: {
            goalId: id,
          },
          _sum: {
            amount: true,
          },
        });

        const currentTotal =
          aggregate._sum.amount ?? new Prisma.Decimal(0);

        const oldAmount = new Prisma.Decimal(
          existingContribution.amount
        );

        const newAmount =
          result.data.amount !== undefined
            ? new Prisma.Decimal(result.data.amount)
            : oldAmount;

        const newTotal = currentTotal
          .minus(oldAmount)
          .plus(newAmount);

        const targetAmount = new Prisma.Decimal(
          goal.targetAmount
        );

        if (newTotal.greaterThan(targetAmount)) {
          throw new Error("AMOUNT_EXCEEDS_REMAINING");
        }

        const contribution = await tx.savingContribution.update({
          where: {
            id: contributionId,
          },
          data: {
            ...(result.data.amount !== undefined
              ? { amount: newAmount }
              : {}),
            ...(result.data.contributionDate !== undefined
              ? { contributionDate: result.data.contributionDate }
              : {}),
            ...(result.data.note !== undefined
              ? { note: result.data.note }
              : {}),
          },
        });

        const newStatus = newTotal.equals(targetAmount)
          ? "COMPLETED"
          : "ACTIVE";

        await tx.savingGoal.update({
          where: {
            id,
          },
          data: {
            status: newStatus,
          },
        });

        return contribution;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      }
    );

    await safelyInvalidateDashboardCache(userId);

    return NextResponse.json({
      success: true,
      message: "Contribution updated successfully",
      contribution: updatedContribution,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "GOAL_NOT_FOUND") {
        return NextResponse.json(
          { success: false, message: "Saving goal not found" },
          { status: 404 }
        );
      }

      if (error.message === "CONTRIBUTION_NOT_FOUND") {
        return NextResponse.json(
          { success: false, message: "Contribution not found" },
          { status: 404 }
        );
      }

      if (error.message === "GOAL_NOT_ACTIVE") {
        return NextResponse.json(
          {
            success: false,
            message: "This goal cannot be updated",
          },
          { status: 400 }
        );
      }

      if (error.message === "AMOUNT_EXCEEDS_REMAINING") {
        return NextResponse.json(
          {
            success: false,
            message: "Contribution exceeds the goal target",
          },
          { status: 400 }
        );
      }
    }

    console.error("Update contribution error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong" },
      { status: 500 }
    );
  }
}

// DELETE - Delete Contribution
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

    const { id, contributionId } = await params;

    await prisma.$transaction(
      async (tx) => {
        const lockedGoals = await tx.$queryRaw<
          { id: string; status: string }[]
        >`
          SELECT "id", "status"
          FROM "SavingGoal"
          WHERE "id" = ${id}
            AND "userId" = ${userId}
          FOR UPDATE
        `;

        const goal = lockedGoals[0];

        if (!goal) {
          throw new Error("GOAL_NOT_FOUND");
        }

        if (
          goal.status !== "ACTIVE" &&
          goal.status !== "COMPLETED"
        ) {
          throw new Error("GOAL_NOT_ACTIVE");
        }

        const contribution =
          await tx.savingContribution.findFirst({
            where: {
              id: contributionId,
              goalId: id,
            },
          });

        if (!contribution) {
          throw new Error("CONTRIBUTION_NOT_FOUND");
        }

        await tx.savingContribution.delete({
          where: {
            id: contributionId,
          },
        });

        const aggregate = await tx.savingContribution.aggregate({
          where: {
            goalId: id,
          },
          _sum: {
            amount: true,
          },
        });

        const currentTotal =
          aggregate._sum.amount ?? new Prisma.Decimal(0);

        const newStatus = currentTotal.equals(
          new Prisma.Decimal(
            (await tx.savingGoal.findUniqueOrThrow({
              where: { id },
              select: { targetAmount: true },
            })).targetAmount
          )
        )
          ? "COMPLETED"
          : "ACTIVE";

        await tx.savingGoal.update({
          where: {
            id,
          },
          data: {
            status: newStatus,
          },
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      }
    );

    await safelyInvalidateDashboardCache(userId);

    return NextResponse.json({
      success: true,
      message: "Contribution deleted successfully",
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "GOAL_NOT_FOUND") {
        return NextResponse.json(
          { success: false, message: "Saving goal not found" },
          { status: 404 }
        );
      }

      if (error.message === "CONTRIBUTION_NOT_FOUND") {
        return NextResponse.json(
          { success: false, message: "Contribution not found" },
          { status: 404 }
        );
      }

      if (error.message === "GOAL_NOT_ACTIVE") {
        return NextResponse.json(
          { success: false, message: "This goal cannot be updated" },
          { status: 400 }
        );
      }
    }

    console.error("Delete contribution error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong" },
      { status: 500 }
    );
  }
}
