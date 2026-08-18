"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import { PERSONAL_CATEGORIES } from "@/types";
import { getAllPersonalExpenses } from "@/lib/db/personal";
import { getAllGroups, getExpensesByGroup } from "@/lib/db/groups";
import { getSettlementsByGroup } from "@/lib/db/settlements";

const emptySubscribe = () => () => {};

interface HistoryItem {
  id: string;
  type: "personal" | "group-expense" | "settlement";
  date: string;
  description: string;
  amount: number;
  detail: string;
  groupName?: string;
}

export default function HistoryView() {
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [filter, setFilter] = useState<"all" | "personal" | "groups">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: "",
    end: "",
  });

  const loadHistory = useCallback(async () => {
    const historyItems: HistoryItem[] = [];

    const personalExpenses = await getAllPersonalExpenses();
    for (const e of personalExpenses) {
      const cat = PERSONAL_CATEGORIES.find((c) => c.value === e.category);
      historyItems.push({
        id: `p-${e.id}`,
        type: "personal",
        date: e.date,
        description: e.description || cat?.label || "Personal expense",
        amount: e.amount,
        detail: cat?.label || "Other",
      });
    }

    const groups = await getAllGroups();
    for (const group of groups) {
      if (!group.id) continue;

      const expenses = await getExpensesByGroup(group.id);
      for (const e of expenses) {
        historyItems.push({
          id: `g-${e.id}`,
          type: "group-expense",
          date: e.date,
          description: e.description || "Group expense",
          amount: e.amount,
          detail: `Paid by ${e.paidBy}`,
          groupName: group.name,
        });
      }

      const settlements = await getSettlementsByGroup(group.id);
      for (const s of settlements) {
        historyItems.push({
          id: `s-${s.id}`,
          type: "settlement",
          date: s.date,
          description: `${s.fromMember} → ${s.toMember}`,
          amount: s.amount,
          detail: s.referenceNumber ? `Ref: ${s.referenceNumber}` : "Settlement",
          groupName: group.name,
        });
      }
    }

    historyItems.sort((a, b) => b.date.localeCompare(a.date));
    setItems(historyItems);
  }, []);

  useEffect(() => {
    if (isClient) loadHistory();
  }, [isClient, loadHistory]);

  const filtered = items.filter((item) => {
    if (filter === "personal" && item.type !== "personal") return false;
    if (filter === "groups" && item.type === "personal") return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (
        !item.description.toLowerCase().includes(q) &&
        !item.detail.toLowerCase().includes(q) &&
        !(item.groupName || "").toLowerCase().includes(q)
      ) {
        return false;
      }
    }

    if (dateRange.start && item.date < dateRange.start) return false;
    if (dateRange.end && item.date > dateRange.end) return false;

    return true;
  });

  const totalAmount = filtered.reduce((sum, item) => {
    if (item.type === "settlement") return sum - item.amount;
    return sum + item.amount;
  }, 0);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr + "T00:00:00");
    return date.toLocaleDateString("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getTypeIcon = (type: HistoryItem["type"]) => {
    switch (type) {
      case "personal":
        return "👤";
      case "group-expense":
        return "👥";
      case "settlement":
        return "💸";
    }
  };

  const getTypeColor = (type: HistoryItem["type"]) => {
    switch (type) {
      case "personal":
        return "bg-blue-100 text-blue-700";
      case "group-expense":
        return "bg-purple-100 text-purple-700";
      case "settlement":
        return "bg-green-100 text-green-700";
    }
  };

  if (!isClient) return null;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">History</h2>

        <div className="flex gap-1 mb-4 bg-gray-100 rounded-lg p-1">
          {(["all", "personal", "groups"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                filter === f
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {f === "all" ? "All" : f === "personal" ? "Personal" : "Groups"}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search expenses..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mb-3"
        />

        <div className="flex gap-2">
          <input
            type="date"
            value={dateRange.start}
            onChange={(e) =>
              setDateRange((prev) => ({ ...prev, start: e.target.value }))
            }
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
          <input
            type="date"
            value={dateRange.end}
            onChange={(e) =>
              setDateRange((prev) => ({ ...prev, end: e.target.value }))
            }
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="flex justify-between items-center mb-3">
          <span className="text-sm text-gray-500">
            {filtered.length} transaction{filtered.length !== 1 ? "s" : ""}
          </span>
          <span
            className={`text-sm font-semibold ${
              totalAmount >= 0 ? "text-gray-900" : "text-red-600"
            }`}
          >
            Total: ₱{Math.abs(totalAmount).toFixed(2)}
            {totalAmount < 0 ? " out" : ""}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>No transactions found</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-lg"
              >
                <span className="text-lg">{getTypeIcon(item.type)}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900 text-sm truncate">
                      {item.description}
                    </p>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${getTypeColor(
                        item.type
                      )}`}
                    >
                      {item.type === "personal"
                        ? "Personal"
                        : item.type === "settlement"
                        ? "Settled"
                        : item.groupName}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    {formatDate(item.date)} · {item.detail}
                  </p>
                </div>
                <span
                  className={`font-semibold text-sm whitespace-nowrap ${
                    item.type === "settlement" ? "text-green-600" : "text-gray-900"
                  }`}
                >
                  {item.type === "settlement" ? "-" : ""}₱
                  {item.amount.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
