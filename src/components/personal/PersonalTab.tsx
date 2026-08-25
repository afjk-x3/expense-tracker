"use client";

import { useState, useCallback, useEffect, useSyncExternalStore } from "react";
import type { PersonalExpense, PersonalCategory, PersonalBudget } from "@/types";
import {
  addPersonalExpense,
  updatePersonalExpense,
  deletePersonalExpense,
  getAllPersonalExpenses,
  getPersonalBudget,
  setPersonalBudget,
} from "@/lib/db/personal";
import { useToast } from "@/components/shared/Toast";
import PersonalExpenseForm from "@/components/personal/PersonalExpenseForm";
import PersonalExpenseList from "@/components/personal/PersonalExpenseList";
import PersonalExpenseSummary from "@/components/personal/PersonalExpenseSummary";
import RecurringExpenses from "@/components/groups/RecurringExpenses";
import QuickAddTemplates from "@/components/groups/QuickAddTemplates";

const emptySubscribe = () => () => { };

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

  const [budget, setBudget] = useState<PersonalBudget | null>(null);
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState("");

  useEffect(() => {
    getPersonalBudget().then((b) => {
      setBudget(b);
      setBudgetInput(b?.amount.toString() || "");
    });
  }, [expenses]);

  const handleSaveBudget = async () => {
    const val = parseFloat(budgetInput);
    if (!isNaN(val)) {
      await setPersonalBudget(val);
      const b = await getPersonalBudget();
      setBudget(b);
      setIsEditingBudget(false);
    }
  };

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

  const currentMonth = new Date().toISOString().substring(0, 7);
  const spentThisMonth = expenses
    .filter((e) => e.date.startsWith(currentMonth))
    .reduce((sum, e) => sum + e.amount, 0);

  const budgetAmount = budget?.amount || 0;
  const remaining = budgetAmount - spentThisMonth;

  if (!isClient) return null;

  return (
    <div className="space-y-6">
      {/* Monthly Budget Card */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-medium text-gray-700">Monthly Budget</h3>
          <button
            onClick={() => {
              setIsEditingBudget(!isEditingBudget);
              if (!isEditingBudget) setBudgetInput(budget?.amount.toString() || "");
            }}
            className="text-xs text-blue-600 hover:text-blue-700"
          >
            {isEditingBudget ? "Cancel" : budget ? "Edit" : "Set Budget"}
          </button>
        </div>

        {isEditingBudget ? (
          <div className="flex gap-2 mb-2">
            <input
              type="number"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
              placeholder="Enter monthly budget..."
              autoFocus
            />
            <button
              onClick={handleSaveBudget}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
            >
              Save
            </button>
          </div>
        ) : budget ? (
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-500 mb-1">Budget</p>
              <p className="font-semibold text-gray-900">₱{budgetAmount.toFixed(2)}</p>
            </div>
            <div className="p-2 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-500 mb-1">Spent</p>
              <p className="font-semibold text-gray-900">₱{spentThisMonth.toFixed(2)}</p>
            </div>
            <div className={`p-2 rounded-lg ${remaining < 0 ? "bg-red-50" : "bg-gray-50"}`}>
              <p className={`text-xs mb-1 ${remaining < 0 ? "text-red-500" : "text-gray-500"}`}>Remaining</p>
              <p className={`font-semibold ${remaining < 0 ? "text-red-600" : "text-gray-900"}`}>
                {remaining < 0 ? "-" : ""}₱{Math.abs(remaining).toFixed(2)}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-500 text-center">No monthly budget set.</p>
        )}
      </div>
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
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${subTab === "track" ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-100"
            }`}
        >
          Expenses
        </button>
        <button
          onClick={() => setSubTab("summary")}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${subTab === "summary" ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-100"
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
