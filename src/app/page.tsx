"use client";

import { useState, useCallback, useEffect, useSyncExternalStore } from "react";
import type { Group, PersonalExpense, Expense, NavTab, PersonalCategory } from "@/types";
import {
  addPersonalExpense,
  updatePersonalExpense,
  deletePersonalExpense,
  getAllPersonalExpenses,
  processRecurringExpenses,
} from "@/lib/db";
import Header from "@/components/Header";
import PersonalExpenseForm from "@/components/PersonalExpenseForm";
import PersonalExpenseList from "@/components/PersonalExpenseList";
import PersonalExpenseSummary from "@/components/PersonalExpenseSummary";
import GroupList from "@/components/GroupList";
import GroupExpenseForm from "@/components/GroupExpenseForm";
import GroupExpenseList from "@/components/GroupExpenseList";
import SettlementDashboard from "@/components/SettlementDashboard";
import RecurringExpenses from "@/components/RecurringExpenses";
import QuickAddTemplates from "@/components/QuickAddTemplates";
import WeeklyBudgetTracker from "@/components/WeeklyBudgetTracker";
import ExportSummary from "@/components/ExportSummary";
import Polls from "@/components/Polls";

const emptySubscribe = () => () => {};

export default function Home() {
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [activeTab, setActiveTab] = useState<NavTab>("personal");
  const [personalExpenses, setPersonalExpenses] = useState<PersonalExpense[]>([]);
  const [editingPersonal, setEditingPersonal] = useState<PersonalExpense | null>(null);
  const [personalTab, setPersonalTab] = useState<"track" | "summary">("track");
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [editingGroupExpense, setEditingGroupExpense] = useState<Expense | null>(null);
  const [groupTab, setGroupTab] = useState<"expenses" | "settle">("expenses");
  const [refreshKey, setRefreshKey] = useState(0);
  const [groupQuickFill, setGroupQuickFill] = useState<{ amount: number; description: string } | null>(null);

  const loadPersonalExpenses = useCallback(async () => {
    const all = await getAllPersonalExpenses();
    setPersonalExpenses(all);
  }, []);

  useEffect(() => {
    if (isClient) {
      loadPersonalExpenses();
      processRecurringExpenses();
    }
  }, [isClient, loadPersonalExpenses]);

  const handlePersonalSubmit = async (
    data: Omit<PersonalExpense, "id" | "createdAt" | "updatedAt">
  ) => {
    if (editingPersonal?.id) {
      await updatePersonalExpense(editingPersonal.id, data);
      setEditingPersonal(null);
    } else {
      await addPersonalExpense(data);
    }
    await loadPersonalExpenses();
    setRefreshKey((k) => k + 1);
  };

  const handlePersonalEdit = useCallback((expense: PersonalExpense) => {
    setEditingPersonal(expense);
    setPersonalTab("track");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handlePersonalDelete = async (id: number) => {
    if (confirm("Delete this expense?")) {
      await deletePersonalExpense(id);
      await loadPersonalExpenses();
      setRefreshKey((k) => k + 1);
    }
  };

  const handleGroupExpenseAdded = () => {
    setRefreshKey((k) => k + 1);
  };

  const handleQuickAdd = (template: { amount: number; description: string; category: string }) => {
    handlePersonalSubmit({
      amount: template.amount,
      category: template.category as PersonalCategory,
      description: template.description,
      date: new Date().toISOString().split("T")[0],
    });
  };

  if (!isClient) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="max-w-lg mx-auto px-4 py-6">
        {activeTab === "personal" ? (
          <div className="space-y-6">
            <QuickAddTemplates onUseTemplate={handleQuickAdd} refreshKey={refreshKey} />

            <div className="bg-white rounded-xl p-4 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                {editingPersonal ? "Edit Expense" : "Add Expense"}
              </h2>
              <PersonalExpenseForm
                onSubmit={handlePersonalSubmit}
                initialData={editingPersonal || undefined}
                onCancel={editingPersonal ? () => setEditingPersonal(null) : undefined}
              />
            </div>

            <div className="flex gap-1 bg-white rounded-lg p-1 shadow-sm">
              <button
                onClick={() => setPersonalTab("track")}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                  personalTab === "track"
                    ? "bg-blue-600 text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                Expenses
              </button>
              <button
                onClick={() => setPersonalTab("summary")}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                  personalTab === "summary"
                    ? "bg-blue-600 text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                Summary
              </button>
            </div>

            {personalTab === "track" ? (
              <PersonalExpenseList
                expenses={personalExpenses}
                onEdit={handlePersonalEdit}
                onDelete={handlePersonalDelete}
              />
            ) : (
              <PersonalExpenseSummary refreshKey={refreshKey} />
            )}

            <RecurringExpenses refreshKey={refreshKey} onUpdate={() => setRefreshKey((k) => k + 1)} />
          </div>
        ) : (
          <div className="space-y-6">
            <GroupList
              onSelectGroup={setSelectedGroup}
              refreshKey={refreshKey}
            />

            {selectedGroup && (
              <div className="space-y-4">
                <QuickAddTemplates
                  isGroup
                  onUseTemplate={(template) => {
                    setGroupQuickFill({ amount: template.amount, description: template.description });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  refreshKey={refreshKey}
                />

                <div className="bg-white rounded-xl p-4 shadow-sm">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">
                    Add to {selectedGroup.name}
                  </h2>
                  <GroupExpenseForm
                    group={selectedGroup}
                    onExpenseAdded={() => {
                      handleGroupExpenseAdded();
                      setGroupQuickFill(null);
                    }}
                    initialData={editingGroupExpense || undefined}
                    quickFill={groupQuickFill}
                    onCancel={
                      editingGroupExpense
                        ? () => setEditingGroupExpense(null)
                        : undefined
                    }
                  />
                </div>

                <div className="flex gap-1 bg-white rounded-lg p-1 shadow-sm">
                  <button
                    onClick={() => setGroupTab("expenses")}
                    className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                      groupTab === "expenses"
                        ? "bg-blue-600 text-white"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    Expenses
                  </button>
                  <button
                    onClick={() => setGroupTab("settle")}
                    className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                      groupTab === "settle"
                        ? "bg-blue-600 text-white"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    Settle Up
                  </button>
                </div>

                {groupTab === "expenses" ? (
                  <GroupExpenseList
                    group={selectedGroup}
                    onEdit={(expense) => {
                      setEditingGroupExpense(expense);
                      setGroupTab("expenses");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    onDelete={() => setRefreshKey((k) => k + 1)}
                    refreshKey={refreshKey}
                  />
                ) : (
                  <SettlementDashboard
                    group={selectedGroup}
                    refreshKey={refreshKey}
                  />
                )}

                <WeeklyBudgetTracker
                  group={selectedGroup}
                  refreshKey={refreshKey}
                  onUpdate={() => setRefreshKey((k) => k + 1)}
                />

                <RecurringExpenses
                  group={selectedGroup}
                  refreshKey={refreshKey}
                  onUpdate={() => setRefreshKey((k) => k + 1)}
                />

                <ExportSummary group={selectedGroup} />

                <Polls
                  group={selectedGroup}
                  refreshKey={refreshKey}
                  onUpdate={() => setRefreshKey((k) => k + 1)}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
