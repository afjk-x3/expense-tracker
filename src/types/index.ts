export interface Group {
  id?: number;
  name: string;
  createdAt: string;
}

export interface GroupMember {
  id?: number;
  groupId: number;
  memberName: string;
  createdAt: string;
}

export interface Expense {
  id?: number;
  groupId: number | null; // null for personal expenses
  paidBy: string;
  amount: number;
  description: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseSplit {
  id?: number;
  expenseId: number;
  memberName: string;
  shareAmount: number;
  isPaid: boolean;
}

export interface Settlement {
  id?: number;
  groupId: number;
  fromMember: string;
  toMember: string;
  amount: number;
  date: string;
  referenceNumber?: string;
  createdAt: string;
}

export interface RecurringExpense {
  id?: number;
  groupId: number | null;
  amount: number;
  description: string;
  frequency: "weekly" | "monthly";
  dayOfWeek?: number; // 0-6 for weekly
  dayOfMonth?: number; // 1-31 for monthly
  lastLogged?: string; // YYYY-MM-DD
  isActive: boolean;
  createdAt: string;
}

export interface ExpenseTemplate {
  id?: number;
  name: string;
  amount: number;
  category: string;
  description: string;
  isGroupTemplate: boolean;
  createdAt: string;
}

export interface WeeklyBudget {
  id?: number;
  groupId: number;
  memberName: string;
  weeklyLimit: number;
  createdAt: string;
}

export interface Poll {
  id?: number;
  groupId: number;
  question: string;
  options: string[];
  votes: Record<string, string>; // memberName -> option
  isOpen: boolean;
  createdBy: string;
  createdAt: string;
}

export interface PersonalExpense {
  id?: number;
  amount: number;
  category: PersonalCategory;
  description: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

export type PersonalCategory =
  | "baon"
  | "fare"
  | "load"
  | "food"
  | "transport"
  | "entertainment"
  | "healthcare"
  | "shopping"
  | "education"
  | "personal"
  | "other";

export const PERSONAL_CATEGORIES: { value: PersonalCategory; label: string; icon: string }[] = [
  { value: "baon", label: "Baon", icon: "🍱" },
  { value: "fare", label: "Fare", icon: "🚌" },
  { value: "load", label: "Load", icon: "📱" },
  { value: "food", label: "Food", icon: "🍔" },
  { value: "transport", label: "Transport", icon: "🚗" },
  { value: "entertainment", label: "Entertainment", icon: "🎬" },
  { value: "healthcare", label: "Healthcare", icon: "🏥" },
  { value: "shopping", label: "Shopping", icon: "🛍️" },
  { value: "education", label: "Education", icon: "📚" },
  { value: "personal", label: "Personal", icon: "👤" },
  { value: "other", label: "Other", icon: "📦" },
];

export type TimePeriod = "today" | "week" | "month" | "year" | "all";

export type NavTab = "personal" | "groups" | "history";
