"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import type { Group, Expense } from "@/types";
import { getExpensesByGroup, deleteGroupExpense, getSplitsByExpense } from "@/lib/db/groups";
import { useToast } from "@/components/shared/Toast";

const emptySubscribe = () => () => {};

interface GroupExpenseListProps {
  group: Group;
  onEdit: (expense: Expense) => void;
  onDelete: () => void;
  refreshKey?: number;
}

export default function GroupExpenseList({
  group,
  onEdit,
  onDelete,
  refreshKey,
}: GroupExpenseListProps) {
  const { toast } = useToast();
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [expenseSplits, setExpenseSplits] = useState<
    Record<number, { memberName: string; shareAmount: number }[]>
  >({});

  const loadExpenses = useCallback(async () => {
    if (!group.id) return;
    const groupExpenses = await getExpensesByGroup(group.id);
    setExpenses(groupExpenses);

    const splitsMap: Record<
      number,
      { memberName: string; shareAmount: number }[]
    > = {};
    for (const expense of groupExpenses) {
      if (expense.id) {
        splitsMap[expense.id] = await getSplitsByExpense(expense.id);
      }
    }
    setExpenseSplits(splitsMap);
  }, [group.id]);

  useEffect(() => {
    if (isClient && group.id) {
      loadExpenses();
    }
  }, [isClient, group.id, loadExpenses, refreshKey]);

  const handleDelete = async (id: number) => {
    if (confirm("Delete this expense?")) {
      try {
        await deleteGroupExpense(id);
        await loadExpenses();
        onDelete();
        toast("Expense deleted", "success");
      } catch {
        toast("Failed to delete expense", "error");
      }
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr + "T00:00:00");
    return date.toLocaleDateString("en-PH", { month: "short", day: "numeric" });
  };

  if (!isClient) return null;

  if (expenses.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <p>No expenses yet</p>
        <p className="text-sm mt-1">Add the first group expense above</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {expenses.map((expense) => (
        <div
          key={expense.id}
          className="bg-white border border-gray-200 rounded-lg p-3"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900">
                {expense.description || "Group expense"}
              </p>
              <p className="text-sm text-gray-500">
                {formatDate(expense.date)} · Paid by {expense.paidBy}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-900">
                ₱{expense.amount.toFixed(2)}
              </span>
              <button
                onClick={() => onEdit(expense)}
                className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
              >
                ✏️
              </button>
              <button
                onClick={() => expense.id && handleDelete(expense.id)}
                className="p-1 text-gray-400 hover:text-red-600 transition-colors"
              >
                🗑️
              </button>
            </div>
          </div>
          {expense.id && expenseSplits[expense.id] && (
            <div className="mt-2 flex flex-wrap gap-1">
              {expenseSplits[expense.id].map((split, i) => (
                <span
                  key={i}
                  className="text-xs bg-white px-2 py-1 rounded-full text-gray-600"
                >
                  {split.memberName}: ₱{split.shareAmount.toFixed(2)}
                </span>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
