"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import type { Group, GroupMember } from "@/types";
import {
  createGroup,
  getAllGroups,
  deleteGroup,
  addMember,
  getMembersByGroup,
  deleteMember,
} from "@/lib/db/groups";
import { useToast } from "@/components/shared/Toast";

const emptySubscribe = () => () => {};

interface GroupListProps {
  onSelectGroup: (group: Group) => void;
  refreshKey?: number;
}

export default function GroupList({ onSelectGroup, refreshKey }: GroupListProps) {
  const { toast } = useToast();
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [groups, setGroups] = useState<(Group & { memberCount: number })[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [showMembers, setShowMembers] = useState(false);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [newMemberName, setNewMemberName] = useState("");

  const loadGroups = async () => {
    const allGroups = await getAllGroups();
    const groupsWithCounts = await Promise.all(
      allGroups.map(async (group) => {
        const members = await getMembersByGroup(group.id!);
        return { ...group, memberCount: members.length };
      })
    );
    setGroups(groupsWithCounts);
  };

  useEffect(() => {
    if (isClient) loadGroups();
  }, [isClient, refreshKey]);

  useEffect(() => {
    if (selectedGroupId && showMembers) {
      getMembersByGroup(selectedGroupId).then(setMembers);
    }
  }, [selectedGroupId, showMembers]);

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) return;
    try {
      const id = await createGroup(newGroupName.trim());
      setNewGroupName("");
      setShowCreate(false);
      await loadGroups();
      onSelectGroup({ id, name: newGroupName.trim(), createdAt: new Date().toISOString() });
      toast("Group created", "success");
    } catch {
      toast("Failed to create group", "error");
    }
  };

  const handleDeleteGroup = async (id: number) => {
    if (confirm("Delete this group and all its data?")) {
      try {
        await deleteGroup(id);
        if (selectedGroupId === id) setSelectedGroupId(null);
        await loadGroups();
        toast("Group deleted", "success");
      } catch {
        toast("Failed to delete group", "error");
      }
    }
  };

  const handleAddMember = async () => {
    if (!newMemberName.trim() || !selectedGroupId) return;
    try {
      await addMember(selectedGroupId, newMemberName.trim());
      setNewMemberName("");
      setMembers(await getMembersByGroup(selectedGroupId));
      await loadGroups();
      toast("Member added", "success");
    } catch {
      toast("Failed to add member", "error");
    }
  };

  const handleDeleteMember = async (id: number) => {
    try {
      await deleteMember(id);
      if (selectedGroupId) {
        setMembers(await getMembersByGroup(selectedGroupId));
      }
      await loadGroups();
      toast("Member removed", "success");
    } catch {
      toast("Failed to remove member", "error");
    }
  };

  if (!isClient) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Groups</h2>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors"
        >
          {showCreate ? "Cancel" : "+ New Group"}
        </button>
      </div>

      {showCreate && (
        <div className="bg-white rounded-xl p-4 shadow-sm">
          <input
            type="text"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            placeholder="Group name (e.g., Rent, Food)"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
          />
          <button
            onClick={handleCreateGroup}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Create Group
          </button>
        </div>
      )}

      {groups.length === 0 && !showCreate && (
        <div className="text-center py-8 text-gray-500">
          <p>No groups yet</p>
          <p className="text-sm mt-1">Create a group to start splitting expenses</p>
        </div>
      )}

      {groups.map((group) => (
        <div
          key={group.id}
          className="bg-white rounded-xl shadow-sm overflow-hidden"
        >
          <div
            className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
            onClick={() => {
              setSelectedGroupId(group.id === selectedGroupId ? null : group.id!);
              setShowMembers(false);
              onSelectGroup(group);
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-gray-900">{group.name}</h3>
                <p className="text-sm text-gray-500">
                  {group.memberCount} member{group.memberCount !== 1 ? "s" : ""}
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteGroup(group.id!);
                }}
                className="p-2 text-gray-400 hover:text-red-600 transition-colors"
              >
                🗑️
              </button>
            </div>
          </div>

          {selectedGroupId === group.id && (
            <div className="border-t border-gray-200 p-4">
              <div className="flex gap-2 mb-3">
                <button
                  onClick={() => setShowMembers(true)}
                  className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Add member
                </button>
                <button
                  onClick={() => setShowMembers(true)}
                  className="text-sm bg-gray-200 text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Remove member
                </button>
              </div>

              {showMembers && (
                <>
                  <h4 className="text-sm font-medium text-gray-700 mb-2">
                    Members
                  </h4>
                  <div className="space-y-2 mb-3">
                    {members.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-3 py-2"
                      >
                        <span className="text-sm text-gray-900">
                          {member.memberName}
                        </span>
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
                </>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
