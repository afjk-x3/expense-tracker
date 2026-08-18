import { db } from "./index";
import type { Expense, ExpenseSplit } from "@/types";

export async function createGroup(name: string) {
  return db.groups.add({ name, createdAt: new Date().toISOString() });
}

export async function getAllGroups() {
  return db.groups.toArray();
}

export async function deleteGroup(id: number) {
  await db.groupMembers.where("groupId").equals(id).delete();
  await db.expenses.where("groupId").equals(id).delete();
  await db.settlements.where("groupId").equals(id).delete();
  await db.groups.delete(id);
}

export async function addMember(groupId: number, memberName: string) {
  return db.groupMembers.add({
    groupId,
    memberName,
    createdAt: new Date().toISOString(),
  });
}

export async function getMembersByGroup(groupId: number) {
  return db.groupMembers.where("groupId").equals(groupId).toArray();
}

export async function deleteMember(id: number) {
  await db.groupMembers.delete(id);
}

export async function addGroupExpense(
  expense: Omit<Expense, "id" | "createdAt" | "updatedAt">,
  splits: Omit<ExpenseSplit, "id" | "isPaid">[]
) {
  const now = new Date().toISOString();
  const expenseId = await db.expenses.add({
    ...expense,
    createdAt: now,
    updatedAt: now,
  });

  for (const split of splits) {
    await db.expenseSplits.add({ ...split, expenseId, isPaid: false });
  }

  return expenseId;
}

export async function getExpensesByGroup(groupId: number) {
  return db.expenses.where("groupId").equals(groupId).reverse().sortBy("date");
}

export async function getSplitsByExpense(expenseId: number) {
  return db.expenseSplits.where("expenseId").equals(expenseId).toArray();
}

export async function updateSplitPaid(splitId: number, isPaid: boolean) {
  await db.expenseSplits.update(splitId, { isPaid });
}

export async function deleteGroupExpense(id: number) {
  await db.expenseSplits.where("expenseId").equals(id).delete();
  await db.expenses.delete(id);
}
