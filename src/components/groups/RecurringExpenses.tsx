"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import type { Group, RecurringExpense } from "@/types";
import {
  addRecurringExpense,
  getRecurringExpenses,
  deleteRecurringExpense,
} from "@/lib/db/recurring";
import { useToast } from "@/components/shared/Toast";

const emptySubscribe = () => () => {};

interface RecurringExpensesProps {
  group?: Group | null;
  refreshKey?: number;
  onUpdate?: () => void;
}

export default function RecurringExpenses({
  group,
  refreshKey,
  onUpdate,
}: RecurringExpensesProps) {
  const { toast } = useToast();
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [recurring, setRecurring] = useState<RecurringExpense[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState<"weekly" | "monthly">("weekly");
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [dayOfMonth, setDayOfMonth] = useState(1);

  const loadRecurring = useCallback(async () => {
    const expenses = await getRecurringExpenses(group?.id ?? null);
    setRecurring(expenses);
  }, [group?.id]);

  useEffect(() => {
    if (isClient) loadRecurring();
  }, [isClient, loadRecurring, refreshKey]);

  const handleAdd = async () => {
    if (!amount || !description) return;

    try {
      await addRecurringExpense({
        groupId: group?.id ?? null,
        amount: parseFloat(amount),
        description,
        frequency,
        dayOfWeek: frequency === "weekly" ? dayOfWeek : undefined,
        dayOfMonth: frequency === "monthly" ? dayOfMonth : undefined,
        isActive: true,
      });

      setAmount("");
      setDescription("");
      setShowForm(false);
      await loadRecurring();
      onUpdate?.();
      toast("Recurring expense added", "success");
    } catch {
      toast("Failed to add recurring expense", "error");
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("Delete this recurring expense?")) {
      try {
        await deleteRecurringExpense(id);
        await loadRecurring();
        onUpdate?.();
        toast("Recurring expense removed", "success");
      } catch {
        toast("Failed to delete recurring expense", "error");
      }
    }
  };

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  if (!isClient) return null;

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Recurring Expenses
        </h3>
        <button
          onClick={() => setShowForm(!showForm)}
          className="text-sm text-blue-600 hover:text-blue-700"
        >
          {showForm ? "Cancel" : "+ Add"}
        </button>
      </div>

      {showForm && (
        <div className="space-y-3 mb-4 p-3 bg-gray-50 rounded-lg">
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount (₱)"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (e.g., Rent, WiFi)"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as "weekly" | "monthly")}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          >
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
          {frequency === "weekly" && (
            <select
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              {dayNames.map((day, i) => (
                <option key={i} value={i}>
                  {day}
                </option>
              ))}
            </select>
          )}
          {frequency === "monthly" && (
            <input
              type="number"
              min="1"
              max="31"
              value={dayOfMonth}
              onChange={(e) => setDayOfMonth(parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              placeholder="Day of month"
            />
          )}
          <button
            onClick={handleAdd}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 text-sm"
          >
            Add Recurring
          </button>
        </div>
      )}

      {recurring.length === 0 ? (
        <p className="text-sm text-gray-500 text-center py-4">
          No recurring expenses set up
        </p>
      ) : (
        <div className="space-y-2">
          {recurring.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg"
            >
              <div>
                <p className="font-medium text-gray-900 text-sm">
                  {r.description}
                </p>
                <p className="text-xs text-gray-500">
                  ₱{r.amount.toFixed(2)} · {r.frequency}
                  {r.frequency === "weekly" && r.dayOfWeek !== undefined
                    ? ` · ${dayNames[r.dayOfWeek]}`
                    : ""}
                  {r.frequency === "monthly" && r.dayOfMonth !== undefined
                    ? ` · Day ${r.dayOfMonth}`
                    : ""}
                </p>
              </div>
              <button
                onClick={() => handleDelete(r.id!)}
                className="text-gray-400 hover:text-red-600 text-sm"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
