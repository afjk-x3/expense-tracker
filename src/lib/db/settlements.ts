import { db } from "./index";
import type { Settlement } from "@/types";
import { getExpensesByGroup } from "./groups";


export async function addSettlement(
  settlement: Omit<Settlement, "id" | "createdAt">
) {
  return db.settlements.add({
    ...settlement,
    createdAt: new Date().toISOString(),
  });
}

export async function getSettlementsByGroup(groupId: number) {
  return db.settlements.where("groupId").equals(groupId).reverse().sortBy("date");
}

export async function calculateBalances(groupId: number) {
  const expenses = await getExpensesByGroup(groupId);
  const splits = await db.expenseSplits.toArray();
  const settlements = await getSettlementsByGroup(groupId);

  const balances: Record<string, number> = {};

  for (const expense of expenses) {
    if (!expense.paidBy) continue;
    const expenseSplits = splits.filter((s) => s.expenseId === expense.id);
    const totalSplit = expenseSplits.reduce((sum, s) => sum + s.shareAmount, 0);

    balances[expense.paidBy] = (balances[expense.paidBy] || 0) + totalSplit;

    for (const split of expenseSplits) {
      balances[split.memberName] = (balances[split.memberName] || 0) - split.shareAmount;
    }
  }

  for (const settlement of settlements) {
    balances[settlement.fromMember] = (balances[settlement.fromMember] || 0) + settlement.amount;
    balances[settlement.toMember] = (balances[settlement.toMember] || 0) - settlement.amount;
  }

  return balances;
}

export async function getSimplifiedDebts(groupId: number) {
  const balances = await calculateBalances(groupId);
  const debtors: { name: string; amount: number }[] = [];
  const creditors: { name: string; amount: number }[] = [];

  for (const [name, balance] of Object.entries(balances)) {
    if (balance < -0.01) {
      debtors.push({ name, amount: Math.abs(balance) });
    } else if (balance > 0.01) {
      creditors.push({ name, amount: balance });
    }
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const debts: { from: string; to: string; amount: number }[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].amount, creditors[j].amount);
    if (amount > 0.01) {
      debts.push({
        from: debtors[i].name,
        to: creditors[j].name,
        amount: Math.round(amount * 100) / 100,
      });
    }
    debtors[i].amount -= amount;
    creditors[j].amount -= amount;
    if (debtors[i].amount < 0.01) i++;
    if (creditors[j].amount < 0.01) j++;
  }

  return debts;
}
