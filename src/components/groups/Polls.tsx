"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import type { Group, GroupMember, Poll } from "@/types";
import { getMembersByGroup } from "@/lib/db/groups";
import {
  createPoll,
  getPollsByGroup,
  votePoll,
  closePoll,
  deletePoll,
} from "@/lib/db/polls";
import { useToast } from "@/components/shared/Toast";

const emptySubscribe = () => () => {};

interface PollsProps {
  group: Group;
  refreshKey?: number;
  onUpdate?: () => void;
}

export default function Polls({ group, refreshKey, onUpdate }: PollsProps) {
  const { toast } = useToast();
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [polls, setPolls] = useState<Poll[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [selectedMember, setSelectedMember] = useState("");

  const loadData = useCallback(async () => {
    if (!group.id) return;
    const membersList = await getMembersByGroup(group.id);
    setMembers(membersList);
    const pollsList = await getPollsByGroup(group.id);
    setPolls(pollsList);
  }, [group.id]);

  useEffect(() => {
    if (isClient && group.id) {
      loadData();
    }
  }, [isClient, group.id, loadData, refreshKey]);

  const handleCreate = async () => {
    if (!group.id || !question || options.filter((o) => o.trim()).length < 2) return;

    try {
      await createPoll({
        groupId: group.id,
        question,
        options: options.filter((o) => o.trim()),
        votes: {},
        isOpen: true,
        createdBy: selectedMember || "Anonymous",
      });

      setQuestion("");
      setOptions(["", ""]);
      setShowForm(false);
      await loadData();
      onUpdate?.();
      toast("Poll created", "success");
    } catch {
      toast("Failed to create poll", "error");
    }
  };

  const handleVote = async (pollId: number, option: string) => {
    if (!selectedMember) {
      alert("Please select your name first");
      return;
    }
    try {
      await votePoll(pollId, selectedMember, option);
      await loadData();
      toast("Vote recorded", "success");
    } catch {
      toast("Failed to record vote", "error");
    }
  };

  const handleClose = async (pollId: number) => {
    try {
      await closePoll(pollId);
      await loadData();
      onUpdate?.();
      toast("Poll closed", "success");
    } catch {
      toast("Failed to close poll", "error");
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("Delete this poll?")) {
      await deletePoll(id);
      await loadData();
      onUpdate?.();
    }
  };

  const getResults = (poll: Poll) => {
    const counts: Record<string, number> = {};
    for (const option of poll.options) {
      counts[option] = 0;
    }
    for (const vote of Object.values(poll.votes)) {
      if (counts[vote] !== undefined) {
        counts[vote]++;
      }
    }
    return counts;
  };

  if (!isClient) return null;

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Polls
        </h3>
        <div className="flex items-center gap-2">
          <select
            value={selectedMember}
            onChange={(e) => setSelectedMember(e.target.value)}
            className="text-xs px-2 py-1 border border-gray-200 rounded-lg"
          >
            <option value="">Select yourself</option>
            {members.map((m) => (
              <option key={m.id} value={m.memberName}>
                {m.memberName}
              </option>
            ))}
          </select>
          <button
            onClick={() => setShowForm(!showForm)}
            className="text-sm text-blue-600 hover:text-blue-700"
          >
            {showForm ? "Cancel" : "+ New Poll"}
          </button>
        </div>
      </div>

      {showForm && (
        <div className="space-y-3 mb-4 p-3 bg-gray-50 rounded-lg">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="What do you want to poll?"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
          {options.map((opt, i) => (
            <div key={i} className="flex gap-2">
              <input
                type="text"
                value={opt}
                onChange={(e) => {
                  const newOptions = [...options];
                  newOptions[i] = e.target.value;
                  setOptions(newOptions);
                }}
                placeholder={`Option ${i + 1}`}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              {i > 1 && (
                <button
                  onClick={() => setOptions(options.filter((_, j) => j !== i))}
                  className="text-gray-400 hover:text-red-600"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          {options.length < 6 && (
            <button
              onClick={() => setOptions([...options, ""])}
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              + Add option
            </button>
          )}
          <button
            onClick={handleCreate}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 text-sm"
          >
            Create Poll
          </button>
        </div>
      )}

      {polls.length === 0 ? (
        <p className="text-sm text-gray-500 text-center py-4">
          No polls yet
        </p>
      ) : (
        <div className="space-y-3">
          {polls.map((poll) => {
            const results = getResults(poll);
            const totalVotes = Object.keys(poll.votes).length;

            return (
              <div
                key={poll.id}
                className="p-3 bg-white border border-gray-200 rounded-lg"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-medium text-gray-900 text-sm">
                      {poll.question}
                    </p>
                    <p className="text-xs text-gray-500">
                      by {poll.createdBy} · {totalVotes} vote{totalVotes !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    {poll.isOpen && (
                      <button
                        onClick={() => handleClose(poll.id!)}
                        className="text-xs text-gray-500 hover:text-gray-700"
                      >
                        Close
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(poll.id!)}
                      className="text-xs text-gray-400 hover:text-red-600"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  {poll.options.map((option) => {
                    const votes = results[option] || 0;
                    const percentage = totalVotes > 0 ? (votes / totalVotes) * 100 : 0;
                    const isSelected = poll.votes[selectedMember] === option;

                    return (
                      <button
                        key={option}
                        onClick={() => poll.isOpen && handleVote(poll.id!, option)}
                        disabled={!poll.isOpen}
                        className={`w-full text-left p-2 rounded text-sm transition-colors ${
                          isSelected
                            ? "bg-blue-100 border border-blue-300"
                            : poll.isOpen
                            ? "bg-white hover:bg-gray-100 border border-transparent"
                            : "bg-white border border-transparent"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-gray-900">
                            {option}
                          </span>
                          <span className="text-gray-500 text-xs">
                            {votes} ({percentage.toFixed(0)}%)
                          </span>
                        </div>
                        {totalVotes > 0 && (
                          <div className="mt-1 w-full bg-gray-200 rounded-full h-1">
                            <div
                              className="bg-blue-500 h-1 rounded-full"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {!poll.isOpen && (
                  <p className="text-xs text-gray-500 mt-2 text-center">
                    Poll closed
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
