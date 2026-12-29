
"use client";

import {
    FormEvent,
    useEffect,
    useState,
} from "react";

import {
    Target,
    Wallet,
    CalendarDays,
    Plus,
    Pencil,
    Trash2,
    X,
    PiggyBank,
    Trophy,
    ArrowUpRight,
    CircleDollarSign,
} from "lucide-react";

import DashboardLayout from "@/src/components/dashboard/DashboardLayout";

type GoalStatus =
    | "ACTIVE"
    | "PAUSED"
    | "COMPLETED"
    | "CANCELLED";

type Contribution = {
    id: string;
    goalId: string;
    amount: string;
    note: string | null;
    contributionDate: string;
    createdAt: string;
};

type SavingGoal = {
    id: string;
    name: string;
    description: string | null;
    targetAmount: string;
    currentAmount: string;
    remainingAmount: string;
    targetDate: string;
    category: string | null;
    icon: string | null;
    status: GoalStatus;
    progress: number;
    createdAt: string;
};

function formatCurrency(amount: number) {
    return `₹${amount.toLocaleString("en-IN", {
        maximumFractionDigits: 2,
    })}`;
}

function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function getStatusStyle(status: GoalStatus) {
    switch (status) {
        case "ACTIVE":
            return "bg-green-100 text-green-700";

        case "COMPLETED":
            return "bg-blue-100 text-blue-700";

        case "PAUSED":
            return "bg-yellow-100 text-yellow-700";

        case "CANCELLED":
            return "bg-red-100 text-red-700";
    }
}

