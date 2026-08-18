import { db } from "./index";

export async function setWeeklyBudget(
  groupId: number,
  memberName: string,
  weeklyLimit: number
) {
  const existing = await db.weeklyBudgets
    .where("groupId")
    .equals(groupId)
    .and((b) => b.memberName === memberName)
    .first();

  if (existing) {
    await db.weeklyBudgets.update(existing.id!, { weeklyLimit });
  } else {
    await db.weeklyBudgets.add({
      groupId,
      memberName,
      weeklyLimit,
      createdAt: new Date().toISOString(),
    });
  }
}

export async function getWeeklyBudgets(groupId: number) {
  return db.weeklyBudgets.where("groupId").equals(groupId).toArray();
}

export async function getWeeklySpending(groupId: number, memberName: string) {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const startDate = startOfWeek.toISOString().split("T")[0];
  const endDate = now.toISOString().split("T")[0];

  const expenses = await db.expenses
    .where("groupId")
    .equals(groupId)
    .and((e) => e.date >= startDate && e.date <= endDate)
    .toArray();

  let totalSpent = 0;
  for (const expense of expenses) {
    const splits = await db.expenseSplits
      .where("expenseId")
      .equals(expense.id!)
      .and((s) => s.memberName === memberName)
      .toArray();
    totalSpent += splits.reduce((sum, s) => sum + s.shareAmount, 0);
  }

  return totalSpent;
}
