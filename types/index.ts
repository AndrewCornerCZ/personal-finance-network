// ─── Core Entities ────────────────────────────────────────────────────────────

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  currency: 'USD' | 'CZK' | 'EUR';
}

export interface Account {
  id: string;
  name: string;
  type: 'checking' | 'savings' | 'investment' | 'crypto';
  balance: number;
  bank: string;
  createdAt: string;
  primaryAccount?: boolean;
}

export interface Card {
  id: string;
  name: string;
  type: 'credit' | 'debit';
  lastDigits: string;
  limit?: number;
  linkedAccountId: string;
}

export interface Category {
  id: string;
  name: string;
  type: 'expense' | 'income';
  color: string;
  budget?: number;
  parentId?: string;
  children?: Category[];
}

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  description: string;
  type: 'expense' | 'income' | 'transfer';
  status: 'pending' | 'completed' | 'failed';
  metadata?: {
    venue?: string;
    mccCode?: string;
    location?: string;
    time?: string;
  };
  accountId?: string;
  categoryId?: string;
  categoryName?: string;
  categoryColor?: string;
  merchantId?: string;
  merchantName?: string;
  confidence?: number;
}

export interface Merchant {
  id: string;
  name: string;
  category: string;
  location: { city?: string; country?: string };
  avgTransactionSize: number;
}

export interface Goal {
  id: string;
  name: string;
  type: 'savings' | 'investment' | 'debt_payoff';
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  riskProfile: 'low' | 'medium' | 'high';
  progressPercentage?: number;
}

export interface BudgetPlan {
  id: string;
  month: string;
  categories: Array<{ categoryId: string; categoryName: string; budgetAmount: number }>;
  notes?: string;
}

// ─── Analytics Types ──────────────────────────────────────────────────────────

export interface CashflowData {
  month: string;
  income: Array<{ source: string; amount: number; account: string }>;
  totalIncome: number;
  expenses: Array<{ category: string; amount: number; percentage: number; color?: string }>;
  totalExpenses: number;
  netCashflow: number;
  savingsRate: number;
  accountBalanceChange: { from: number; to: number };
}

export interface CashflowBreakdown {
  category: string;
  amount: number;
  percentage: number;
  color?: string;
  subcategories?: CashflowBreakdown[];
}

export interface SpendingByCategory {
  category: string;
  color: string;
  thisMonth: number;
  lastMonth: number;
  trend: 'up' | 'down' | 'stable';
  trendPercent: number;
}

export interface Anomaly {
  transactionId: string;
  date: string;
  amount: number;
  merchant: string;
  category: string;
  anomalyScore: number;
  reason: string;
  location?: string;
  timePattern?: string;
  recommendation: string;
}

export interface SpendingFlowNode {
  id: string;
  type: 'income' | 'account' | 'category' | 'merchant';
  label: string;
  amount?: number;
}

export interface SpendingFlowEdge {
  from: string;
  to: string;
  amount: number;
}

export interface SpendingFlow {
  month: string;
  nodes: SpendingFlowNode[];
  edges: SpendingFlowEdge[];
}

export interface AccountFlow {
  accountId: string;
  accountName: string;
  inflow: number;
  outflow: number;
  netFlow: number;
  details: Array<{
    label: string;
    type: 'inflow' | 'outflow';
    amount: number;
    category?: string;
  }>;
}

// ─── Recommendations ──────────────────────────────────────────────────────────

export interface SavingsRecommendation {
  title: string;
  currentSpending: number;
  suggestion: string;
  potentialSavings: number;
  priority: 'high' | 'medium' | 'low';
  services?: Array<{ name: string; amount: number }>;
  frequency?: string;
  averagePrice?: number;
}

export interface InvestmentRecommendation {
  asset: string;
  expectedReturn: number;
  risk: 'low' | 'medium' | 'high';
  reason: string;
  minimumAmount?: number;
  timeHorizon?: string;
}

export interface BudgetAdjustment {
  category: string;
  currentBudget: number;
  recommendedBudget: number;
  historicalAverage: number;
  reason: string;
}

// ─── Budget vs Actual ─────────────────────────────────────────────────────────

export interface BudgetVsActual {
  category: string;
  planned: number;
  actual: number;
  remaining: number;
  percentageUsed: number;
  color?: string;
}

// ─── Goal Forecast ────────────────────────────────────────────────────────────

export interface GoalForecast {
  goalId: string;
  goalName: string;
  currentAmount: number;
  targetAmount: number;
  deadline: string;
  currentMonthlySavings: number;
  estimatedCompletionDate: string;
  onTrack: boolean;
  requiredMonthlyAmount: number;
  shortfall?: number;
}

// ─── Year in Review ───────────────────────────────────────────────────────────

export interface YearInReview {
  year: number;
  totalIncome: number;
  totalExpenses: number;
  netSavings: number;
  savingsRate: number;
  topExpenseCategories: Array<{ category: string; amount: number; color: string }>;
  monthlyBreakdown: Array<{ month: string; income: number; expenses: number; net: number }>;
  goalsCompleted: number;
  goalsInProgress: number;
  biggestExpense: { description: string; amount: number; date: string };
  streaks: { longestSavingStreak: number; currentSavingStreak: number };
}

// ─── Spending Patterns ────────────────────────────────────────────────────────

export interface SpendingPattern {
  type: 'recurring' | 'seasonal' | 'impulse';
  label: string;
  amount: number;
  frequency?: string;
  months?: string[];
  transactions?: Transaction[];
}

export interface HeatmapData {
  day: number; // 0-6 (Mon-Sun)
  hour: number; // 0-23
  value: number;
  count: number;
}

// ─── API Responses ────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  error?: string;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
  };
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface TransactionFilters extends PaginationParams {
  startDate?: string;
  endDate?: string;
  category?: string;
  account?: string;
  type?: string;
  minAmount?: number;
  maxAmount?: number;
  search?: string;
}
