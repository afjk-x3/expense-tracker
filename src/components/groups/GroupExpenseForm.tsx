"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import type { Group, GroupMember, Expense } from "@/types";
import { getMembersByGroup, addGroupExpense } from "@/lib/db/groups";

const emptySubscribe = () => () => { };

interface GroupExpenseFormProps {
  group: Group;
  onExpenseAdded: () => void;
  initialData?: Expense;
  quickFill?: { amount: number; description: string } | null;
  onCancel?: () => void;
}

export default function GroupExpenseForm({
  group,
  onExpenseAdded,
  initialData,
  quickFill,
  onCancel,
}: GroupExpenseFormProps) {
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [selectedPayer, setSelectedPayer] = useState(initialData?.paidBy || "");
  const [amount, setAmount] = useState(initialData?.amount?.toString() || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [date, setDate] = useState(initialData?.date || new Date().toISOString().split("T")[0]);

  useEffect(() => {
    if (isClient && group.id) {
      getMembersByGroup(group.id).then(setMembers);
    }
  }, [isClient, group.id]);

  useEffect(() => {
    if (quickFill) {
      setAmount(quickFill.amount.toString());
      setDescription(quickFill.description);
      setDate(new Date().toISOString().split("T")[0]);
    }
  }, [quickFill]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0 || !selectedPayer) return;

    const splitAmong = members;
    const shareAmount = parsedAmount / splitAmong.length;

    const splits = splitAmong.map((m) => ({
      expenseId: 0,
      memberName: m.memberName,
      shareAmount,
    }));

    await addGroupExpense(
      {
        groupId: group.id!,
        paidBy: selectedPayer,
        amount: parsedAmount,
        description,
        date,
      },
      splits
    );

    onExpenseAdded();
    if (!initialData) {
      setAmount("");
      setDescription("");
      setSelectedPayer("");
      setDate(new Date().toISOString().split("T")[0]);
    }
  };

  if (!isClient || members.length === 0) {
    return (
      <div className="text-center py-4 text-gray-500">
        Add members to the group first
      </div>
    );
  }

  const previewAmount = parseFloat(amount || "0") || 0;
  const previewPerPerson = previewAmount / members.length || 0;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="amount"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Amount (₱)
        </label>
        <input
          type="number"
          id="amount"
          name="amount"
          step="0.01"
          min="0"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>

      <div>
        <label
          htmlFor="paidBy"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Paid by
        </label>
        <select
          id="paidBy"
          value={selectedPayer}
          onChange={(e) => setSelectedPayer(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        >
          <option value="">Select who paid</option>
          {members.map((m) => (
            <option key={m.id} value={m.memberName}>
              {m.memberName}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="description"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Description
        </label>
        <input
          type="text"
          id="description"
          name="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What was this expense for?"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label
          htmlFor="date"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Date
        </label>
        <input
          type="date"
          id="date"
          name="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>

      <div className="bg-blue-50 p-3 rounded-lg">
        <p className="text-sm text-blue-700">
          Split evenly: ₱{previewPerPerson.toFixed(2)} per person ({members.length} member{members.length !== 1 ? "s" : ""})
        </p>
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          {initialData ? "Update" : "Add Expense"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
