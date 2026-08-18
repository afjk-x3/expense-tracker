"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import type { Group, Settlement } from "@/types";
import {
  getSimplifiedDebts,
  addSettlement,
  getSettlementsByGroup,
} from "@/lib/db/settlements";
import { useToast } from "@/components/shared/Toast";

const emptySubscribe = () => () => {};

interface SettlementDashboardProps {
  group: Group;
  refreshKey?: number;
}

export default function SettlementDashboard({
  group,
  refreshKey,
}: SettlementDashboardProps) {
  const { toast } = useToast();
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [debts, setDebts] = useState<{ from: string; to: string; amount: number }[]>([]);
  const [history, setHistory] = useState<Settlement[]>([]);
  const [settleForm, setSettleForm] = useState<{
    from: string;
    to: string;
    amount: number;
    reference: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    if (!group.id) return;
    const simplified = await getSimplifiedDebts(group.id);
    setDebts(simplified);
    const settlements = await getSettlementsByGroup(group.id);
    setHistory(settlements);
  }, [group.id]);

  useEffect(() => {
    if (isClient && group.id) {
      loadData();
    }
  }, [isClient, group.id, loadData, refreshKey]);

  const handleSettle = async () => {
    if (!group.id || !settleForm) return;
    try {
      await addSettlement({
        groupId: group.id,
        fromMember: settleForm.from,
        toMember: settleForm.to,
        amount: settleForm.amount,
        date: new Date().toISOString().split("T")[0],
        referenceNumber: settleForm.reference || undefined,
      });
      setSettleForm(null);
      await loadData();
      toast("Payment recorded", "success");
    } catch {
      toast("Failed to record payment", "error");
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr + "T00:00:00");
    return date.toLocaleDateString("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  if (!isClient) return null;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-900">
        Settlement Dashboard
      </h2>

      {debts.length === 0 ? (
        <div className="bg-green-50 p-4 rounded-xl text-center">
          <p className="text-green-700 font-medium">
            All settled up! No debts.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {debts.map((debt, i) => (
            <div
              key={i}
              className="bg-white p-4 rounded-xl shadow-sm flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <span className="text-red-500 font-medium">{debt.from}</span>
                <span className="text-gray-400">→</span>
                <span className="text-green-500 font-medium">{debt.to}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-900">
                  ₱{debt.amount.toFixed(2)}
                </span>
                <button
                  onClick={() =>
                    setSettleForm({
                      from: debt.from,
                      to: debt.to,
                      amount: debt.amount,
                      reference: "",
                    })
                  }
                  className="text-sm bg-blue-600 text-white px-2 py-1 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Settle
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {settleForm && (
        <div className="bg-white p-4 rounded-xl shadow-sm border border-blue-200">
          <h3 className="font-medium text-gray-900 mb-3">
            Record Payment: {settleForm.from} → {settleForm.to}
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">
                Amount
              </label>
              <input
                type="number"
                value={settleForm.amount}
                onChange={(e) =>
                  setSettleForm({
                    ...settleForm,
                    amount: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">
                GCash/Maya Reference (optional)
              </label>
              <input
                type="text"
                value={settleForm.reference}
                onChange={(e) =>
                  setSettleForm({ ...settleForm, reference: e.target.value })
                }
                placeholder="Reference number"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleSettle}
                className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition-colors"
              >
                Confirm Payment
              </button>
              <button
                onClick={() => setSettleForm(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-medium text-gray-500 mb-2">
            Settlement History
          </h3>
          <div className="space-y-2">
            {history.map((settlement) => (
              <div
                key={settlement.id}
                className="bg-white p-3 rounded-lg shadow-sm"
              >
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-gray-900">
                      <span className="font-medium">{settlement.fromMember}</span>
                      {" → "}
                      <span className="font-medium">{settlement.toMember}</span>
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatDate(settlement.date)}
                      {settlement.referenceNumber &&
                        ` · Ref: ${settlement.referenceNumber}`}
                    </p>
                  </div>
                  <span className="font-semibold text-green-600">
                    ₱{settlement.amount.toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
