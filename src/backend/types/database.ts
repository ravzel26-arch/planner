export type UserRole = 'customer' | 'admin';

export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export type PurchaseStatus = 'locked' | 'active' | 'revoked';

export type PlannerTheme = 'universal' | 'bold' | 'bloom';

export type ResetRequestStatus = 'pending' | 'approved' | 'completed' | 'rejected';

export const USER_ROLES = ['customer', 'admin'] as const satisfies readonly UserRole[];
export const PAYMENT_STATUSES = ['pending', 'approved', 'rejected'] as const satisfies readonly PaymentStatus[];
export const PURCHASE_STATUSES = ['locked', 'active', 'revoked'] as const satisfies readonly PurchaseStatus[];
export const PLANNER_THEMES = ['universal', 'bold', 'bloom'] as const satisfies readonly PlannerTheme[];
export const RESET_REQUEST_STATUSES = [
  'pending',
  'approved',
  'completed',
  'rejected',
] as const satisfies readonly ResetRequestStatus[];

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Profile = {
  id: string;
  full_name: string;
  phone: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
};

export type Purchase = {
  id: string;
  user_id: string;
  product_code: string;
  amount_inr: number;
  status: PurchaseStatus;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Payment = {
  id: string;
  purchase_id: string;
  user_id: string;
  order_code: string;
  amount_inr: number;
  payer_upi_id: string;
  status: PaymentStatus;
  admin_note: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
};

export type WeekStartDay = 'sunday' | 'monday';

export type TaskPriority = 'low' | 'medium' | 'high';

export type GoalTimeframe = 'short_term' | 'long_term';

export type GoalStatus = 'active' | 'completed' | 'archived';

export type PasswordResetRequest = {
  id: string;
  phone: string;
  user_id: string | null;
  status: ResetRequestStatus;
  admin_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type PlannerSettings = {
  user_id: string;
  theme: PlannerTheme;
  week_starts_on: WeekStartDay;
  default_view: string;
  created_at: string;
  updated_at: string;
};

export type Task = {
  id: string;
  user_id: string;
  title: string;
  notes: string | null;
  due_date: string | null;
  priority: TaskPriority;
  is_completed: boolean;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
};

export type CalendarEvent = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  category: string;
  created_at: string;
  updated_at: string;
};

export type Goal = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  timeframe: GoalTimeframe;
  target_date: string | null;
  progress_percent: number;
  status: GoalStatus;
  created_at: string;
  updated_at: string;
};

export type Habit = {
  id: string;
  user_id: string;
  title: string;
  frequency: string;
  target_per_week: number;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
};

export type HabitLog = {
  id: string;
  habit_id: string;
  user_id: string;
  log_date: string;
  completed: boolean;
  created_at: string;
};

export type SkincareRoutineType = 'am' | 'pm';

export type PersonalCareCategory = 'haircare' | 'bodycare' | 'grooming' | 'other';

export type FinanceTransactionType = 'income' | 'expense';

export type ProjectArea = 'work' | 'business' | 'study';

export type ProjectStatus = 'planned' | 'in_progress' | 'completed' | 'archived';

export type PersonalNoteCategory = 'note' | 'travel' | 'shopping' | 'hobby' | 'memory';

