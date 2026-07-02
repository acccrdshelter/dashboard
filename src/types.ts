export interface SubTask {
  id: string;
  name: string;
  completed: boolean;
  amount?: number;
  date?: string;
  notes?: string;
  team?: string;
  status?: string; // e.g. 'done', 'done_belum_fu', 'belum_cs'
}

export interface DashboardTask {
  id: string;
  name: string;
  completion: number; // percentage 0-100
  subTasks: SubTask[];
  category: 'Accounting' | 'Tax' | 'Compliance';
  description: string;
  monthlyCompletion?: { month: string; percentage: number; done: number; total: number }[];
  categoriesBreakdown?: { category: string; done: number; total: number; percentage: number }[];
}

export interface TaxDeadline {
  id: string;
  name: string; // e.g. "PPh Pasal 21", "PPN (Faktur Pajak)"
  dueDate: string; // e.g. "2026-07-20" or "2026-06-30"
  type: string; // "Bulanan" | "Tahunan"
  description: string;
  completed: boolean;
}

export interface FinancialReport {
  id: string;
  period: string; // e.g. "Mei 2026"
  revenue: number;
  cogs: number;
  operatingExpenses: number;
  taxExpense: number;
  isIntegrated: boolean;
}

export interface ProjectUpdate {
  id: string;
  text: string;
  timestamp: string;
}

export interface MeetingAgenda {
  id: string;
  title: string;
  datetime: string; // e.g. "2026-06-25T10:00:00"
  location: string;
  description: string;
}

