"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import type { ExpenseTemplate, PersonalCategory } from "@/types";
import { PERSONAL_CATEGORIES } from "@/types";
import { addTemplate, getTemplates, deleteTemplate, updateTemplate } from "@/lib/db/templates";
import { useToast } from "@/components/shared/Toast";

const emptySubscribe = () => () => { };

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
  const [showAll, setShowAll] = useState(false);

  const loadTemplates = useCallback(async () => {
    const seedKey = `templatesSeeded_${isGroup ? 'group' : 'personal'}`;
    if (typeof window !== "undefined" && !localStorage.getItem(seedKey)) {
      const defaultsToSeed = isGroup
        ? [
          { name: "Jeepney Fare", amount: 25, description: "Jeepney fare", category: "group", isGroupTemplate: 1 },
          { name: "Tricycle", amount: 25, description: "Tricycle fare", category: "group", isGroupTemplate: 1 },
          { name: "Lunch", amount: 80, description: "Shared lunch", category: "group", isGroupTemplate: 1 },
        ]
        : [
          { name: "Jeepney Fare", amount: 25, description: "Jeepney fare", category: "fare", isGroupTemplate: 0 },
          { name: "Load", amount: 50, description: "Mobile load", category: "load", isGroupTemplate: 0 },
        ];

      for (const t of defaultsToSeed) {
        await addTemplate(t);
      }
      localStorage.setItem(seedKey, "true");
    }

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
        isGroupTemplate: isGroup ? 1 : 0,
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

      {templates.length === 0 ? (
        <p className="text-sm text-gray-500 py-2 text-center w-full">
          No templates yet. Click "+ Custom" to create one!
        </p>
      ) : (
        <div className="flex flex-wrap gap-2 items-center">
          {(showAll ? templates : templates.slice(0, 5)).map((template, i) => (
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
            </div>
          ))}
          {templates.length > 5 && (
            <button
              onClick={() => setShowAll(!showAll)}
              className="px-3 py-1.5 text-blue-600 text-xs font-medium hover:bg-gray-100 rounded-full transition-colors"
            >
              {showAll ? "Show less" : `+ ${templates.length - 5} more`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
