import Dexie, { type Table } from "dexie";
import type {
  Group,
  GroupMember,
  Expense,
  ExpenseSplit,
  Settlement,
  PersonalExpense,
  RecurringExpense,
  ExpenseTemplate,
  WeeklyBudget,
  Poll,
} from "@/types";

class ExpenseTrackerDB extends Dexie {
  groups!: Table<Group>;
  groupMembers!: Table<GroupMember>;
  expenses!: Table<Expense>;
  expenseSplits!: Table<ExpenseSplit>;
  settlements!: Table<Settlement>;
  personalExpenses!: Table<PersonalExpense>;
  recurringExpenses!: Table<RecurringExpense>;
  expenseTemplates!: Table<ExpenseTemplate>;
  weeklyBudgets!: Table<WeeklyBudget>;
  polls!: Table<Poll>;

  constructor() {
    super("ExpenseTrackerDB");
    this.version(1).stores({
      groups: "++id, name",
      groupMembers: "++id, groupId, memberName",
      expenses: "++id, groupId, paidBy, date, createdAt",
      expenseSplits: "++id, expenseId, memberName",
      settlements: "++id, groupId, fromMember, toMember, date",
      personalExpenses: "++id, category, date, createdAt",
      recurringExpenses: "++id, groupId, isActive",
      expenseTemplates: "++id, isGroupTemplate",
      weeklyBudgets: "++id, groupId, memberName",
      polls: "++id, groupId, isOpen",
    });
  }
}

export const db = new ExpenseTrackerDB();

// Personal Expenses
export async function addPersonalExpense(
  expense: Omit<PersonalExpense, "id" | "createdAt" | "updatedAt">
) {
  const now = new Date().toISOString();
  return db.personalExpenses.add({
    ...expense,
    createdAt: now,
    updatedAt: now,
  });
}

export async function updatePersonalExpense(
  id: number,
  updates: Partial<Omit<PersonalExpense, "id" | "createdAt">>
) {
  await db.personalExpenses.update(id, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

export async function deletePersonalExpense(id: number) {
  await db.personalExpenses.delete(id);
}

export async function getAllPersonalExpenses() {
  return db.personalExpenses.orderBy("date").reverse().toArray();
}

export async function getPersonalExpensesByDateRange(start: string, end: string) {
  return db.personalExpenses
    .where("date")
    .between(start, end, true, true)
    .reverse()
    .sortBy("date");
}

// Groups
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

// Group Members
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

// Group Expenses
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

// Settlements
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

// Recurring Expenses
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

  const now = new Date();
  const today = now.toISOString().split("T")[0];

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

// Expense Templates
export async function addTemplate(
  template: Omit<ExpenseTemplate, "id" | "createdAt">
) {
  return db.expenseTemplates.add({
    ...template,
    createdAt: new Date().toISOString(),
  });
}

export async function getTemplates(isGroup?: boolean) {
  if (isGroup !== undefined) {
    return db.expenseTemplates
      .where("isGroupTemplate")
      .equals(isGroup ? 1 : 0)
      .toArray();
  }
  return db.expenseTemplates.toArray();
}

export async function deleteTemplate(id: number) {
  await db.expenseTemplates.delete(id);
}

// Weekly Budget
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

// Polls
export async function createPoll(
  poll: Omit<Poll, "id" | "createdAt">
) {
  return db.polls.add({
    ...poll,
    createdAt: new Date().toISOString(),
  });
}

export async function getPollsByGroup(groupId: number) {
  return db.polls.where("groupId").equals(groupId).reverse().sortBy("createdAt");
}

export async function votePoll(pollId: number, memberName: string, option: string) {
  const poll = await db.polls.get(pollId);
  if (!poll || !poll.isOpen) return;

  const votes = { ...poll.votes };
  votes[memberName] = option;
  await db.polls.update(pollId, { votes });
}

export async function closePoll(pollId: number) {
  await db.polls.update(pollId, { isOpen: false });
}

export async function deletePoll(id: number) {
  await db.polls.delete(id);
}

// Export
export async function generateGroupSummary(groupId: number): Promise<string> {
  const group = await db.groups.get(groupId);
  if (!group) return "Group not found";

  const expenses = await getExpensesByGroup(groupId);
  const members = await getMembersByGroup(groupId);
  const settlements = await getSettlementsByGroup(groupId);
  const debts = await getSimplifiedDebts(groupId);

  let summary = `📊 ${group.name} - Weekly Summary\n`;
  summary += `Generated: ${new Date().toLocaleDateString("en-PH")}\n\n`;

  summary += `👥 Members: ${members.map((m) => m.memberName).join(", ")}\n\n`;

  summary += `💰 Expenses This Week:\n`;
  let totalExpenses = 0;
  for (const expense of expenses) {
    const date = new Date(expense.date + "T00:00:00").toLocaleDateString("en-PH", {
      month: "short",
      day: "numeric",
    });
    summary += `  ${date} - ${expense.description || "Group expense"}: ₱${expense.amount.toFixed(2)} (paid by ${expense.paidBy})\n`;
    totalExpenses += expense.amount;
  }
  summary += `\nTotal: ₱${totalExpenses.toFixed(2)}\n\n`;

  if (debts.length > 0) {
    summary += `💸 Settlements Needed:\n`;
    for (const debt of debts) {
      summary += `  ${debt.from} → ${debt.to}: ₱${debt.amount.toFixed(2)}\n`;
    }
    summary += "\n";
  } else {
    summary += `✅ All settled up!\n\n`;
  }

  if (settlements.length > 0) {
    summary += `📝 Recent Settlements:\n`;
    for (const settlement of settlements.slice(0, 5)) {
      const date = new Date(settlement.date + "T00:00:00").toLocaleDateString("en-PH", {
        month: "short",
        day: "numeric",
      });
      summary += `  ${date} - ${settlement.fromMember} → ${settlement.toMember}: ₱${settlement.amount.toFixed(2)}`;
      if (settlement.referenceNumber) {
        summary += ` (Ref: ${settlement.referenceNumber})`;
      }
      summary += "\n";
    }
  }

  return summary;
}

// Balance calculation
export async function calculateBalances(groupId: number) {
  const expenses = await getExpensesByGroup(groupId);
  const splits = await db.expenseSplits.toArray();
  const settlements = await getSettlementsByGroup(groupId);

  const balances: Record<string, number> = {};

  // Calculate from expenses (who paid vs who owes)
  for (const expense of expenses) {
    if (!expense.paidBy) continue;
    const expenseSplits = splits.filter((s) => s.expenseId === expense.id);
    const totalSplit = expenseSplits.reduce((sum, s) => sum + s.shareAmount, 0);

    // Person who paid gets credit for total split amount
    balances[expense.paidBy] = (balances[expense.paidBy] || 0) + totalSplit;

    // Each person's share is deducted
    for (const split of expenseSplits) {
      balances[split.memberName] = (balances[split.memberName] || 0) - split.shareAmount;
    }
  }

  // Account for settlements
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
