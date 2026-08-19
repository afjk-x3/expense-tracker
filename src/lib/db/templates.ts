import { db } from "./index";
import type { ExpenseTemplate } from "@/types";

export async function addTemplate(
  template: Omit<ExpenseTemplate, "id" | "createdAt">
) {
  console.log("addTemplate called with:", template);
  const id = await db.expenseTemplates.add({
    ...template,
    createdAt: new Date().toISOString(),
  });
  console.log("addTemplate returned id:", id);
  return id;
}

export async function getTemplates(isGroup?: boolean) {
  console.log("getTemplates called with isGroup:", isGroup);
  if (isGroup !== undefined) {
    const result = await db.expenseTemplates
      .where("isGroupTemplate")
      .equals(isGroup ? 1 : 0)
      .toArray();
    console.log("Query result:", result);
    return result;
  }
  const all = await db.expenseTemplates.toArray();
  console.log("All templates:", all);
  return all;
}

export async function deleteTemplate(id: number) {
  await db.expenseTemplates.delete(id);
}

export async function updateTemplate(
  id: number,
  updates: Partial<Omit<ExpenseTemplate, "id" | "createdAt">>
) {
  await db.expenseTemplates.update(id, updates);
}
