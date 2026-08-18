"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import type { PersonalExpense, TimePeriod } from "@/types";
import { PERSONAL_CATEGORIES } from "@/types";
import { getAllPersonalExpenses, getPersonalExpensesByDateRange } from "@/lib/db/personal";

const emptySubscribe = () => () => {};

interface PersonalExpenseSummaryProps {
  refreshKey?: number;
}

export default function PersonalExpenseSummary({
  refreshKey,
}: PersonalExpenseSummaryProps) {
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [period, setPeriod] = useState<TimePeriod>("month");
  const [total, setTotal] = useState(0);
  const [categoryTotals, setCategoryTotals] = useState<Record<string, number>>(
    {}
  );
  const [count, setCount] = useState(0);

  const loadSummary = useCallback(async () => {
    const now = new Date();
    let startDate: string | undefined;
    let endDate: string | undefined;

    switch (period) {
      case "today":
        startDate = now.toISOString().split("T")[0];
        endDate = startDate;
        break;
      case "week": {
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        startDate = weekAgo.toISOString().split("T")[0];
        endDate = now.toISOString().split("T")[0];
        break;
      }
      case "month": {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        startDate = monthStart.toISOString().split("T")[0];
        endDate = now.toISOString().split("T")[0];
        break;
      }
      case "year": {
        const yearStart = new Date(now.getFullYear(), 0, 1);
        startDate = yearStart.toISOString().split("T")[0];
        endDate = now.toISOString().split("T")[0];
        break;
      }
      default:
        break;
    }

    let expenses: PersonalExpense[];
    if (startDate && endDate) {
      expenses = await getPersonalExpensesByDateRange(startDate, endDate);
    } else {
      expenses = await getAllPersonalExpenses();
    }

    setCount(expenses.length);
    setTotal(expenses.reduce((sum, e) => sum + e.amount, 0));

    const totals: Record<string, number> = {};
    for (const expense of expenses) {
      totals[expense.category] = (totals[expense.category] || 0) + expense.amount;
    }
    setCategoryTotals(totals);
  }, [period]);

  useEffect(() => {
    if (isClient) {
      loadSummary();
    }
  }, [isClient, loadSummary, refreshKey]);

  const sortedCategories = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  const getCategoryInfo = (cat: string) => {
    return (
      PERSONAL_CATEGORIES.find((c) => c.value === cat) || PERSONAL_CATEGORIES[10]
    );
  };

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">
          Spending Summary
        </h2>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as TimePeriod)}
          className="text-sm px-2 py-1 border border-gray-200 rounded-lg"
        >
          <option value="today">Today</option>
          <option value="week">This Week</option>
          <option value="month">This Month</option>
          <option value="year">This Year</option>
          <option value="all">All Time</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="text-center p-3 bg-blue-50 rounded-lg">
          <p className="text-2xl font-bold text-blue-600">
            ₱{total.toFixed(2)}
          </p>
          <p className="text-xs text-gray-500">Total Spent</p>
        </div>
        <div className="text-center p-3 bg-gray-50 rounded-lg">
          <p className="text-2xl font-bold text-gray-900">{count}</p>
          <p className="text-xs text-gray-500">Transactions</p>
        </div>
      </div>

      {sortedCategories.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-500 mb-2">
            Top Categories
          </h3>
          <div className="space-y-2">
            {sortedCategories.map(([category, amount]) => {
              const cat = getCategoryInfo(category);
              const percentage = total > 0 ? (amount / total) * 100 : 0;
              return (
                <div key={category}>
                  <div className="flex justify-between items-center text-sm mb-1">
                    <span className="flex items-center gap-2">
                      <span>{cat.icon}</span>
                      <span className="text-gray-700">
                        {cat.label}
                      </span>
                    </span>
                    <span className="font-medium text-gray-900">
                      ₱{amount.toFixed(2)}
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-1.5">
                    <div
                      className="bg-blue-500 h-1.5 rounded-full"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
