"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import type { Group, GroupMember } from "@/types";
import { getMembersByGroup } from "@/lib/db/groups";
import {
  setWeeklyBudget,
  getWeeklyBudgets,
  getWeeklySpending,
} from "@/lib/db/budget";
import { useToast } from "@/components/shared/Toast";

const emptySubscribe = () => () => {};

interface WeeklyBudgetTrackerProps {
  group: Group;
  refreshKey?: number;
  onUpdate?: () => void;
}

interface BudgetWithSpending {
  memberName: string;
  weeklyLimit: number;
  spent: number;
}

export default function WeeklyBudgetTracker({
  group,
  refreshKey,
  onUpdate,
}: WeeklyBudgetTrackerProps) {
  const { toast } = useToast();
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [budgets, setBudgets] = useState<BudgetWithSpending[]>([]);
  const [editingMember, setEditingMember] = useState<string | null>(null);
  const [newLimit, setNewLimit] = useState("");
  const [isCollapsed, setIsCollapsed] = useState(true);

  const loadData = useCallback(async () => {
    if (!group.id) return;
    const membersList = await getMembersByGroup(group.id);
    setMembers(membersList);

    const budgetList = await getWeeklyBudgets(group.id);
    const budgetMap = new Map(budgetList.map((b) => [b.memberName, b.weeklyLimit]));

    const budgetsWithSpending: BudgetWithSpending[] = await Promise.all(
      membersList.map(async (m) => {
        const spent = await getWeeklySpending(group.id!, m.memberName);
        return {
          memberName: m.memberName,
          weeklyLimit: budgetMap.get(m.memberName) || 0,
          spent,
        };
      })
    );

    setBudgets(budgetsWithSpending);
  }, [group.id]);

  useEffect(() => {
    if (isClient && group.id) {
      loadData();
    }
  }, [isClient, group.id, loadData, refreshKey]);

  const handleSetBudget = async (memberName: string) => {
    if (!group.id || !newLimit) return;
    const limit = parseFloat(newLimit);
    if (isNaN(limit) || limit <= 0) return;

    try {
      await setWeeklyBudget(group.id, memberName, limit);
      setEditingMember(null);
      setNewLimit("");
      await loadData();
      onUpdate?.();
      toast("Budget updated", "success");
    } catch {
      toast("Failed to update budget", "error");
    }
  };

  const getBudgetStatus = (spent: number, limit: number) => {
    if (limit === 0) return "none";
    const percentage = (spent / limit) * 100;
    if (percentage >= 100) return "over";
    if (percentage >= 80) return "warning";
    return "ok";
  };

  if (!isClient) return null;

  const totalBudget = budgets.reduce((sum, b) => sum + b.weeklyLimit, 0);
  const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
  const combinedStatus = getBudgetStatus(totalSpent, totalBudget);
  const combinedPercentage = totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0;

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold text-gray-900">
          Weekly Budget
        </h3>
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="text-xs font-medium px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
        >
          {isCollapsed ? (totalBudget > 0 ? "Details" : "Set Limits") : "Collapse"}
        </button>
      </div>

      {totalBudget > 0 && isCollapsed && (
        <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
          <div className="flex justify-between text-xs text-gray-500 mb-1.5">
            <span className="font-medium text-gray-700">Combined</span>
            <span>₱{totalSpent.toFixed(2)} spent of ₱{totalBudget.toFixed(2)}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${
                combinedStatus === "over"
                  ? "bg-red-500"
                  : combinedStatus === "warning"
                  ? "bg-yellow-500"
                  : "bg-green-500"
              }`}
              style={{ width: `${combinedPercentage}%` }}
            />
          </div>
          {combinedStatus === "warning" && (
            <p className="text-xs text-yellow-600 mt-1.5">
              ⚠️ Approaching combined limit
            </p>
          )}
          {combinedStatus === "over" && (
            <p className="text-xs text-red-600 mt-1.5">
              🚨 Over combined budget!
            </p>
          )}
        </div>
      )}

      {!isCollapsed && (
        members.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-4">
            Add members to track budgets
          </p>
        ) : (
          <div className="space-y-3">
          {budgets.map((budget) => {
            const status = getBudgetStatus(budget.spent, budget.weeklyLimit);
            const percentage =
              budget.weeklyLimit > 0
                ? Math.min((budget.spent / budget.weeklyLimit) * 100, 100)
                : 0;

            return (
              <div
                key={budget.memberName}
                className="p-3 bg-white border border-gray-200 rounded-lg"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-gray-900 text-sm">
                    {budget.memberName}
                  </span>
                  {editingMember === budget.memberName ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={newLimit}
                        onChange={(e) => setNewLimit(e.target.value)}
                        placeholder="₱ Limit"
                        className="w-24 px-2 py-1 border border-gray-300 rounded text-sm"
                        onKeyDown={(e) =>
                          e.key === "Enter" && handleSetBudget(budget.memberName)
                        }
                      />
                      <button
                        onClick={() => handleSetBudget(budget.memberName)}
                        className="text-green-600 hover:text-green-700 text-sm"
                      >
                        ✓
                      </button>
                      <button
                        onClick={() => {
                          setEditingMember(null);
                          setNewLimit("");
                        }}
                        className="text-gray-400 hover:text-gray-600 text-sm"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setEditingMember(budget.memberName);
                        setNewLimit(budget.weeklyLimit.toString());
                      }}
                      className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 transition-colors"
                    >
                      <span>
                        {budget.weeklyLimit > 0
                          ? `₱${budget.weeklyLimit}/wk`
                          : "Set limit"}
                      </span>
                      <span className="text-[10px] opacity-70">✎</span>
                    </button>
                  )}
                </div>

                {budget.weeklyLimit > 0 && (
                  <>
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>₱{budget.spent.toFixed(2)} spent</span>
                      <span>₱{budget.weeklyLimit.toFixed(2)} limit</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          status === "over"
                            ? "bg-red-500"
                            : status === "warning"
                            ? "bg-yellow-500"
                            : "bg-green-500"
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    {status === "warning" && (
                      <p className="text-xs text-yellow-600 mt-1">
                        ⚠️ Approaching weekly limit
                      </p>
                    )}
                    {status === "over" && (
                      <p className="text-xs text-red-600 mt-1">
                        🚨 Over weekly budget!
                      </p>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
        )
      )}
    </div>
  );
}
