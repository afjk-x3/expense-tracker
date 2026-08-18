import { db } from "./index";
import type { ExpenseTemplate } from "@/types";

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
