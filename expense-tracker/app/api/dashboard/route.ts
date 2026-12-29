import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/src/generated/prisma/client";

import { prisma } from "@/src/lib/prisma";
import { requireAuth } from "@/src/lib/require-auth";
import { redis } from "@/src/lib/redis";

const dashboardQuerySchema = z
  .object({
    month: z
      .string()
      .regex(
        /^\d{4}-(0[1-9]|1[0-2])$/,
        "Month must be in YYYY-MM format"
      )
      .optional(),

    from: z
      .string()
      .regex(
        /^\d{4}-\d{2}-\d{2}$/,
        "From date must be in YYYY-MM-DD format"
      )
      .optional(),

    to: z
      .string()
      .regex(
        /^\d{4}-\d{2}-\d{2}$/,
        "To date must be in YYYY-MM-DD format"
      )
      .optional(),
  })
  .refine(
    (data) => {
      if (data.from && data.to) {
        return data.from <= data.to;
      }

      return true;
    },
    {
      message: "From date cannot be after To date",
      path: ["from"],
    }
  );

export async function GET(request: Request) {
  try {
    // --------------------------------
    // 1. Authentication
    // --------------------------------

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

    // --------------------------------
    // 2. Read month query parameter
    // --------------------------------

    const { searchParams } = new URL(request.url);

    const result = dashboardQuerySchema.safeParse({
      month: searchParams.get("month") ?? undefined,
      from: searchParams.get("from") ?? undefined,
      to: searchParams.get("to") ?? undefined,
    });

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid month",
          errors: result.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }


    const cachePeriod =
      result.data.from && result.data.to
        ? `range:${result.data.from}:${result.data.to}`
        : `month:${result.data.month ?? new Date().toISOString().slice(0, 7)}`;

  
        
const version =
  (await redis.get<number>(
    `dashboard:version:${userId}`
  )) ?? 0;

const cacheKey =
  `dashboard:v2:${userId}:v${version}:${cachePeriod}`;

const cachedDashboard = await redis.get(cacheKey);

if (cachedDashboard) {
  return NextResponse.json(cachedDashboard, {
    headers: {
      "X-Cache": "HIT",
    },
  });
}


    // --------------------------------
    // 3. Determine selected month
    // --------------------------------

    // --------------------------------
    // 3. Determine selected date range
    // --------------------------------

    const now = new Date();

    let selectedYear = now.getUTCFullYear();
    let selectedMonth = now.getUTCMonth();

    let startDate: Date;
    let endDate: Date;

    if (result.data.from && result.data.to) {
      // Custom date range

      const [fromYear, fromMonth, fromDay] =
        result.data.from.split("-").map(Number);

      const [toYear, toMonth, toDay] =
        result.data.to.split("-").map(Number);

      startDate = new Date(
        Date.UTC(fromYear, fromMonth - 1, fromDay)
      );

      // Exclusive end date = selected To date + 1 day
      endDate = new Date(
        Date.UTC(toYear, toMonth - 1, toDay + 1)
      );

      selectedYear = fromYear;
      selectedMonth = fromMonth - 1;
    } else {
      // Monthly range

      if (result.data.month) {
        const [year, month] =
          result.data.month.split("-");

        selectedYear = Number(year);
        selectedMonth = Number(month) - 1;
      }

      startDate = new Date(
        Date.UTC(selectedYear, selectedMonth, 1)
      );

      endDate = new Date(
        Date.UTC(selectedYear, selectedMonth + 1, 1)
      );
    }



    // --------------------------------
    // 5. Check current month
    // --------------------------------

    const isCurrentMonth =
      !result.data.from &&
      selectedYear === now.getUTCFullYear() &&
      selectedMonth === now.getUTCMonth();

    // --------------------------------
    // 6. Monthly Income
    // --------------------------------

    const [monthlyIncome, monthlyExpenses, monthlySavings] =
      await Promise.all([
        prisma.income.aggregate({
          where: {
            userId,
            date: {
              gte: startDate,
              lt: endDate,
            },
          },
          _sum: {
            amount: true,
          },
        }),

        prisma.expense.aggregate({
          where: {
            userId,
            date: {
              gte: startDate,
              lt: endDate,
            },
          },
          _sum: {
            amount: true,
          },
        }),

        prisma.savingContribution.aggregate({
          where: {
            goal: {
              is: {
                userId,
              },
            },
            contributionDate: {
              gte: startDate,
              lt: endDate,
            },
          },
          _sum: {
            amount: true,
          },
        }),
      ]);

    const incomeAmount =
      monthlyIncome._sum.amount ?? new Prisma.Decimal(0);
    const expenseAmount =
      monthlyExpenses._sum.amount ?? new Prisma.Decimal(0);
    const savingsAmount =
      monthlySavings._sum.amount ?? new Prisma.Decimal(0);
    const availableBalance = incomeAmount
      .minus(expenseAmount)
      .minus(savingsAmount);

    const totalIncome = Number(incomeAmount);
    const totalExpenses = Number(expenseAmount);
    const totalSavings = Number(savingsAmount);
    const totalAvailableBalance = Number(availableBalance);

    // --------------------------------
    // 8. Today's data
    // --------------------------------

    let today = null;

    if (isCurrentMonth) {
      const startOfToday = new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate()
        )
      );

      const startOfTomorrow = new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate() + 1
        )
      );

      const [todayIncome, todayExpenses, todaySavings] =
        await Promise.all([
          prisma.income.aggregate({
            where: {
              userId,
              date: {
                gte: startOfToday,
                lt: startOfTomorrow,
              },
            },
            _sum: {
              amount: true,
            },
          }),

          prisma.expense.aggregate({
            where: {
              userId,
              date: {
                gte: startOfToday,
                lt: startOfTomorrow,
              },
            },
            _sum: {
              amount: true,
            },
          }),

          prisma.savingContribution.aggregate({
            where: {
              goal: {
                is: {
                  userId,
                },
              },
              contributionDate: {
                gte: startOfToday,
                lt: startOfTomorrow,
              },
            },
            _sum: {
              amount: true,
            },
          }),
        ]);

      const dailyIncome =
        todayIncome._sum.amount ?? new Prisma.Decimal(0);
      const dailyExpenses =
        todayExpenses._sum.amount ?? new Prisma.Decimal(0);
      const dailySavings =
        todaySavings._sum.amount ?? new Prisma.Decimal(0);

      today = {
        income: Number(dailyIncome),
        expenses: Number(dailyExpenses),
        savings: Number(dailySavings),
        availableBalance: Number(
          dailyIncome.minus(dailyExpenses).minus(dailySavings)
        ),
      };
    }

    // --------------------------------
    // 9. Get all financial activity for selected period
    // --------------------------------

    const [incomes, expenses, savings] = await Promise.all([
      prisma.income.findMany({
        where: {
          userId,
          date: {
            gte: startDate,
            lt: endDate,
          },
        },
        select: {
          amount: true,
          date: true,
        },
        orderBy: {
          date: "asc",
        },
      }),
      prisma.expense.findMany({
        where: {
          userId,
          date: {
            gte: startDate,
            lt: endDate,
          },
        },
        select: {
          amount: true,
          date: true,
        },
        orderBy: {
          date: "asc",
        },
      }),
      prisma.savingContribution.findMany({
        where: {
          goal: {
            is: {
              userId,
            },
          },
          contributionDate: {
            gte: startDate,
            lt: endDate,
          },
        },
        select: {
          amount: true,
          contributionDate: true,
        },
        orderBy: {
          contributionDate: "asc",
        },
      }),
    ]);

    // --------------------------------
    // 11. Create daily income/expense maps
    // --------------------------------

    const dailyIncomeMap = new Map<string, Prisma.Decimal>();
    const dailyExpenseMap = new Map<string, Prisma.Decimal>();
    const dailySavingsMap = new Map<string, Prisma.Decimal>();

    for (const income of incomes) {
      const dateKey = income.date.toISOString().slice(0, 10);

      dailyIncomeMap.set(
        dateKey,
        (dailyIncomeMap.get(dateKey) ?? new Prisma.Decimal(0))
          .plus(income.amount)
      );
    }

    for (const expense of expenses) {
      const dateKey = expense.date.toISOString().slice(0, 10);

      dailyExpenseMap.set(
        dateKey,
        (dailyExpenseMap.get(dateKey) ?? new Prisma.Decimal(0))
          .plus(expense.amount)
      );
    }

    for (const saving of savings) {
      const dateKey = saving.contributionDate
        .toISOString()
        .slice(0, 10);

      dailySavingsMap.set(
        dateKey,
        (dailySavingsMap.get(dateKey) ?? new Prisma.Decimal(0))
          .plus(saving.amount)
      );
    }

    // --------------------------------
    // 12. Build daily running balance
    // --------------------------------

    const dailySummary = [];

    let runningBalance = new Prisma.Decimal(0);

    const dailyStart = new Date(startDate);

    while (dailyStart < endDate) {
      const dateKey = dailyStart
        .toISOString()
        .slice(0, 10);

      const dailyIncomeAmount =
        dailyIncomeMap.get(dateKey) ?? new Prisma.Decimal(0);

      const dailyExpenseAmount =
        dailyExpenseMap.get(dateKey) ?? new Prisma.Decimal(0);
      const dailySavingsAmount =
        dailySavingsMap.get(dateKey) ?? new Prisma.Decimal(0);

      runningBalance =
        runningBalance
          .plus(dailyIncomeAmount)
          .minus(dailyExpenseAmount)
          .minus(dailySavingsAmount);

      dailySummary.push({
        date: dateKey,
        income: Number(dailyIncomeAmount),
        expenses: Number(dailyExpenseAmount),
        savings: Number(dailySavingsAmount),
        availableBalance: Number(runningBalance),
      });

      dailyStart.setUTCDate(
        dailyStart.getUTCDate() + 1
      );
    }

    // --------------------------------
    // 13. Last 7 Days Spending
    // --------------------------------

    const last7StartDate = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - 6
      )
    );

    const last7EndDate = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + 1
      )
    );

    const last7Expenses = await prisma.expense.findMany({
      where: {
        userId,
        date: {
          gte: last7StartDate,
          lt: last7EndDate,
        },
      },
      select: {
        amount: true,
        date: true,
      },
    });

    const last7ExpenseMap = new Map<string, Prisma.Decimal>();

    for (const expense of last7Expenses) {
      const dateKey = expense.date
        .toISOString()
        .slice(0, 10);

      last7ExpenseMap.set(
        dateKey,
        (last7ExpenseMap.get(dateKey) ?? new Prisma.Decimal(0))
          .plus(expense.amount)
      );
    }

    const last7Days = [];

    const last7DayStart = new Date(last7StartDate);

    while (last7DayStart < last7EndDate) {
      const dateKey = last7DayStart
        .toISOString()
        .slice(0, 10);

      last7Days.push({
        date: dateKey,
        expenses: Number(
          last7ExpenseMap.get(dateKey) ?? new Prisma.Decimal(0)
        ),
      });

      last7DayStart.setUTCDate(
        last7DayStart.getUTCDate() + 1
      );
    }

    // --------------------------------
    // 13. Expenses by Category
    // --------------------------------

    const expensesByCategory =
      await prisma.expense.groupBy({
        by: ["categoryId"],
        where: {
          userId,
          date: {
            gte: startDate,
            lt: endDate,
          },
        },
        _sum: {
          amount: true,
        },
        orderBy: {
          _sum: {
            amount: "desc",
          },
        },
      });

    const categoryIds = expensesByCategory.map(
      (item) => item.categoryId
    );

    const categories = await prisma.category.findMany({
      where: {
        id: {
          in: categoryIds,
        },
        userId,
      },
      select: {
        id: true,
        name: true,
      },
    });

    const categoryMap = new Map(
      categories.map((category) => [
        category.id,
        category.name,
      ])
    );

    const categoryBreakdown =
      expensesByCategory.map((item) => ({
        categoryId: item.categoryId,
        categoryName:
          categoryMap.get(item.categoryId) ?? "Unknown",
        amount: Number(item._sum.amount ?? 0),
      }));

    // --------------------------------
    // 14. Final response
    // --------------------------------

    
const dashboardData = {
  success: true,

  period: {
    month: selectedMonth + 1,
    year: selectedYear,
  },

  summary: {
    income: totalIncome,
    expenses: totalExpenses,
    savings: totalSavings,
    availableBalance: totalAvailableBalance,
  },

  today,
  dailySummary,
  last7Days,
  expensesByCategory: categoryBreakdown,
};

await redis.set(cacheKey, dashboardData, {
  ex: 60,
});

return NextResponse.json(dashboardData, {
  headers: {
    "X-Cache": "MISS",
  },
});

  } catch (error) {
    console.error("Dashboard error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong",
      },
      { status: 500 }
    );
  }
}