"use client";

import { useState, useEffect } from "react";
import type { Group, GroupMember } from "@/types";
import { getMembersByGroup, addMember, deleteMember } from "@/lib/db/groups";
import { useToast } from "@/components/shared/Toast";

interface GroupMembersProps {
  group: Group;
  onUpdate?: () => void;
}

export default function GroupMembers({ group, onUpdate }: GroupMembersProps) {
  const { toast } = useToast();
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [showMembers, setShowMembers] = useState(false);
  const [newMemberName, setNewMemberName] = useState("");

  const loadMembers = async () => {
    if (group.id) {
      const m = await getMembersByGroup(group.id);
      setMembers(m);
    }
  };

  useEffect(() => {
    loadMembers();
  }, [group.id]);

  const handleAddMember = async () => {
    if (!newMemberName.trim() || !group.id) return;
    try {
      await addMember(group.id, newMemberName.trim());
      setNewMemberName("");
      await loadMembers();
      onUpdate?.();
      toast("Member added", "success");
    } catch {
      toast("Failed to add member", "error");
    }
  };

  const handleDeleteMember = async (id: number) => {
    try {
      await deleteMember(id);
      await loadMembers();
      onUpdate?.();
      toast("Member removed", "success");
    } catch {
      toast("Failed to remove member", "error");
    }
  };

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">{group.name}</h2>
          <p className="text-sm text-gray-500">
            {members.length} member{members.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowMembers(!showMembers)}
            className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Add member
          </button>
          <button
            onClick={() => setShowMembers(!showMembers)}
            className="text-sm bg-gray-200 text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-300 transition-colors"
          >
            Remove member
          </button>
        </div>
      </div>

      {showMembers && (
        <div className="border-t border-gray-100 pt-4 mt-2">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Members</h4>
          <div className="space-y-2 mb-3">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-3 py-2"
              >
                <span className="text-sm text-gray-900">{member.memberName}</span>
                <button
                  onClick={() => handleDeleteMember(member.id!)}
                  className="text-gray-400 hover:text-red-600 text-sm"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              placeholder="Add member by name"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              onKeyDown={(e) => e.key === "Enter" && handleAddMember()}
            />
            <button
              onClick={handleAddMember}
              className="bg-green-600 text-white px-3 py-2 rounded-lg hover:bg-green-700 transition-colors text-sm"
            >
              Add
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
