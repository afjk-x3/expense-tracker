"use client";

import type { PersonalExpense } from "@/types";
import { PERSONAL_CATEGORIES } from "@/types";

interface PersonalExpenseListProps {
  expenses: PersonalExpense[];
  onEdit: (expense: PersonalExpense) => void;
  onDelete: (id: number) => void;
}

export default function PersonalExpenseList({
  expenses,
  onEdit,
  onDelete,
}: PersonalExpenseListProps) {
  const getCategoryInfo = (category: string) => {
    return (
      PERSONAL_CATEGORIES.find((c) => c.value === category) ||
      PERSONAL_CATEGORIES[10]
    );
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr + "T00:00:00");
    return date.toLocaleDateString("en-PH", { month: "short", day: "numeric" });
  };

  if (expenses.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p className="text-lg">No expenses yet</p>
        <p className="text-sm mt-1">Add your first expense above</p>
      </div>
    );
  }

  const grouped = expenses.reduce<Record<string, PersonalExpense[]>>(
    (acc, expense) => {
      if (!acc[expense.date]) acc[expense.date] = [];
      acc[expense.date].push(expense);
      return acc;
    },
    {}
  );

  return (
    <div className="space-y-4">
      {Object.entries(grouped).map(([date, dayExpenses]) => {
        const dayTotal = dayExpenses.reduce((sum, e) => sum + e.amount, 0);
        return (
          <div key={date}>
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-sm font-medium text-gray-500">
                {formatDate(date)}
              </h3>
              <span className="text-sm font-medium text-gray-500">
                ₱{dayTotal.toFixed(2)}
              </span>
            </div>
            <div className="space-y-2">
              {dayExpenses.map((expense) => {
                const cat = getCategoryInfo(expense.category);
                return (
                  <div
                    key={expense.id}
                    className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{cat.icon}</span>
                      <div>
                        <p className="font-medium text-gray-900">
                          {expense.description || cat.label}
                        </p>
                        <p className="text-xs text-gray-500">
                          {cat.label}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-900">
                        ₱{expense.amount.toFixed(2)}
                      </span>
                      <button
                        onClick={() => onEdit(expense)}
                        className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                        aria-label="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => expense.id && onDelete(expense.id)}
                        className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                        aria-label="Delete"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