export type SkincareRoutine = {
  id: string;
  user_id: string;
  routine_type: SkincareRoutineType;
  step_order: number;
  product_name: string;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type PersonalCare = {
  id: string;
  user_id: string;
  category: PersonalCareCategory;
  title: string;
  frequency: string | null;
  notes: string | null;
  last_done_date: string | null;
  next_due_date: string | null;
  created_at: string;
  updated_at: string;
};

export type WellnessLog = {
  id: string;
  user_id: string;
  log_date: string;
  water_glasses: number;
  sleep_hours: number | null;
  workout_summary: string | null;
  meal_notes: string | null;
  mood: string | null;
  wellness_notes: string | null;
  created_at: string;
  updated_at: string;
};

export type FinanceTransaction = {
  id: string;
  user_id: string;
  type: FinanceTransactionType;
  category: string;
  amount: number;
  transaction_date: string;
  note: string | null;
  created_at: string;
  updated_at: string;
};

export type Budget = {
  id: string;
  user_id: string;
  month_key: string;
  category: string;
  limit_amount: number;
  savings_target: number | null;
  created_at: string;
  updated_at: string;
};

export type Project = {
  id: string;
  user_id: string;
  area: ProjectArea;
  title: string;
  description: string | null;
  client_or_subject: string | null;
  due_date: string | null;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
};

export type JournalEntry = {
  id: string;
  user_id: string;
  entry_date: string;
  title: string | null;
  content: string;
  mood: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
};

export type PersonalNote = {
  id: string;
  user_id: string;
  category: PersonalNoteCategory;
  title: string;
  content: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
};

/**
 * Supabase Database type schema matching `backend/supabase/migrations/001_core_tables_and_rls.sql`.
 */
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: {
          id: string;
          full_name: string;
          phone: string;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          phone?: string;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      purchases: {
        Row: Purchase;
        Insert: {
          id?: string;
          user_id: string;
          product_code?: string;
          amount_inr?: number;
          status?: PurchaseStatus;
          approved_by?: string | null;
          approved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          product_code?: string;
          amount_inr?: number;
          status?: PurchaseStatus;
          approved_by?: string | null;
          approved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'purchases_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'purchases_approved_by_fkey';
            columns: ['approved_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      payments: {
        Row: Payment;
        Insert: {
          id?: string;
          purchase_id: string;
          user_id: string;
          order_code: string;
          amount_inr?: number;
          payer_upi_id: string;
          status?: PaymentStatus;
          admin_note?: string | null;
          verified_by?: string | null;
          verified_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          purchase_id?: string;
          user_id?: string;
          order_code?: string;
          amount_inr?: number;
          payer_upi_id?: string;
          status?: PaymentStatus;
          admin_note?: string | null;
          verified_by?: string | null;
          verified_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'payments_purchase_id_fkey';
            columns: ['purchase_id'];
            isOneToOne: false;
            referencedRelation: 'purchases';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_verified_by_fkey';
            columns: ['verified_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      password_reset_requests: {
        Row: PasswordResetRequest;
        Insert: {
          id?: string;
          phone: string;
          user_id?: string | null;
          status?: ResetRequestStatus;
          admin_note?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          phone?: string;
          user_id?: string | null;
          status?: ResetRequestStatus;
          admin_note?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'password_reset_requests_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'password_reset_requests_reviewed_by_fkey';
            columns: ['reviewed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      planner_settings: {
        Row: PlannerSettings;
        Insert: {
          user_id: string;
          theme?: PlannerTheme;
          week_starts_on?: WeekStartDay;
          default_view?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          theme?: PlannerTheme;
          week_starts_on?: WeekStartDay;
          default_view?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'planner_settings_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      tasks: {
        Row: Task;
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          notes?: string | null;
          due_date?: string | null;
          priority?: TaskPriority;
          is_completed?: boolean;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          notes?: string | null;
          due_date?: string | null;
          priority?: TaskPriority;
          is_completed?: boolean;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'tasks_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      calendar_events: {
        Row: CalendarEvent;
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          event_date: string;
          start_time?: string | null;
          end_time?: string | null;
          category?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string | null;
          event_date?: string;
          start_time?: string | null;
          end_time?: string | null;
          category?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'calendar_events_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      goals: {
        Row: Goal;
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          timeframe?: GoalTimeframe;
          target_date?: string | null;
          progress_percent?: number;
          status?: GoalStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string | null;
          timeframe?: GoalTimeframe;
          target_date?: string | null;
          progress_percent?: number;
          status?: GoalStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'goals_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      habits: {
        Row: Habit;
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          frequency?: string;
          target_per_week?: number;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          frequency?: string;
          target_per_week?: number;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'habits_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      habit_logs: {
        Row: HabitLog;
        Insert: {
          id?: string;
          habit_id: string;
          user_id: string;
          log_date: string;
          completed?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          habit_id?: string;
          user_id?: string;
          log_date?: string;
          completed?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'habit_logs_habit_id_fkey';
            columns: ['habit_id'];
            isOneToOne: false;
            referencedRelation: 'habits';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'habit_logs_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      skincare_routines: {
        Row: SkincareRoutine;
        Insert: {
          id?: string;
          user_id: string;
          routine_type: SkincareRoutineType;
          step_order?: number;
          product_name: string;
          notes?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          routine_type?: SkincareRoutineType;
          step_order?: number;
          product_name?: string;
          notes?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'skincare_routines_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      personal_care: {
        Row: PersonalCare;
        Insert: {
          id?: string;
          user_id: string;
          category?: PersonalCareCategory;
          title: string;
          frequency?: string | null;
          notes?: string | null;
          last_done_date?: string | null;
          next_due_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          category?: PersonalCareCategory;
          title?: string;
          frequency?: string | null;
          notes?: string | null;
          last_done_date?: string | null;
          next_due_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'personal_care_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      wellness_logs: {
        Row: WellnessLog;
        Insert: {
          id?: string;
          user_id: string;
          log_date: string;
          water_glasses?: number;
          sleep_hours?: number | null;
          workout_summary?: string | null;
          meal_notes?: string | null;
          mood?: string | null;
          wellness_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          log_date?: string;
          water_glasses?: number;
          sleep_hours?: number | null;
          workout_summary?: string | null;
          meal_notes?: string | null;
          mood?: string | null;
          wellness_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'wellness_logs_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      finance_transactions: {
        Row: FinanceTransaction;
        Insert: {
          id?: string;
          user_id: string;
          type: FinanceTransactionType;
          category: string;
          amount: number;
          transaction_date: string;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: FinanceTransactionType;
          category?: string;
          amount?: number;
          transaction_date?: string;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'finance_transactions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      budgets: {
        Row: Budget;
        Insert: {
          id?: string;
          user_id: string;
          month_key: string;
          category: string;
          limit_amount: number;
          savings_target?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          month_key?: string;
          category?: string;
          limit_amount?: number;
          savings_target?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'budgets_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      projects: {
        Row: Project;
        Insert: {
          id?: string;
          user_id: string;
          area?: ProjectArea;
          title: string;
          description?: string | null;
          client_or_subject?: string | null;
          due_date?: string | null;
          status?: ProjectStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          area?: ProjectArea;
          title?: string;
          description?: string | null;
          client_or_subject?: string | null;
          due_date?: string | null;
          status?: ProjectStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'projects_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      journal_entries: {
        Row: JournalEntry;
        Insert: {
          id?: string;
          user_id: string;
          entry_date: string;
          title?: string | null;
          content: string;
          mood?: string | null;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          entry_date?: string;
          title?: string | null;
          content?: string;
          mood?: string | null;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'journal_entries_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      personal_notes: {
        Row: PersonalNote;
        Insert: {
          id?: string;
          user_id: string;
          category?: PersonalNoteCategory;
          title: string;
          content?: string | null;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          category?: PersonalNoteCategory;
          title?: string;
          content?: string | null;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'personal_notes_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      has_active_planner: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: {
      user_role: UserRole;
      payment_status: PaymentStatus;
      purchase_status: PurchaseStatus;
      planner_theme: PlannerTheme;
      reset_request_status: ResetRequestStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
