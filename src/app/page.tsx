"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import type { NavTab } from "@/types";
import { processRecurringExpenses } from "@/lib/db/recurring";
import Header from "@/components/shared/Header";
import PersonalTab from "@/components/personal/PersonalTab";
import GroupsTab from "@/components/groups/GroupsTab";
import HistoryView from "@/components/history/HistoryView";

const emptySubscribe = () => () => { };

export default function Home() {
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [activeTab, setActiveTab] = useState<NavTab>("personal");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (isClient) {
      processRecurringExpenses().catch(() => { });
    }
  }, [isClient]);

  if (!isClient) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="max-w-lg mx-auto px-4 py-6">
        {activeTab === "personal" && (
          <PersonalTab refreshKey={refreshKey} onRefresh={() => setRefreshKey((k) => k + 1)} />
        )}
        {activeTab === "groups" && (
          <GroupsTab refreshKey={refreshKey} onRefresh={() => setRefreshKey((k) => k + 1)} />
        )}
        {activeTab === "history" && <HistoryView />}
      </main>
    </div>
  );
}
