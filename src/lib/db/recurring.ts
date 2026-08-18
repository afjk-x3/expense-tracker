import { db } from "./index";
import type { RecurringExpense } from "@/types";
import { getMembersByGroup, addGroupExpense } from "./groups";
import { addPersonalExpense } from "./personal";

export async function addRecurringExpense(
  expense: Omit<RecurringExpense, "id" | "createdAt">
) {
  return db.recurringExpenses.add({
    ...expense,
    createdAt: new Date().toISOString(),
  });
}

export async function getRecurringExpenses(groupId?: number | null) {
  if (groupId != null) {
    return db.recurringExpenses
      .where("groupId")
      .equals(groupId)
      .toArray();
  }
  return db.recurringExpenses.toArray();
}

export async function updateRecurringExpense(
  id: number,
  updates: Partial<Omit<RecurringExpense, "id" | "createdAt">>
) {
  await db.recurringExpenses.update(id, updates);
}

export async function deleteRecurringExpense(id: number) {
  await db.recurringExpenses.delete(id);
}

export async function logRecurringExpense(id: number) {
  const expense = await db.recurringExpenses.get(id);
  if (!expense || !expense.isActive) return;

  const today = new Date().toISOString().split("T")[0];
  if (expense.lastLogged === today) return;

  if (expense.groupId) {
    const members = await getMembersByGroup(expense.groupId);
    const shareAmount = expense.amount / members.length;
    const splits = members.map((m) => ({
      expenseId: 0,
      memberName: m.memberName,
      shareAmount,
    }));

    await addGroupExpense(
      {
        groupId: expense.groupId,
        paidBy: members[0]?.memberName || "",
        amount: expense.amount,
        description: expense.description,
        date: today,
      },
      splits
    );
  } else {
    await addPersonalExpense({
      amount: expense.amount,
      category: "other",
      description: expense.description,
      date: today,
    });
  }

  await db.recurringExpenses.update(id, { lastLogged: today });
}

export async function processRecurringExpenses() {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const dayOfMonth = now.getDate();

  const allRecurring = await db.recurringExpenses.where("isActive").equals(1).toArray();

  for (const expense of allRecurring) {
    let shouldLog = false;

    if (expense.frequency === "weekly" && expense.dayOfWeek === dayOfWeek) {
      shouldLog = true;
    } else if (
      expense.frequency === "monthly" &&
      expense.dayOfMonth === dayOfMonth
    ) {
      shouldLog = true;
    }

    if (shouldLog) {
      await logRecurringExpense(expense.id!);
    }
  }
}
