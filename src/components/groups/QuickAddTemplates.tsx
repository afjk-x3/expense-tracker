"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import type { ExpenseTemplate, PersonalCategory } from "@/types";
import { PERSONAL_CATEGORIES } from "@/types";
import { addTemplate, getTemplates, deleteTemplate, updateTemplate } from "@/lib/db/templates";
import { useToast } from "@/components/shared/Toast";

const emptySubscribe = () => () => {};

interface QuickAddTemplatesProps {
  isGroup?: boolean;
  onUseTemplate: (template: {
    amount: number;
    description: string;
    category: string;
  }) => void;
  refreshKey?: number;
}

export default function QuickAddTemplates({
  isGroup = false,
  onUseTemplate,
  refreshKey,
}: QuickAddTemplatesProps) {
  const { toast } = useToast();
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [templates, setTemplates] = useState<ExpenseTemplate[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<PersonalCategory>("fare");

  const loadTemplates = useCallback(async () => {
    const all = await getTemplates(isGroup);
    console.log("Loaded templates (isGroup:", isGroup, "):", all);
    setTemplates(all);
  }, [isGroup]);

  useEffect(() => {
    if (isClient) loadTemplates();
  }, [isClient, loadTemplates, refreshKey]);

  const handleSave = async () => {
    if (!name || !amount) return;

    try {
      const templateData = {
        name,
        amount: parseFloat(amount),
        category: isGroup ? "group" : category,
        description: description || name,
        isGroupTemplate: isGroup,
      };

      if (editingId) {
        await updateTemplate(editingId, templateData);
        toast("Template updated", "success");
      } else {
        await addTemplate(templateData);
        toast("Template saved", "success");
      }

      setName("");
      setAmount("");
      setDescription("");
      setEditingId(null);
      setShowForm(false);
      await loadTemplates();
    } catch (err) {
      console.error("Failed to save template:", err);
      toast("Failed to save template", "error");
    }
  };

  const handleEdit = (template: ExpenseTemplate) => {
    setEditingId(template.id!);
    setName(template.name);
    setAmount(template.amount.toString());
    setDescription(template.description);
    if (!isGroup) {
      setCategory(template.category as PersonalCategory);
    }
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    await deleteTemplate(id);
    await loadTemplates();
  };

  const defaultTemplates = isGroup
    ? [
        { name: "Jeepney Fare", amount: 15, description: "Jeepney fare", category: "fare" },
        { name: "Tricycle", amount: 25, description: "Tricycle fare", category: "transport" },
        { name: "Lunch", amount: 80, description: "Shared lunch", category: "food" },
      ]
    : [
        { name: "Jeepney Fare", amount: 15, description: "Jeepney fare", category: "fare" as PersonalCategory },
        { name: "Load", amount: 50, description: "Mobile load", category: "load" as PersonalCategory },
        { name: "Baon", amount: 100, description: "Daily baon", category: "baon" as PersonalCategory },
      ];

  if (!isClient) return null;

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-gray-700">
          Quick Add
        </h3>
        <button
          onClick={() => {
            setShowForm(!showForm);
            setEditingId(null);
            setName("");
            setAmount("");
            setDescription("");
          }}
          className="text-xs text-blue-600 hover:text-blue-700"
        >
          {showForm ? "Cancel" : "+ Custom"}
        </button>
      </div>

      {showForm && (
        <div className="space-y-2 mb-3 p-3 bg-gray-50 rounded-lg">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Template name"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount (₱)"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
          {!isGroup && (
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as PersonalCategory)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              {PERSONAL_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.icon} {cat.label}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={handleSave}
            className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 text-sm"
          >
            {editingId ? "Update Template" : "Save Template"}
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[...defaultTemplates, ...templates].map((template, i) => (
          <div key={i} className="flex items-center gap-1">
            <button
              onClick={() =>
                onUseTemplate({
                  amount: template.amount,
                  description: template.description,
                  category: template.category,
                })
              }
              className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-xs font-medium hover:bg-blue-100 transition-colors"
            >
              {template.name} · ₱{template.amount}
            </button>
            {"id" in template && (
              <>
                <button
                  onClick={() => handleEdit(template as ExpenseTemplate)}
                  className="text-gray-400 hover:text-blue-600 text-xs"
                >
                  ✎
                </button>
                <button
                  onClick={() => handleDelete((template as ExpenseTemplate).id!)}
                  className="text-gray-400 hover:text-red-600 text-xs"
                >
                  ✕
                </button>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
