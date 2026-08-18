import { db } from "./index";
import type { Poll } from "@/types";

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
