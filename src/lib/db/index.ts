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
  PersonalBudget,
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
  personalBudget!: Table<PersonalBudget>;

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
    });

    this.version(2).stores({
      personalBudget: "++id",
    });
  }
}

export const db = new ExpenseTrackerDB();
