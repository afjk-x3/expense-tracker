"use client";

import { useState, useSyncExternalStore } from "react";
import type { Group, Expense } from "@/types";
import { useToast } from "@/components/shared/Toast";
import GroupList from "@/components/groups/GroupList";
import GroupExpenseForm from "@/components/groups/GroupExpenseForm";
import GroupExpenseList from "@/components/groups/GroupExpenseList";
import SettlementDashboard from "@/components/groups/SettlementDashboard";
import RecurringExpenses from "@/components/groups/RecurringExpenses";
import QuickAddTemplates from "@/components/groups/QuickAddTemplates";
import WeeklyBudgetTracker from "@/components/groups/WeeklyBudgetTracker";
import ExportSummary from "@/components/groups/ExportSummary";
import Polls from "@/components/groups/Polls";

const emptySubscribe = () => () => {};

interface GroupsTabProps {
  refreshKey: number;
  onRefresh: () => void;
}

export default function GroupsTab({ refreshKey, onRefresh }: GroupsTabProps) {
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const { toast } = useToast();
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [groupTab, setGroupTab] = useState<"expenses" | "settle">("expenses");
  const [quickFill, setQuickFill] = useState<{ amount: number; description: string } | null>(null);

  const handleExpenseAdded = () => {
    onRefresh();
    setQuickFill(null);
    toast("Group expense added", "success");
  };

  if (!isClient) return null;

  return (
    <div className="space-y-6">
      <GroupList onSelectGroup={setSelectedGroup} refreshKey={refreshKey} />

      {selectedGroup && (
        <div className="space-y-4">
          <QuickAddTemplates
            isGroup
            onUseTemplate={(template) => {
              setQuickFill({ amount: template.amount, description: template.description });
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
              onExpenseAdded={handleExpenseAdded}
              initialData={editingExpense || undefined}
              quickFill={quickFill}
              onCancel={editingExpense ? () => setEditingExpense(null) : undefined}
            />
          </div>

          <div className="flex gap-1 bg-white rounded-lg p-1 shadow-sm">
            <button
              onClick={() => setGroupTab("expenses")}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                groupTab === "expenses" ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              Expenses
            </button>
            <button
              onClick={() => setGroupTab("settle")}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                groupTab === "settle" ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              Settle Up
            </button>
          </div>

          {groupTab === "expenses" ? (
            <GroupExpenseList
              group={selectedGroup}
              onEdit={(expense) => {
                setEditingExpense(expense);
                setGroupTab("expenses");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onDelete={onRefresh}
              refreshKey={refreshKey}
            />
          ) : (
            <SettlementDashboard group={selectedGroup} refreshKey={refreshKey} />
          )}

          <WeeklyBudgetTracker group={selectedGroup} refreshKey={refreshKey} onUpdate={onRefresh} />
          <RecurringExpenses group={selectedGroup} refreshKey={refreshKey} onUpdate={onRefresh} />
          <ExportSummary group={selectedGroup} />
          <Polls group={selectedGroup} refreshKey={refreshKey} onUpdate={onRefresh} />
        </div>
      )}
    </div>
  );
}
