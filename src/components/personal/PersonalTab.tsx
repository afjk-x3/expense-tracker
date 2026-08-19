"use client";

import { useState, useCallback, useEffect, useSyncExternalStore } from "react";
import type { PersonalExpense, PersonalCategory } from "@/types";
import {
  addPersonalExpense,
  updatePersonalExpense,
  deletePersonalExpense,
  getAllPersonalExpenses,
} from "@/lib/db/personal";
import { useToast } from "@/components/shared/Toast";
import PersonalExpenseForm from "@/components/personal/PersonalExpenseForm";
import PersonalExpenseList from "@/components/personal/PersonalExpenseList";
import PersonalExpenseSummary from "@/components/personal/PersonalExpenseSummary";
import RecurringExpenses from "@/components/groups/RecurringExpenses";
import QuickAddTemplates from "@/components/groups/QuickAddTemplates";

const emptySubscribe = () => () => {};

interface PersonalTabProps {
  refreshKey: number;
  onRefresh: () => void;
}

export default function PersonalTab({ refreshKey, onRefresh }: PersonalTabProps) {
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const { toast } = useToast();
  const [expenses, setExpenses] = useState<PersonalExpense[]>([]);
  const [editing, setEditing] = useState<PersonalExpense | null>(null);
  const [subTab, setSubTab] = useState<"track" | "summary">("track");

  const loadExpenses = useCallback(async () => {
    const all = await getAllPersonalExpenses();
    setExpenses(all);
  }, []);

  useEffect(() => {
    if (isClient) loadExpenses();
  }, [isClient, loadExpenses, refreshKey]);

  const handleSubmit = async (
    data: Omit<PersonalExpense, "id" | "createdAt" | "updatedAt">
  ) => {
    try {
      if (editing?.id) {
        await updatePersonalExpense(editing.id, data);
        setEditing(null);
        toast("Expense updated", "success");
      } else {
        await addPersonalExpense(data);
        toast("Expense added", "success");
      }
      await loadExpenses();
      onRefresh();
    } catch {
      toast("Failed to save expense", "error");
    }
  };

  const handleEdit = useCallback((expense: PersonalExpense) => {
    setEditing(expense);
    setSubTab("track");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleDelete = async (id: number) => {
    if (confirm("Delete this expense?")) {
      try {
        await deletePersonalExpense(id);
        await loadExpenses();
        onRefresh();
        toast("Expense deleted", "success");
      } catch {
        toast("Failed to delete expense", "error");
      }
    }
  };

  const handleQuickAdd = async (template: { amount: number; description: string; category: string }) => {
    await handleSubmit({
      amount: template.amount,
      category: template.category as PersonalCategory,
      description: template.description,
      date: new Date().toISOString().split("T")[0],
    });
  };

  if (!isClient) return null;

  return (
    <div className="space-y-6">
      <QuickAddTemplates onUseTemplate={handleQuickAdd} refreshKey={refreshKey} />

      <div className="bg-white rounded-xl p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          {editing ? "Edit Expense" : "Add Expense"}
        </h2>
        <PersonalExpenseForm
          onSubmit={handleSubmit}
          initialData={editing || undefined}
          onCancel={editing ? () => setEditing(null) : undefined}
        />
      </div>

      <div className="flex gap-1 bg-white rounded-lg p-1 shadow-sm">
        <button
          onClick={() => setSubTab("track")}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
            subTab === "track" ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          Expenses
        </button>
        <button
          onClick={() => setSubTab("summary")}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
            subTab === "summary" ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          Summary
        </button>
      </div>

      {subTab === "track" ? (
        <PersonalExpenseList expenses={expenses} onEdit={handleEdit} onDelete={handleDelete} />
      ) : (
        <PersonalExpenseSummary refreshKey={refreshKey} />
      )}

      <RecurringExpenses refreshKey={refreshKey} onUpdate={onRefresh} />
    </div>
  );
}
