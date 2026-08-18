import { db } from "./index";
import { getExpensesByGroup, getMembersByGroup } from "./groups";
import { getSettlementsByGroup, getSimplifiedDebts } from "./settlements";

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
