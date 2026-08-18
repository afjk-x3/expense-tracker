"use client";

import { useState, useSyncExternalStore } from "react";
import type { Group } from "@/types";
import { generateGroupSummary } from "@/lib/db/export";
import { useToast } from "@/components/shared/Toast";

const emptySubscribe = () => () => {};

interface ExportSummaryProps {
  group: Group;
}

export default function ExportSummary({ group }: ExportSummaryProps) {
  const { toast } = useToast();
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [summary, setSummary] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  const handleGenerate = async () => {
    const text = await generateGroupSummary(group.id!);
    setSummary(text);
    setShowPreview(true);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(summary);
    toast("Copied to clipboard", "success");
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${group.name} Summary`,
          text: summary,
        });
      } catch {
        // User cancelled share
      }
    } else {
      handleCopy();
    }
  };

  if (!isClient) return null;

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Export Summary
        </h3>
        <button
          onClick={handleGenerate}
          className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Generate
        </button>
      </div>

      {showPreview && summary && (
        <div className="space-y-3">
          <pre className="bg-gray-50 p-3 rounded-lg text-sm text-gray-900 whitespace-pre-wrap overflow-auto max-h-64">
            {summary}
          </pre>
          <div className="flex gap-2">
            <button
              onClick={handleCopy}
              className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition-colors text-sm"
            >
              Copy Text
            </button>
            <button
              onClick={handleShare}
              className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm"
            >
              Share
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