export default function SavingsGoalsPage() {
    // Goals
    const [goals, setGoals] = useState<SavingGoal[]>([]);
    const [loadingGoals, setLoadingGoals] = useState(true);

    // Messages
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    // Loading states
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);

    // Create goal form
    const [showCreateForm, setShowCreateForm] = useState(false);

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [targetAmount, setTargetAmount] = useState("");
    const [targetDate, setTargetDate] = useState("");
    const [category, setCategory] = useState("");
    const [icon, setIcon] = useState("");

    // Edit goal
    const [editingGoal, setEditingGoal] =
        useState<SavingGoal | null>(null);

    const [editName, setEditName] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [editTargetAmount, setEditTargetAmount] = useState("");
    const [editTargetDate, setEditTargetDate] = useState("");
    const [editCategory, setEditCategory] = useState("");
    const [editIcon, setEditIcon] = useState("");
    const [editStatus, setEditStatus] =
        useState<"ACTIVE" | "PAUSED" | "CANCELLED">("ACTIVE");

    // Contribution
    const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
    const [contributionAmount, setContributionAmount] = useState("");
    const [contributionDate, setContributionDate] = useState(
        new Date().toISOString().split("T")[0]
    );
    const [contributionNote, setContributionNote] = useState("");

    // Contribution history
    const [expandedGoalId, setExpandedGoalId] =
        useState<string | null>(null);

    const [contributions, setContributions] =
        useState<Contribution[]>([]);

    const [loadingContributions, setLoadingContributions] =
        useState(false);

    // Edit contribution
    const [editingContribution, setEditingContribution] =
        useState<Contribution | null>(null);

    const [editContributionAmount, setEditContributionAmount] =
        useState("");

    const [editContributionDate, setEditContributionDate] =
        useState("");

    const [editContributionNote, setEditContributionNote] =
        useState("");

    // Fetch goals
    async function fetchGoals() {
        try {
            setLoadingGoals(true);

            const response = await fetch("/api/savings-goals");
            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to load savings goals"
                );
            }

            setGoals(result.goals);
        } catch (error) {
            console.error("Fetch saving goals error:", error);

            setError(
                error instanceof Error
                    ? error.message
                    : "Failed to load savings goals"
            );
        } finally {
            setLoadingGoals(false);
        }
    }

    useEffect(() => {
        fetchGoals();
    }, []);

    // Summary calculations
    const totalSaved = goals.reduce(
        (total, goal) => total + Number(goal.currentAmount),
        0
    );

    const totalTarget = goals.reduce(
        (total, goal) => total + Number(goal.targetAmount),
        0
    );

    const activeGoals = goals.filter(
        (goal) => goal.status === "ACTIVE"
    ).length;

    const completedGoals = goals.filter(
        (goal) => goal.status === "COMPLETED"
    ).length;

    // Create goal
    async function handleCreateGoal(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        setMessage("");
        setError("");

        try {
            setLoading(true);

            const response = await fetch("/api/savings-goals", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    name,
                    description: description.trim() || undefined,
                    targetAmount: Number(targetAmount),
                    targetDate,
                    category: category.trim() || undefined,
                    icon: icon.trim() || undefined,
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to create goal"
                );
            }

            setMessage("Savings goal created successfully.");

            setName("");
            setDescription("");
            setTargetAmount("");
            setTargetDate("");
            setCategory("");
            setIcon("");

            setShowCreateForm(false);

            await fetchGoals();
        } catch (error) {
            console.error("Create goal error:", error);

            setError(
                error instanceof Error
                    ? error.message
                    : "Failed to create savings goal"
            );
        } finally {
            setLoading(false);
        }
    }

    // Open edit form
    function openEditGoal(goal: SavingGoal) {
        setEditingGoal(goal);

        setEditName(goal.name);
        setEditDescription(goal.description || "");
        setEditTargetAmount(goal.targetAmount);

        setEditTargetDate(
            new Date(goal.targetDate).toISOString().split("T")[0]
        );

        setEditCategory(goal.category || "");
        setEditIcon(goal.icon || "");

        setEditStatus(
            goal.status === "COMPLETED"
                ? "ACTIVE"
                : goal.status
        );

        setMessage("");
        setError("");
    }

    // Update goal
    async function handleUpdateGoal(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (!editingGoal) return;

        setMessage("");
        setError("");

        try {
            setActionLoading(true);

            const response = await fetch(
                `/api/savings-goals/${editingGoal.id}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        name: editName,
                        description: editDescription.trim() || null,
                        targetAmount: Number(editTargetAmount),
                        targetDate: editTargetDate,
                        category: editCategory.trim() || null,
                        icon: editIcon.trim() || null,
                        status: editStatus,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to update goal"
                );
            }

            setMessage("Savings goal updated successfully.");
            setEditingGoal(null);

            await fetchGoals();
        } catch (error) {
            console.error("Update goal error:", error);

            setError(
                error instanceof Error
                    ? error.message
                    : "Failed to update goal"
            );
        } finally {
            setActionLoading(false);
        }
    }

    // Delete goal
    async function handleDeleteGoal(id: string) {
        const confirmed = window.confirm(
            "Are you sure you want to delete this savings goal and all its contributions?"
        );

        if (!confirmed) return;

        setMessage("");
        setError("");

        try {
            setActionLoading(true);

            const response = await fetch(
                `/api/savings-goals/${id}`,
                {
                    method: "DELETE",
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to delete goal"
                );
            }

            setMessage("Savings goal deleted successfully.");

            if (expandedGoalId === id) {
                setExpandedGoalId(null);
                setContributions([]);
            }

            await fetchGoals();
        } catch (error) {
            console.error("Delete goal error:", error);

            setError(
                error instanceof Error
                    ? error.message
                    : "Failed to delete goal"
            );
        } finally {
            setActionLoading(false);
        }
    }

    // Add contribution
    async function handleAddContribution(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (!selectedGoalId) return;

        setMessage("");
        setError("");

        try {
            setLoading(true);

            const response = await fetch(
                `/api/savings-goals/${selectedGoalId}/contributions`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        amount: Number(contributionAmount),
                        contributionDate,
                        note: contributionNote.trim() || undefined,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to add contribution"
                );
            }

            setMessage(result.message || "Contribution added successfully.");

            setContributionAmount("");
            setContributionNote("");
            setContributionDate(
                new Date().toISOString().split("T")[0]
            );

            setSelectedGoalId(null);

            await fetchGoals();

            if (expandedGoalId === selectedGoalId) {
                await fetchContributions(selectedGoalId);
            }
        } catch (error) {
            console.error("Add contribution error:", error);

            setError(
                error instanceof Error
                    ? error.message
                    : "Failed to add contribution"
            );
        } finally {
            setLoading(false);
        }
    }

    // Fetch contribution history
    async function fetchContributions(goalId: string) {
        try {
            setLoadingContributions(true);

            const response = await fetch(
                `/api/savings-goals/${goalId}/contributions`
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to load contributions"
                );
            }

            setContributions(result.contributions);
        } catch (error) {
            console.error("Fetch contributions error:", error);

            setError(
                error instanceof Error
                    ? error.message
                    : "Failed to load contributions"
            );
        } finally {
            setLoadingContributions(false);
        }
    }

    // Toggle contribution history
    async function toggleHistory(goalId: string) {
        setMessage("");
        setError("");

        if (expandedGoalId === goalId) {
            setExpandedGoalId(null);
            setContributions([]);
            return;
        }

        setExpandedGoalId(goalId);
        setEditingContribution(null);

        await fetchContributions(goalId);
    }

    // Edit contribution
    async function handleEditContribution(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (!editingContribution || !expandedGoalId) return;

        setMessage("");
        setError("");

        try {
            setActionLoading(true);

            const response = await fetch(
                `/api/savings-goals/${expandedGoalId}/contributions/${editingContribution.id}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        amount: Number(editContributionAmount),
                        contributionDate: editContributionDate,
                        note: editContributionNote,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to update contribution"
                );
            }

            setMessage("Contribution updated successfully.");
            setEditingContribution(null);

            await fetchContributions(expandedGoalId);
            await fetchGoals();
        } catch (error) {
            console.error("Update contribution error:", error);

            setError(
                error instanceof Error
                    ? error.message
                    : "Failed to update contribution"
            );
        } finally {
            setActionLoading(false);
        }
    }

    // Delete contribution
    async function handleDeleteContribution(
        contributionId: string
    ) {
        if (!expandedGoalId) return;

        const confirmed = window.confirm(
            "Are you sure you want to delete this contribution?"
        );

        if (!confirmed) return;

        setMessage("");
        setError("");

        try {
            setActionLoading(true);

            const response = await fetch(
                `/api/savings-goals/${expandedGoalId}/contributions/${contributionId}`,
                {
                    method: "DELETE",
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to delete contribution"
                );
            }

            setMessage("Contribution deleted successfully.");

            await fetchContributions(expandedGoalId);
            await fetchGoals();
        } catch (error) {
            console.error("Delete contribution error:", error);

            setError(
                error instanceof Error
                    ? error.message
                    : "Failed to delete contribution"
            );
        } finally {
            setActionLoading(false);
        }
    }

    return (
        <DashboardLayout>
            <main className="min-h-screen bg-[#F8F7F2] p-5 pb-24 md:p-8 lg:pb-8">
                <div className="mx-auto max-w-5xl">

                    {/* Header */}
                    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                            <h1 className="text-3xl font-semibold tracking-tight text-black">
                                Savings Goals
                            </h1>

                            <p className="mt-1 text-sm text-[#6F6B63]">
                                Set targets, save consistently and achieve your goals.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setShowCreateForm(!showCreateForm);
                                setEditingGoal(null);
                                setMessage("");
                                setError("");
                            }}
                            className="flex items-center justify-center gap-2 rounded-xl bg-[#FF8315] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#FF3B0A]"
                        >
                            {showCreateForm ? (
                                <X className="h-4 w-4" />
                            ) : (
                                <Plus className="h-4 w-4" />
                            )}

                            {showCreateForm ? "Close Form" : "Create Goal"}
                        </button>
                    </div>

                    {/* Messages */}
                    {message && (
                        <div className="mb-5 rounded-xl bg-[#FFF0E5] px-4 py-3 text-sm font-medium text-[#D95F00]">
                            {message}
                        </div>
                    )}

                    {error && (
                        <div className="mb-5 rounded-xl bg-[#FFE9E3] px-4 py-3 text-sm font-medium text-[#FF3B0A]">
                            {error}
                        </div>
                    )}

                    {/* Summary Cards */}
                    <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

                        <div className="rounded-2xl border border-[#DDD9CF] bg-white p-5 shadow-sm">
                            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF0E5]">
                                <Target className="h-5 w-5 text-[#FF8315]" />
                            </div>

                            <p className="text-sm text-[#777269]">
                                Active Goals
                            </p>

                            <h2 className="mt-1 text-2xl font-semibold text-black">
                                {activeGoals}
                            </h2>
                        </div>

                        <div className="rounded-2xl border border-[#DDD9CF] bg-white p-5 shadow-sm">
                            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-green-50">
                                <Wallet className="h-5 w-5 text-green-600" />
                            </div>

                            <p className="text-sm text-[#777269]">
                                Total Saved
                            </p>

                            <h2 className="mt-1 text-2xl font-semibold text-black">
                                {formatCurrency(totalSaved)}
                            </h2>
                        </div>

                        <div className="rounded-2xl border border-[#DDD9CF] bg-white p-5 shadow-sm">
                            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-blue-50">
                                <CircleDollarSign className="h-5 w-5 text-blue-600" />
                            </div>

                            <p className="text-sm text-[#777269]">
                                Total Target
                            </p>

                            <h2 className="mt-1 text-2xl font-semibold text-black">
                                {formatCurrency(totalTarget)}
                            </h2>
                        </div>

                        <div className="rounded-2xl border border-[#DDD9CF] bg-white p-5 shadow-sm">
                            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-yellow-50">
                                <Trophy className="h-5 w-5 text-yellow-600" />
                            </div>

                            <p className="text-sm text-[#777269]">
                                Completed Goals
                            </p>

                            <h2 className="mt-1 text-2xl font-semibold text-black">
                                {completedGoals}
                            </h2>
                        </div>

                    </div>

                    {/* Create Goal Form */}
                    {showCreateForm && (
                        <div className="mb-6 rounded-2xl border border-[#DDD9CF] bg-white p-6 shadow-sm md:p-8">

                            <div className="mb-6">
                                <h2 className="text-lg font-semibold text-black">
                                    Create Savings Goal
                                </h2>

                                <p className="mt-1 text-sm text-[#777269]">
                                    Define your target and start saving.
                                </p>
                            </div>

                            <form
                                onSubmit={handleCreateGoal}
                                className="space-y-5"
                            >
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-gray-900">
                                        Goal Name
                                    </label>

                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Buy a laptop"
                                        maxLength={100}
                                        required
                                        className="w-full rounded-xl border border-[#D8D4C9] px-4 py-3 text-sm outline-none focus:border-[#FF8315] focus:ring-2 focus:ring-[#FF8315]/20"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-gray-900">
                                        Description
                                    </label>

                                    <textarea
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        placeholder="Why are you saving for this goal?"
                                        maxLength={500}
                                        rows={3}
                                        className="w-full resize-none rounded-xl border border-[#D8D4C9] px-4 py-3 text-sm outline-none focus:border-[#FF8315] focus:ring-2 focus:ring-[#FF8315]/20"
                                    />
                                </div>

                                <div className="grid gap-5 sm:grid-cols-2">

                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-gray-900">
                                            Target Amount
                                        </label>

                                        <div className="relative">
                                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-[#6F6B63]">
                                                ₹
                                            </span>

                                            <input
                                                type="number"
                                                min="0.01"
                                                step="0.01"
                                                value={targetAmount}
                                                onChange={(e) => setTargetAmount(e.target.value)}
                                                placeholder="60000"
                                                required
                                                className="w-full rounded-xl border border-[#D8D4C9] py-3 pl-9 pr-4 text-sm outline-none focus:border-[#FF8315] focus:ring-2 focus:ring-[#FF8315]/20"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-gray-900">
                                            Target Date
                                        </label>

                                        <input
                                            type="date"
                                            value={targetDate}
                                            onChange={(e) => setTargetDate(e.target.value)}
                                            required
                                            className="w-full rounded-xl border border-[#D8D4C9] px-4 py-3 text-sm outline-none focus:border-[#FF8315] focus:ring-2 focus:ring-[#FF8315]/20"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-gray-900">
                                            Category
                                        </label>

                                        <input
                                            type="text"
                                            value={category}
                                            onChange={(e) => setCategory(e.target.value)}
                                            placeholder="Technology, Travel..."
                                            className="w-full rounded-xl border border-[#D8D4C9] px-4 py-3 text-sm outline-none focus:border-[#FF8315] focus:ring-2 focus:ring-[#FF8315]/20"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-gray-900">
                                            Icon Name (Optional)
                                        </label>

                                        <input
                                            type="text"
                                            value={icon}
                                            onChange={(e) => setIcon(e.target.value)}
                                            placeholder="laptop, car, home..."
                                            className="w-full rounded-xl border border-[#D8D4C9] px-4 py-3 text-sm outline-none focus:border-[#FF8315] focus:ring-2 focus:ring-[#FF8315]/20"
                                        />
                                    </div>

                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="rounded-xl bg-[#FF8315] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#FF3B0A] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {loading ? "Creating..." : "Create Goal"}
                                </button>
                            </form>
                        </div>
                    )}

                    {/* Edit Goal Form */}
                    {editingGoal && (
                        <div className="mb-6 rounded-2xl border border-[#DDD9CF] bg-white p-6 shadow-sm md:p-8">

                            <div className="mb-6 flex items-center justify-between">
                                <div>
                                    <h2 className="text-lg font-semibold text-black">
                                        Edit Savings Goal
                                    </h2>

                                    <p className="mt-1 text-sm text-[#777269]">
                                        Update your goal details.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setEditingGoal(null)}
                                    className="rounded-lg p-2 text-[#777269] hover:bg-[#F8F7F2]"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            <form
                                onSubmit={handleUpdateGoal}
                                className="space-y-5"
                            >
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-gray-900">
                                        Goal Name
                                    </label>

                                    <input
                                        type="text"
                                        value={editName}
                                        onChange={(e) => setEditName(e.target.value)}
                                        required
                                        maxLength={100}
                                        className="w-full rounded-xl border border-[#D8D4C9] px-4 py-3 text-sm outline-none focus:border-[#FF8315]"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-gray-900">
                                        Description
                                    </label>

                                    <textarea
                                        value={editDescription}
                                        onChange={(e) => setEditDescription(e.target.value)}
                                        rows={3}
                                        maxLength={500}
                                        className="w-full resize-none rounded-xl border border-[#D8D4C9] px-4 py-3 text-sm outline-none focus:border-[#FF8315]"
                                    />
                                </div>

                                <div className="grid gap-5 sm:grid-cols-2">

                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-gray-900">
                                            Target Amount
                                        </label>

                                        <input
                                            type="number"
                                            min="0.01"
                                            step="0.01"
                                            value={editTargetAmount}
                                            onChange={(e) => setEditTargetAmount(e.target.value)}
                                            required
                                            className="w-full rounded-xl border border-[#D8D4C9] px-4 py-3 text-sm outline-none focus:border-[#FF8315]"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-gray-900">
                                            Target Date
                                        </label>

                                        <input
                                            type="date"
                                            value={editTargetDate}
                                            onChange={(e) => setEditTargetDate(e.target.value)}
                                            required
                                            className="w-full rounded-xl border border-[#D8D4C9] px-4 py-3 text-sm outline-none focus:border-[#FF8315]"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-gray-900">
                                            Category
                                        </label>

                                        <input
                                            type="text"
                                            value={editCategory}
                                            onChange={(e) => setEditCategory(e.target.value)}
                                            className="w-full rounded-xl border border-[#D8D4C9] px-4 py-3 text-sm outline-none focus:border-[#FF8315]"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-gray-900">
                                            Status
                                        </label>

                                        <select
                                            value={editStatus}
                                            onChange={(e) =>
                                                setEditStatus(
                                                    e.target.value as
                                                        | "ACTIVE"
                                                        | "PAUSED"
                                                        | "CANCELLED"
                                                )
                                            }
                                            className="w-full rounded-xl border border-[#D8D4C9] bg-white px-4 py-3 text-sm outline-none focus:border-[#FF8315]"
                                        >
                                            <option value="ACTIVE">Active</option>
                                            <option value="PAUSED">Paused</option>
                                            <option value="CANCELLED">Cancelled</option>
                                        </select>
                                    </div>

                                </div>

                                <div className="flex flex-wrap gap-3">
                                    <button
                                        type="submit"
                                        disabled={actionLoading}
                                        className="rounded-xl bg-[#FF8315] px-6 py-3 text-sm font-semibold text-white hover:bg-[#FF3B0A] disabled:opacity-50"
                                    >
                                        {actionLoading ? "Updating..." : "Update Goal"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setEditingGoal(null)}
                                        className="rounded-xl border border-[#D8D4C9] px-6 py-3 text-sm font-semibold text-[#6F6B63] hover:bg-[#F8F7F2]"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {/* Goals Section */}
                    <div className="mb-5">
                        <h2 className="text-xl font-semibold text-black">
                            Your Savings Goals
                        </h2>

                        <p className="mt-1 text-sm text-[#777269]">
                            {goals.length} goal{goals.length !== 1 ? "s" : ""} created
                        </p>
                    </div>

                    {loadingGoals ? (
                        <div className="rounded-2xl border border-[#DDD9CF] bg-white p-10 text-center">
                            <p className="text-sm text-[#777269]">
                                Loading savings goals...
                            </p>
                        </div>
                    ) : goals.length === 0 ? (
                        <div className="rounded-2xl border border-[#DDD9CF] bg-white p-10 text-center shadow-sm">

                            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF0E5]">
                                <PiggyBank className="h-7 w-7 text-[#FF8315]" />
                            </div>

                            <h3 className="font-semibold text-black">
                                No savings goals yet
                            </h3>

                            <p className="mt-2 text-sm text-[#777269]">
                                Create your first goal and start building your savings.
                            </p>

                            <button
                                type="button"
                                onClick={() => setShowCreateForm(true)}
                                className="mt-5 rounded-xl bg-[#FF8315] px-5 py-3 text-sm font-semibold text-white hover:bg-[#FF3B0A]"
                            >
                                Create Your First Goal
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-4">

                            {goals.map((goal) => (
                                <div
                                    key={goal.id}
                                    className="overflow-hidden rounded-2xl border border-[#DDD9CF] bg-white shadow-sm transition hover:border-[#C0B9A7]"
                                >

                                    <div className="p-5 md:p-6">

                                        {/* Goal Header */}
                                        <div className="flex items-start justify-between gap-3">

                                            <div className="flex min-w-0 items-center gap-3">

                                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FFF0E5]">
                                                    <Target className="h-5 w-5 text-[#FF8315]" />
                                                </div>

                                                <div className="min-w-0">
                                                    <h3 className="truncate font-semibold text-black">
                                                        {goal.name}
                                                    </h3>

                                                    <p className="mt-1 text-xs text-[#777269]">
                                                        {goal.category || "General"}
                                                    </p>
                                                </div>

                                            </div>

                                            <span
                                                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(goal.status)}`}
                                            >
                                                {goal.status}
                                            </span>

                                        </div>

                                        {goal.description && (
                                            <p className="mt-4 text-sm text-[#777269]">
                                                {goal.description}
                                            </p>
                                        )}

                                        {/* Amount */}
                                        <div className="mt-5 flex flex-wrap items-end justify-between gap-3">

                                            <div>
                                                <p className="text-sm text-[#777269]">
                                                    Amount Saved
                                                </p>

                                                <h2 className="mt-1 text-2xl font-semibold text-black">
                                                    {formatCurrency(Number(goal.currentAmount))}
                                                </h2>
                                            </div>

                                            <div className="text-right">
                                                <p className="text-sm text-[#777269]">
                                                    Target Amount
                                                </p>

                                                <p className="mt-1 font-semibold text-black">
                                                    {formatCurrency(Number(goal.targetAmount))}
                                                </p>
                                            </div>

                                        </div>

                                        {/* Progress */}
                                        <div className="mt-5">

                                            <div className="mb-2 flex items-center justify-between">
                                                <span className="text-sm font-medium text-[#6F6B63]">
                                                    Progress
                                                </span>

                                                <span className="text-sm font-semibold text-[#FF8315]">
                                                    {goal.progress}%
                                                </span>
                                            </div>

                                            <div className="h-2.5 overflow-hidden rounded-full bg-[#EEECE5]">
                                                <div
                                                    className="h-full rounded-full bg-[#FF8315] transition-all duration-500"
                                                    style={{
                                                        width: `${Math.min(goal.progress, 100)}%`,
                                                    }}
                                                />
                                            </div>

                                            <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-[#777269]">
                                                <span>
                                                    {formatCurrency(Number(goal.remainingAmount))} remaining
                                                </span>

                                                <span>
                                                    Target: {formatDate(goal.targetDate)}
                                                </span>
                                            </div>

                                        </div>

                                        {/* Goal Actions */}
                                        <div className="mt-5 flex flex-wrap items-center gap-2">

                                            {goal.status === "ACTIVE" && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedGoalId(
                                                            selectedGoalId === goal.id
                                                                ? null
                                                                : goal.id
                                                        );

                                                        setContributionAmount("");
                                                        setContributionNote("");
                                                        setError("");
                                                        setMessage("");
                                                    }}
                                                    className="flex items-center gap-2 rounded-lg bg-[#FF8315] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF3B0A]"
                                                >
                                                    <Plus className="h-3.5 w-3.5" />
                                                    Add Savings
                                                </button>
                                            )}

                                            <button
                                                type="button"
                                                onClick={() => toggleHistory(goal.id)}
                                                className="rounded-lg border border-[#D8D4C9] px-4 py-2 text-xs font-medium text-[#6F6B63] hover:border-[#FF8315] hover:text-[#FF8315]"
                                            >
                                                {expandedGoalId === goal.id
                                                    ? "Hide History"
                                                    : "View History"}
                                            </button>

                                            {goal.status !== "COMPLETED" && (
                                                <button
                                                    type="button"
                                                    onClick={() => openEditGoal(goal)}
                                                    className="flex items-center gap-1 rounded-lg border border-[#D8D4C9] px-3 py-2 text-xs font-medium text-[#6F6B63] hover:border-[#FF8315] hover:text-[#FF8315]"
                                                >
                                                    <Pencil className="h-3 w-3" />
                                                    Edit
                                                </button>
                                            )}

                                            <button
                                                type="button"
                                                disabled={actionLoading}
                                                onClick={() => handleDeleteGoal(goal.id)}
                                                className="flex items-center gap-1 rounded-lg border border-[#FFD2C8] px-3 py-2 text-xs font-medium text-[#FF3B0A] hover:bg-[#FFE9E3] disabled:opacity-50"
                                            >
                                                <Trash2 className="h-3 w-3" />
                                                Delete
                                            </button>

                                        </div>

                                        {/* Add Contribution Form */}
                                        {selectedGoalId === goal.id && (
                                            <form
                                                onSubmit={handleAddContribution}
                                                className="mt-5 rounded-xl border border-[#DDD9CF] bg-[#F8F7F2] p-4"
                                            >

                                                <h4 className="mb-4 font-semibold text-black">
                                                    Add Savings
                                                </h4>

                                                <div className="grid gap-4 sm:grid-cols-2">

                                                    <div>
                                                        <label className="mb-2 block text-xs font-medium text-gray-900">
                                                            Amount
                                                        </label>

                                                        <input
                                                            type="number"
                                                            min="0.01"
                                                            max={goal.remainingAmount}
                                                            step="0.01"
                                                            value={contributionAmount}
                                                            onChange={(e) =>
                                                                setContributionAmount(e.target.value)
                                                            }
                                                            placeholder="Enter amount"
                                                            required
                                                            className="w-full rounded-xl border border-[#D8D4C9] bg-white px-4 py-3 text-sm outline-none focus:border-[#FF8315]"
                                                        />

                                                        <p className="mt-1 text-xs text-[#777269]">
                                                            Maximum: {formatCurrency(Number(goal.remainingAmount))}
                                                        </p>
                                                    </div>

                                                    <div>
                                                        <label className="mb-2 block text-xs font-medium text-gray-900">
                                                            Date
                                                        </label>

                                                        <input
                                                            type="date"
                                                            value={contributionDate}
                                                            onChange={(e) =>
                                                                setContributionDate(e.target.value)
                                                            }
                                                            required
                                                            className="w-full rounded-xl border border-[#D8D4C9] bg-white px-4 py-3 text-sm outline-none focus:border-[#FF8315]"
                                                        />
                                                    </div>

                                                    <div className="sm:col-span-2">
                                                        <label className="mb-2 block text-xs font-medium text-gray-900">
                                                            Note
                                                        </label>

                                                        <input
                                                            type="text"
                                                            value={contributionNote}
                                                            onChange={(e) =>
                                                                setContributionNote(e.target.value)
                                                            }
                                                            placeholder="Monthly savings..."
                                                            maxLength={500}
                                                            className="w-full rounded-xl border border-[#D8D4C9] bg-white px-4 py-3 text-sm outline-none focus:border-[#FF8315]"
                                                        />
                                                    </div>

                                                </div>

                                                <div className="mt-4 flex gap-2">

                                                    <button
                                                        type="submit"
                                                        disabled={loading}
                                                        className="rounded-lg bg-[#FF8315] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF3B0A] disabled:opacity-50"
                                                    >
                                                        {loading ? "Adding..." : "Save Contribution"}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedGoalId(null)}
                                                        className="rounded-lg border border-[#D8D4C9] px-4 py-2 text-xs font-medium text-[#6F6B63]"
                                                    >
                                                        Cancel
                                                    </button>

                                                </div>
                                            </form>
                                        )}

                                    </div>

                                    {/* Contribution History */}
                                    {expandedGoalId === goal.id && (
                                        <div className="border-t border-[#DDD9CF] bg-[#FCFBF8] p-5 md:p-6">

                                            <h4 className="mb-4 font-semibold text-black">
                                                Contribution History
                                            </h4>

                                            {loadingContributions ? (
                                                <p className="text-sm text-[#777269]">
                                                    Loading contributions...
                                                </p>
                                            ) : contributions.length === 0 ? (
                                                <p className="rounded-xl bg-white p-5 text-center text-sm text-[#777269]">
                                                    No contributions recorded yet.
                                                </p>
                                            ) : (
                                                <div className="space-y-3">

                                                    {contributions.map((contribution) => (
                                                        <div
                                                            key={contribution.id}
                                                            className="rounded-xl border border-[#DDD9CF] bg-white p-4"
                                                        >

                                                            <div className="flex flex-wrap items-start justify-between gap-3">

                                                                <div>
                                                                    <p className="font-semibold text-[#16A34A]">
                                                                        +{formatCurrency(Number(contribution.amount))}
                                                                    </p>

                                                                    <p className="mt-1 text-xs text-[#777269]">
                                                                        {formatDate(contribution.contributionDate)}
                                                                    </p>

                                                                    {contribution.note && (
                                                                        <p className="mt-2 text-sm text-[#6F6B63]">
                                                                            {contribution.note}
                                                                        </p>
                                                                    )}
                                                                </div>

                                                                <div className="flex gap-2">

                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setEditingContribution(contribution);

                                                                            setEditContributionAmount(
                                                                                contribution.amount
                                                                            );

                                                                            setEditContributionDate(
                                                                                new Date(contribution.contributionDate)
                                                                                    .toISOString()
                                                                                    .split("T")[0]
                                                                            );

                                                                            setEditContributionNote(
                                                                                contribution.note || ""
                                                                            );
                                                                        }}
                                                                        className="rounded-lg border border-[#D8D4C9] px-3 py-1.5 text-xs font-medium text-[#6F6B63] hover:border-[#FF8315] hover:text-[#FF8315]"
                                                                    >
                                                                        Edit
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        disabled={actionLoading}
                                                                        onClick={() =>
                                                                            handleDeleteContribution(contribution.id)
                                                                        }
                                                                        className="rounded-lg border border-[#FFD2C8] px-3 py-1.5 text-xs font-medium text-[#FF3B0A] hover:bg-[#FFE9E3] disabled:opacity-50"
                                                                    >
                                                                        Delete
                                                                    </button>

                                                                </div>

                                                            </div>

                                                            {/* Edit Contribution Form */}
                                                            {editingContribution?.id === contribution.id && (
                                                                <form
                                                                    onSubmit={handleEditContribution}
                                                                    className="mt-4 space-y-3 border-t border-[#EEECE5] pt-4"
                                                                >

                                                                    <div className="grid gap-3 sm:grid-cols-2">

                                                                        <input
                                                                            type="number"
                                                                            min="0.01"
                                                                            step="0.01"
                                                                            value={editContributionAmount}
                                                                            onChange={(e) =>
                                                                                setEditContributionAmount(e.target.value)
                                                                            }
                                                                            required
                                                                            placeholder="Amount"
                                                                            className="w-full rounded-lg border border-[#D8D4C9] px-3 py-2 text-sm outline-none focus:border-[#FF8315]"
                                                                        />

                                                                        <input
                                                                            type="date"
                                                                            value={editContributionDate}
                                                                            onChange={(e) =>
                                                                                setEditContributionDate(e.target.value)
                                                                            }
                                                                            required
                                                                            className="w-full rounded-lg border border-[#D8D4C9] px-3 py-2 text-sm outline-none focus:border-[#FF8315]"
                                                                        />

                                                                        <input
                                                                            type="text"
                                                                            value={editContributionNote}
                                                                            onChange={(e) =>
                                                                                setEditContributionNote(e.target.value)
                                                                            }
                                                                            maxLength={500}
                                                                            placeholder="Note"
                                                                            className="w-full rounded-lg border border-[#D8D4C9] px-3 py-2 text-sm outline-none focus:border-[#FF8315] sm:col-span-2"
                                                                        />

                                                                    </div>

                                                                    <div className="flex gap-2">

                                                                        <button
                                                                            type="submit"
                                                                            disabled={actionLoading}
                                                                            className="rounded-lg bg-[#FF8315] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF3B0A] disabled:opacity-50"
                                                                        >
                                                                            {actionLoading ? "Updating..." : "Update"}
                                                                        </button>

                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setEditingContribution(null)}
                                                                            className="rounded-lg border border-[#D8D4C9] px-4 py-2 text-xs font-medium text-[#6F6B63]"
                                                                        >
                                                                            Cancel
                                                                        </button>

                                                                    </div>
                                                                </form>
                                                            )}

                                                        </div>
                                                    ))}

                                                </div>
                                            )}

                                        </div>
                                    )}

                                </div>
                            ))}

                        </div>
                    )}

                    {/* Overall Savings Progress */}
                    {!loadingGoals && goals.length > 0 && (
                        <div className="mt-7 rounded-2xl border border-[#DDD9CF] bg-white p-6 shadow-sm">

                            <div className="mb-4 flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF0E5]">
                                    <ArrowUpRight className="h-5 w-5 text-[#FF8315]" />
                                </div>

                                <div>
                                    <h3 className="font-semibold text-black">
                                        Overall Savings Progress
                                    </h3>

                                    <p className="text-xs text-[#777269]">
                                        Total savings compared to all your targets.
                                    </p>
                                </div>
                            </div>

                            <div className="mb-2 flex justify-between text-sm">
                                <span className="text-[#777269]">
                                    {formatCurrency(totalSaved)}
                                </span>

                                <span className="font-semibold text-black">
                                    {formatCurrency(totalTarget)}
                                </span>
                            </div>

                            <div className="h-3 overflow-hidden rounded-full bg-[#EEECE5]">
                                <div
                                    className="h-full rounded-full bg-[#FF8315] transition-all duration-500"
                                    style={{
                                        width: `${
                                            totalTarget > 0
                                                ? Math.min(
                                                    (totalSaved / totalTarget) * 100,
                                                    100
                                                )
                                                : 0
                                        }%`,
                                    }}
                                />
                            </div>

                            <p className="mt-2 text-right text-xs font-medium text-[#FF8315]">
                                {totalTarget > 0
                                    ? `${((totalSaved / totalTarget) * 100).toFixed(1)}% achieved`
                                    : "No target amount"}
                            </p>

                        </div>
                    )}

                </div>
            </main>
        </DashboardLayout>
    );
}
