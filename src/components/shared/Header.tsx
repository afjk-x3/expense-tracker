"use client";

import type { NavTab } from "@/types";

interface HeaderProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
}

export default function Header({ activeTab, onTabChange }: HeaderProps) {
  return (
    <header className="bg-white shadow-sm sticky top-0 z-10">
      <div className="max-w-lg mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          <h1 className="text-lg font-bold text-gray-900">
            💰 SplitWise OJT
          </h1>
        </div>
        <div className="flex gap-1 -mb-px">
          {(["personal", "groups", "history"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => onTabChange(tab)}
              className={`flex-1 py-2 px-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab === "personal"
                ? "Personal"
                : tab === "groups"
                ? "Groups"
                : "History"}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
