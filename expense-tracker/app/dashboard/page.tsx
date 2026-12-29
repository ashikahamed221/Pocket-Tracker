"use client";

import { useEffect, useState } from "react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import MonthPicker from "@/src/components/dashboard/MonthPicker";

import {
    ArrowDownLeft,
    ArrowUpRight,
    PiggyBank,
    TrendingDown,
    TrendingUp,
    WalletCards,
} from "lucide-react";

import Sidebar from "@/src/components/dashboard/Sidebar";
import Link from "next/link";
import DashboardLayout from "@/src/components/dashboard/DashboardLayout";

type DashboardData = {
    success: boolean;

    summary: {
        income: number;
        expenses: number;
        savings: number;
        availableBalance: number;
    };

    today: {
        income: number;
        expenses: number;
        savings: number;
        availableBalance: number;
    } | null;

    dailySummary: {
        date: string;
        income: number;
        expenses: number;
        savings: number;
        availableBalance: number;
    }[];

    last7Days: {
        date: string;
        expenses: number;
    }[];
    expensesByCategory: {
        categoryId: string;
        categoryName: string;
        amount: number;
    }[];
};

type Transaction = {
    id: string;
    type: "INCOME" | "EXPENSE" | "SAVINGS";
    amount: number;
    date: string;
    note: string | null;
    category: {
        id: string;
        name: string;
    } | null;
    goal: {
        name: string;
    } | null;
};

/* Pocket Tracker color palette */
const chartColors = [
    "#000000",
    "#FF8315",
    "#FF3B0A",
    "#C0B9A7",
    "#E5E0D5",
    "#8F8878",
];

function getCurrentMonth() {
    const now = new Date();

    return `${now.getFullYear()}-${String(
        now.getMonth() + 1
    ).padStart(2, "0")}`;
}

function formatCurrency(amount: number) {
    return `₹${amount.toLocaleString("en-IN")}`;
}

function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function getShortDay(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
        weekday: "short",
    });
}

