import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/src/lib/prisma";
import { requireAuth } from "@/src/lib/require-auth";
import { invalidateDashboardCache } from "@/src/lib/dashboard-cache";

const createExpenseSchema = z.object({
  amount: z.number().positive("Amount must be greater than 0"),

  categoryId: z.string().min(1, "Category is required"),

  date: z.coerce.date(),

  note: z
    .string()
    .trim()
    .max(500, "Note must be less than 500 characters")
    .optional(),
});

// Helper: invalidate dashboard cache safely
async function safelyInvalidateDashboardCache(userId: string) {
  try {
    await invalidateDashboardCache(userId);
  } catch (error) {
    console.error("Dashboard cache invalidation error:", error);
  }
}

// POST - Create Expense
export async function POST(request: Request) {
  try {
    const userId = await requireAuth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const result = createExpenseSchema.safeParse(body);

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

    const { amount, categoryId, date, note } = result.data;

    const category = await prisma.category.findFirst({
      where: {
        id: categoryId,
        userId,
      },
    });

    if (!category) {
      return NextResponse.json(
        { success: false, message: "Category not found" },
        { status: 404 }
      );
    }

    const expense = await prisma.expense.create({
      data: {
        userId,
        categoryId,
        amount,
        date,
        note: note || null,
      },
      include: {
        category: true,
      },
    });

    // Invalidate cache only after successful creation
    await safelyInvalidateDashboardCache(userId);

    return NextResponse.json(
      {
        success: true,
        message: "Expense created successfully",
        expense,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create expense error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong" },
      { status: 500 }
    );
  }
}

// GET - Get Expenses
export async function GET(request: Request) {
  try {
    const userId = await requireAuth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);

    const categoryId = searchParams.get("categoryId");
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    if (categoryId) {
      const category = await prisma.category.findFirst({
        where: {
          id: categoryId,
          userId,
        },
      });

      if (!category) {
        return NextResponse.json(
          { success: false, message: "Category not found" },
          { status: 404 }
        );
      }
    }

    let fromDate: Date | undefined;
    let toDate: Date | undefined;

    if (from) {
      const parsedFromDate = new Date(`${from}T00:00:00.000Z`);

      if (Number.isNaN(parsedFromDate.getTime())) {
        return NextResponse.json(
          { success: false, message: "Invalid 'from' date." },
          { status: 400 }
        );
      }

      fromDate = parsedFromDate;
    }

    if (to) {
      const parsedToDate = new Date(`${to}T23:59:59.999Z`);

      if (Number.isNaN(parsedToDate.getTime())) {
        return NextResponse.json(
          { success: false, message: "Invalid 'to' date." },
          { status: 400 }
        );
      }

      toDate = parsedToDate;
    }

    if (fromDate && toDate && fromDate > toDate) {
      return NextResponse.json(
        {
          success: false,
          message: "'from' date cannot be after 'to' date.",
        },
        { status: 400 }
      );
    }

    const where = {
      userId,
      ...(categoryId ? { categoryId } : {}),
      ...(fromDate || toDate
        ? {
            date: {
              ...(fromDate ? { gte: fromDate } : {}),
              ...(toDate ? { lte: toDate } : {}),
            },
          }
        : {}),
    };

    const expenses = await prisma.expense.findMany({
      where,
      include: {
        category: true,
      },
      orderBy: {
        date: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      count: expenses.length,
      expenses,
    });
  } catch (error) {
    console.error("Get expenses error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong" },
      { status: 500 }
    );
  }
}

// DELETE - Delete All Expenses
export async function DELETE() {
  try {
    const userId = await requireAuth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const result = await prisma.expense.deleteMany({
      where: {
        userId,
      },
    });

    // Invalidate cache after successful deletion
    await safelyInvalidateDashboardCache(userId);

    return NextResponse.json({
      success: true,
      message: "All expenses deleted successfully",
      deletedCount: result.count,
    });
  } catch (error) {
    console.error("Delete all expenses error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong" },
      { status: 500 }
    );
  }
}
