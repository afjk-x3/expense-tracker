import { db } from "./index";
import type { PersonalExpense } from "@/types";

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

export async function getPersonalBudget() {
  const budget = await db.personalBudget.toArray();
  return budget.length > 0 ? budget[0] : null;
}

export async function setPersonalBudget(amount: number) {
  const budget = await getPersonalBudget();
  if (budget && budget.id) {
    await db.personalBudget.update(budget.id, {
      amount,
      updatedAt: new Date().toISOString(),
    });
  } else {
    await db.personalBudget.add({
      amount,
      updatedAt: new Date().toISOString(),
    });
  }
}