function DashboardSkeleton() {
    return (
        <DashboardLayout>
            <main className="min-w-0 flex-1 bg-[#F8F7F2] p-5 pb-24 md:p-8 lg:pb-8">
                <div className="mx-auto max-w-7xl">
                    {/* Header */}
                    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-2">
                            <div className="h-9 w-40 animate-pulse rounded-lg bg-[#E5E0D5]" />

                            <div className="h-4 w-64 animate-pulse rounded bg-[#E5E0D5]" />
                        </div>

                        <div className="h-11 w-36 animate-pulse rounded-xl bg-[#E5E0D5]" />
                    </div>

                    {/* Summary Cards */}
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <div
                                key={index}
                                className="rounded-2xl border border-[#DDD9CF] bg-white p-6 shadow-sm"
                            >
                                <div className="flex items-start justify-between">
                                    <div className="w-full">
                                        <div className="h-4 w-20 animate-pulse rounded bg-[#E5E0D5]" />

                                        <div className="mt-7 h-8 w-32 animate-pulse rounded-lg bg-[#E5E0D5]" />

                                        <div className="mt-3 h-4 w-24 animate-pulse rounded bg-[#E5E0D5]" />
                                    </div>

                                    <div className="h-11 w-11 shrink-0 animate-pulse rounded-full bg-[#E5E0D5]" />
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Charts */}
                    <div className="mt-6 grid gap-5 lg:grid-cols-2">
                        <div className="rounded-2xl border border-[#DDD9CF] bg-white p-6 shadow-sm">
                            <div className="h-5 w-40 animate-pulse rounded bg-[#E5E0D5]" />

                            <div className="mt-6 flex h-[350px] items-center justify-center">
                                <div className="h-48 w-48 animate-pulse rounded-full border-[35px] border-[#E5E0D5]" />
                            </div>
                        </div>

                        <div className="rounded-2xl border border-[#DDD9CF] bg-white p-6 shadow-sm">
                            <div className="h-5 w-44 animate-pulse rounded bg-[#E5E0D5]" />

                            <div className="mt-5 flex h-[350px] items-end justify-around px-4 pb-8">
                                {[40, 70, 50, 85, 60, 75, 45].map(
                                    (height, index) => (
                                        <div
                                            key={index}
                                            className="w-8 animate-pulse rounded-t-lg bg-[#E5E0D5] sm:w-10"
                                            style={{
                                                height: `${height}%`,
                                            }}
                                        />
                                    )
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Recent Transactions */}
                    <div className="mt-6">
                        <div className="mb-3 flex items-center justify-between">
                            <div className="h-5 w-40 animate-pulse rounded bg-[#E5E0D5]" />

                            <div className="h-4 w-16 animate-pulse rounded bg-[#E5E0D5]" />
                        </div>

                        <div className="space-y-3">
                            {Array.from({ length: 3 }).map((_, index) => (
                                <div
                                    key={index}
                                    className="flex items-center justify-between rounded-2xl border border-[#DDD9CF] bg-white px-5 py-4 shadow-sm"
                                >
                                    <div className="flex min-w-0 items-center gap-4">
                                        <div className="h-12 w-12 shrink-0 animate-pulse rounded-full bg-[#E5E0D5]" />

                                        <div className="space-y-2">
                                            <div className="h-4 w-32 animate-pulse rounded bg-[#E5E0D5]" />

                                            <div className="h-3 w-44 animate-pulse rounded bg-[#E5E0D5]" />
                                        </div>
                                    </div>

                                    <div className="ml-4 h-5 w-24 animate-pulse rounded bg-[#E5E0D5]" />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </main>
        </DashboardLayout>
    );
}

export default function DashboardPage() {
    const [data, setData] = useState<DashboardData | null>(null);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [selectedMonth, setSelectedMonth] =
        useState(getCurrentMonth);

    useEffect(() => {
        async function fetchDashboard() {
            try {
                setLoading(true);
                setError("");

                const dashboardResponse = await fetch(
                    `/api/dashboard?month=${selectedMonth}`
                );

                const dashboardResult =
                    await dashboardResponse.json();

                if (dashboardResponse.status === 401) {
                    window.location.href = "/login";
                    return;
                }

                if (!dashboardResponse.ok) {
                    throw new Error(
                        dashboardResult.message ||
                        "Failed to load dashboard"
                    );
                }

                setData(dashboardResult);

                const transactionResponse = await fetch(
                    `/api/transactions?month=${selectedMonth}&limit=5`
                );

                const transactionResult =
                    await transactionResponse.json();

                if (!transactionResponse.ok) {
                    throw new Error(
                        transactionResult.message ||
                        "Failed to load transactions"
                    );
                }

                setTransactions(transactionResult.transactions);
            } catch (error) {
                console.error(
                    "Dashboard fetch error:",
                    error
                );

                setError("Failed to load dashboard");
            } finally {
                setLoading(false);
            }
        }

        fetchDashboard();
    }, [selectedMonth]);

    if (loading) {
        return <DashboardSkeleton />;
    }

    if (error) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#F8F7F2]">
                <p className="text-sm text-[#FF3B0A]">
                    {error}
                </p>
            </main>
        );
    }

    if (!data) {
        return null;
    }

    const today = new Date();

    const todayKey = `${today.getFullYear()}-${String(
        today.getMonth() + 1
    ).padStart(2, "0")}-${String(
        today.getDate()
    ).padStart(2, "0")}`;

    const isCurrentMonth =
        selectedMonth === getCurrentMonth();

    const availableDays = isCurrentMonth
        ? data.dailySummary.filter(
            (item) => item.date <= todayKey
        )
        : data.dailySummary;

    const last7Days = availableDays.slice(-7);

    const spendingData = data.last7Days.map((item) => ({
        day: getShortDay(item.date),
        amount: item.expenses,
    }));


    return (
        <DashboardLayout>

            <main className="min-w-0 flex-1 p-5 pb-24 md:p-8 lg:pb-8">
                <div className="mx-auto max-w-7xl">

                    {/* Header */}
                    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h1 className="text-3xl font-semibold tracking-tight text-black">
                                Dashboard
                            </h1>

                            <p className="mt-1 text-sm text-[#6F6B63]">
                                Track your income, expenses
                                and savings.
                            </p>
                        </div>

                        <MonthPicker
                            value={selectedMonth}
                            onChange={setSelectedMonth}
                        />
                    </div>

                    {/* Summary Cards */}
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                        {/* Income */}
                        <div className="rounded-2xl border border-[#DDD9CF] bg-white p-6 shadow-sm">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-sm font-medium uppercase tracking-wide text-[#6F6B63]">
                                        Income
                                    </p>

                                    <h2 className="mt-7 text-2xl font-semibold text-black">
                                        {formatCurrency(
                                            data.summary.income
                                        )}
                                    </h2>

                                    <p className="mt-2 text-sm text-[#777269]">
                                        This month
                                    </p>
                                </div>

                                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF0E5]">
                                    <TrendingUp className="h-5 w-5 text-[#FF8315]" />
                                </div>
                            </div>
                        </div>

                        {/* Expenses */}
                        <div className="rounded-2xl border border-[#DDD9CF] bg-white p-6 shadow-sm">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-sm font-medium uppercase tracking-wide text-[#6F6B63]">
                                        Expenses
                                    </p>

                                    <h2 className="mt-7 text-2xl font-semibold text-black">
                                        {formatCurrency(
                                            data.summary.expenses
                                        )}
                                    </h2>

                                    <p className="mt-2 text-sm text-[#777269]">
                                        This month
                                    </p>
                                </div>

                                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FFE9E3]">
                                    <TrendingDown className="h-5 w-5 text-[#FF3B0A]" />
                                </div>
                            </div>
                        </div>

                        {/* Savings */}
                        <div className="rounded-2xl border border-[#DDD9CF] bg-white p-6 shadow-sm">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-sm font-medium uppercase tracking-wide text-[#6F6B63]">
                                        Total Savings
                                    </p>

                                    <h2 className="mt-7 text-2xl font-semibold text-black">
                                        {formatCurrency(
                                            data.summary.savings
                                        )}
                                    </h2>

                                    <p className="mt-2 text-sm text-[#777269]">
                                        This month
                                    </p>
                                </div>

                                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF0E5]">
                                    <PiggyBank className="h-5 w-5 text-[#FF8315]" />
                                </div>
                            </div>
                        </div>

                        {/* Available Balance */}
                        <div className="rounded-2xl border border-[#DDD9CF] bg-white p-6 shadow-sm">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-sm font-medium uppercase tracking-wide text-[#6F6B63]">
                                        Available Balance
                                    </p>

                                    <h2 className="mt-7 text-2xl font-semibold text-black">
                                        {formatCurrency(
                                            data.summary.availableBalance
                                        )}
                                    </h2>

                                    <p className="mt-2 text-sm text-[#777269]">
                                        This month
                                    </p>
                                </div>

                                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E9E6DE]">
                                    <WalletCards className="h-5 w-5 text-orange-400" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Charts */}
                    <div className="mt-6 grid gap-5 lg:grid-cols-2">

                        {/* Category Breakdown */}
                        <div className="rounded-2xl border border-[#DDD9CF] bg-white p-6 shadow-sm">
                            <div className="flex items-center justify-between">
                                <h2 className="text-base font-semibold text-black">
                                    Category breakdown
                                </h2>
                            </div>

                            {data.expensesByCategory
                                .length === 0 ? (
                                <div className="flex h-[350px] items-center justify-center">
                                    <p className="text-sm text-[#777269]">
                                        No expenses for this
                                        month.
                                    </p>
                                </div>
                            ) : (
                                <>
                                    <div className="h-[280px] w-full">
                                        <ResponsiveContainer
                                            width="100%"
                                            height="100%"
                                        >
                                            <PieChart>
                                                <Pie
                                                    data={
                                                        data.expensesByCategory
                                                    }
                                                    dataKey="amount"
                                                    nameKey="categoryName"
                                                    cx="50%"
                                                    cy="50%"
                                                    innerRadius={
                                                        65
                                                    }
                                                    outerRadius={
                                                        100
                                                    }
                                                    paddingAngle={
                                                        1
                                                    }
                                                >
                                                    {data.expensesByCategory.map(
                                                        (
                                                            _,
                                                            index
                                                        ) => (
                                                            <Cell
                                                                key={`cell-${index}`}
                                                                fill={
                                                                    chartColors[
                                                                    index %
                                                                    chartColors.length
                                                                    ]
                                                                }
                                                            />
                                                        )
                                                    )}
                                                </Pie>

                                                <Tooltip
                                                    formatter={(
                                                        value
                                                    ) =>
                                                        formatCurrency(
                                                            Number(
                                                                value
                                                            )
                                                        )
                                                    }
                                                />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>

                                    <div className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                                        {data.expensesByCategory.map(
                                            (
                                                category,
                                                index
                                            ) => (
                                                <div
                                                    key={
                                                        category.categoryId
                                                    }
                                                    className="flex items-center justify-between gap-3"
                                                >
                                                    <div className="flex min-w-0 items-center gap-2">
                                                        <span
                                                            className="h-3 w-3 shrink-0 rounded-full"
                                                            style={{
                                                                backgroundColor:
                                                                    chartColors[
                                                                    index %
                                                                    chartColors.length
                                                                    ],
                                                            }}
                                                        />

                                                        <span className="truncate text-sm text-[#6F6B63]">
                                                            {
                                                                category.categoryName
                                                            }
                                                        </span>
                                                    </div>

                                                    <span className="text-sm font-medium text-black">
                                                        {formatCurrency(
                                                            category.amount
                                                        )}
                                                    </span>
                                                </div>
                                            )
                                        )}
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Last 7 Days */}
                        <div className="rounded-2xl border border-[#DDD9CF] bg-white p-6 shadow-sm">
                            <h2 className="text-base font-semibold text-black">
                                Last 7 days spending
                            </h2>

                            <div className="mt-5 h-[350px] w-full min-w-0 overflow-hidden">
                                <ResponsiveContainer
                                    width="100%"
                                    height="100%"
                                >
                                    <BarChart
                                        data={spendingData}
                                        margin={{
                                            top: 10,
                                            right: 10,
                                            left: -15,
                                            bottom: 0,
                                        }}
                                    >
                                        <CartesianGrid
                                            vertical={false}
                                            stroke="#E5E0D5"
                                            strokeDasharray="3 3"
                                        />

                                        <XAxis
                                            dataKey="day"
                                            axisLine={false}
                                            tickLine={false}
                                            interval={0}
                                            minTickGap={0}
                                            tickMargin={8}
                                            height={35}
                                            tick={{
                                                fill: "#6F6B63",
                                                fontSize: 12,
                                            }}
                                        />

                                        <YAxis
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{
                                                fill: "#6F6B63",
                                            }}
                                        />

                                        <Tooltip
                                            formatter={(value) =>
                                                formatCurrency(Number(value))
                                            }
                                        />

                                        <Bar
                                            dataKey="amount"
                                            fill="#FF8315"
                                            radius={[
                                                8,
                                                8,
                                                0,
                                                0,
                                            ]}
                                            barSize={18}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    {/* Recent Transactions */}
                    <div className="mt-6">

                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-base font-semibold text-black">
                                Recent transactions
                            </h2>

                            <Link
                                href="/history"
                                className="text-sm font-medium text-[#FF8315] transition hover:text-[#FF3B0A]"
                            >
                                View all →
                            </Link>
                        </div>

                        {transactions.length === 0 ? (
                            <div className="rounded-2xl border border-[#DDD9CF] bg-white p-10 text-center shadow-sm">
                                <p className="text-sm text-[#777269]">
                                    No transactions found
                                    for this month.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {transactions.map(
                                    (transaction) => {
                                        const isIncome =
                                            transaction.type ===
                                            "INCOME";
                                        const isSavings =
                                            transaction.type ===
                                            "SAVINGS";

                                        return (
                                            <div
                                                key={`${transaction.type}-${transaction.id}`}
                                                className="flex items-center justify-between rounded-2xl border border-[#DDD9CF] bg-white px-5 py-4 shadow-sm transition hover:border-[#C0B9A7]"
                                            >
                                                <div className="flex min-w-0 items-center gap-4">

                                                    {/* Transaction Icon */}
                                                    <div
                                                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${isIncome
                                                            ? "bg-[#FFF0E5]"
                                                            : isSavings
                                                                ? "bg-green-50"
                                                                : "bg-[#FFE9E3]"
                                                            }`}
                                                    >
                                                        {isIncome ? (
                                                            <ArrowDownLeft className="h-5 w-5 text-[#FF8315]" />
                                                        ) : isSavings ? (
                                                            <PiggyBank className="h-5 w-5 text-green-600" />
                                                        ) : (
                                                            <ArrowUpRight className="h-5 w-5 text-[#FF3B0A]" />
                                                        )}
                                                    </div>

                                                    <div className="min-w-0">
                                                        <p className="truncate font-medium text-black">
                                                            {isSavings
                                                                ? transaction.goal?.name || "Savings"
                                                                : transaction.note ||
                                                                    (isIncome
                                                                        ? "Income"
                                                                        : "Expense")}
                                                        </p>

                                                        <p className="mt-1 truncate text-sm text-[#777269]">
                                                            {isSavings
                                                                ? "Savings"
                                                                : transaction.category?.name ||
                                                                    (isIncome ? "Income" : "Expense")}{" "}
                                                            ·{" "}
                                                            {formatDate(
                                                                transaction.date
                                                            )}
                                                            {isSavings && transaction.note
                                                                ? ` · ${transaction.note}`
                                                                : ""}
                                                        </p>
                                                    </div>
                                                </div>

                                                <p
                                                    className={`ml-4 shrink-0 font-semibold ${isIncome
                                                        ? "text-[#FF8315]"
                                                        : isSavings
                                                            ? "text-green-600"
                                                            : "text-[#FF3B0A]"
                                                        }`}
                                                >
                                                    {isIncome ? "+" : "-"}
                                                    {formatCurrency(
                                                        transaction.amount
                                                    )}
                                                </p>
                                            </div>
                                        );
                                    }
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </DashboardLayout>
    );
}