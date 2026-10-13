export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_job_suggestions: {
        Row: {
          created_at: string
          suggestions: Json
          summary: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          suggestions?: Json
          summary?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          suggestions?: Json
          summary?: string | null
          user_id?: string
        }
        Relationships: []
      }
      application_events: {
        Row: {
          application_id: string
          created_at: string
          from_status: string | null
          id: string
          to_status: string
          user_id: string
        }
        Insert: {
          application_id: string
          created_at?: string
          from_status?: string | null
          id?: string
          to_status: string
          user_id: string
        }
        Update: {
          application_id?: string
          created_at?: string
          from_status?: string | null
          id?: string
          to_status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "application_events_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      applications: {
        Row: {
          applied_on: string | null
          company: string
          created_at: string
          follow_up_on: string | null
          id: string
          interview_at: string | null
          interview_tz: string | null
          job_id: string | null
          notes: string | null
          resume_label: string | null
          source_url: string | null
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          applied_on?: string | null
          company: string
          created_at?: string
          follow_up_on?: string | null
          id?: string
          interview_at?: string | null
          interview_tz?: string | null
          job_id?: string | null
          notes?: string | null
          resume_label?: string | null
          source_url?: string | null
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          applied_on?: string | null
          company?: string
          created_at?: string
          follow_up_on?: string | null
          id?: string
          interview_at?: string | null
          interview_tz?: string | null
          job_id?: string | null
          notes?: string | null
          resume_label?: string | null
          source_url?: string | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      base_resumes: {
        Row: {
          content: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      job_reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          job_id: string
          reason: string
          user_id: string
        }
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          job_id: string
          reason: string
          user_id: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          job_id?: string
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      job_sources: {
        Row: {
          careers_url: string | null
          consecutive_failures: number
          created_at: string
          enabled: boolean
          id: string
          identifier: string | null
          kind: string
          last_error: string | null
          last_run_at: string | null
          last_status: string | null
          last_success_at: string | null
          locked_until: string | null
          name: string
          request_delay_ms: number
          updated_at: string
          us_only: boolean
        }
        Insert: {
          careers_url?: string | null
          consecutive_failures?: number
          created_at?: string
          enabled?: boolean
          id?: string
          identifier?: string | null
          kind: string
          last_error?: string | null
          last_run_at?: string | null
          last_status?: string | null
          last_success_at?: string | null
          locked_until?: string | null
          name: string
          request_delay_ms?: number
          updated_at?: string
          us_only?: boolean
        }
        Update: {
          careers_url?: string | null
          consecutive_failures?: number
          created_at?: string
          enabled?: boolean
          id?: string
          identifier?: string | null
          kind?: string
          last_error?: string | null
          last_run_at?: string | null
          last_status?: string | null
          last_success_at?: string | null
          locked_until?: string | null
          name?: string
          request_delay_ms?: number
          updated_at?: string
          us_only?: boolean
        }
        Relationships: []
      }
      job_sync_runs: {
        Row: {
          duplicate_count: number
          error: string | null
          expired_count: number
          fetched: number
          finished_at: string | null
          id: string
          new_count: number
          source_id: string | null
          started_at: string
          status: string
          trigger: string
          updated_count: number
        }
        Insert: {
          duplicate_count?: number
          error?: string | null
          expired_count?: number
          fetched?: number
          finished_at?: string | null
          id?: string
          new_count?: number
          source_id?: string | null
          started_at?: string
          status: string
          trigger: string
          updated_count?: number
        }
        Update: {
          duplicate_count?: number
          error?: string | null
          expired_count?: number
          fetched?: number
          finished_at?: string | null
          id?: string
          new_count?: number
          source_id?: string | null
          started_at?: string
          status?: string
          trigger?: string
          updated_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "job_sync_runs_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "job_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      job_sync_settings: {
        Row: {
          id: number
          interval_minutes: number
          last_run_at: string | null
          missing_checks_to_expire: number
          next_run_at: string
          updated_at: string
        }
        Insert: {
          id?: number
          interval_minutes?: number
          last_run_at?: string | null
          missing_checks_to_expire?: number
          next_run_at?: string
          updated_at?: string
        }
        Update: {
          id?: number
          interval_minutes?: number
          last_run_at?: string | null
          missing_checks_to_expire?: number
          next_run_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      jobs: {
        Row: {
          benefits: string[]
          canonical_url: string | null
          company: string
          content_hash: string | null
          created_at: string
          deactivated_at: string | null
          description: string | null
          employment_type: string | null
          experience_level: string | null
          expires_at: string | null
          external_id: string | null
          id: string
          industry: string | null
          is_active: boolean
          is_demo: boolean
          last_seen_at: string | null
          location: string | null
          missed_checks: number
          posted_at: string
          preferred_quals: string[]
          required_quals: string[]
          responsibilities: string[]
          salary_currency: string | null
          salary_max: number | null
          salary_min: number | null
          salary_period: string | null
          skills: string[]
          source_id: string | null
          source_name: string | null
          source_url: string | null
          sponsorship: boolean | null
          title: string
          updated_at: string
          work_mode: string | null
        }
        Insert: {
          benefits?: string[]
          canonical_url?: string | null
          company: string
          content_hash?: string | null
          created_at?: string
          deactivated_at?: string | null
          description?: string | null
          employment_type?: string | null
          experience_level?: string | null
          expires_at?: string | null
          external_id?: string | null
          id: string
          industry?: string | null
          is_active?: boolean
          is_demo?: boolean
          last_seen_at?: string | null
          location?: string | null
          missed_checks?: number
          posted_at?: string
          preferred_quals?: string[]
          required_quals?: string[]
          responsibilities?: string[]
          salary_currency?: string | null
          salary_max?: number | null
          salary_min?: number | null
          salary_period?: string | null
          skills?: string[]
          source_id?: string | null
          source_name?: string | null
          source_url?: string | null
          sponsorship?: boolean | null
          title: string
          updated_at?: string
          work_mode?: string | null
        }
        Update: {
          benefits?: string[]
          canonical_url?: string | null
          company?: string
          content_hash?: string | null
          created_at?: string
          deactivated_at?: string | null
          description?: string | null
          employment_type?: string | null
          experience_level?: string | null
          expires_at?: string | null
          external_id?: string | null
          id?: string
          industry?: string | null
          is_active?: boolean
          is_demo?: boolean
          last_seen_at?: string | null
          location?: string | null
          missed_checks?: number
          posted_at?: string
          preferred_quals?: string[]
          required_quals?: string[]
          responsibilities?: string[]
          salary_currency?: string | null
          salary_max?: number | null
          salary_min?: number | null
          salary_period?: string | null
          skills?: string[]
          source_id?: string | null
          source_name?: string | null
          source_url?: string | null
          sponsorship?: boolean | null
          title?: string
          updated_at?: string
          work_mode?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          employment_types: string[]
          experience_level: string | null
          full_name: string | null
          headline: string | null
          id: string
          industries: string[]
          linkedin_url: string | null
          location: string | null
          needs_sponsorship: boolean | null
          onboarding_completed: boolean
          onboarding_step: number
          phone: string | null
          portfolio_url: string | null
          preferred_locations: string[]
          salary_currency: string
          salary_max: number | null
          salary_min: number | null
          salary_period: string
          skills: string[]
          target_roles: string[]
          updated_at: string
          work_authorization: string | null
          work_modes: string[]
          years_experience: number | null
        }
        Insert: {
          created_at?: string
          employment_types?: string[]
          experience_level?: string | null
          full_name?: string | null
          headline?: string | null
          id: string
          industries?: string[]
          linkedin_url?: string | null
          location?: string | null
          needs_sponsorship?: boolean | null
          onboarding_completed?: boolean
          onboarding_step?: number
          phone?: string | null
          portfolio_url?: string | null
          preferred_locations?: string[]
          salary_currency?: string
          salary_max?: number | null
          salary_min?: number | null
          salary_period?: string
          skills?: string[]
          target_roles?: string[]
          updated_at?: string
          work_authorization?: string | null
          work_modes?: string[]
          years_experience?: number | null
        }
        Update: {
          created_at?: string
          employment_types?: string[]
          experience_level?: string | null
          full_name?: string | null
          headline?: string | null
          id?: string
          industries?: string[]
          linkedin_url?: string | null
          location?: string | null
          needs_sponsorship?: boolean | null
          onboarding_completed?: boolean
          onboarding_step?: number
          phone?: string | null
          portfolio_url?: string | null
          preferred_locations?: string[]
          salary_currency?: string
          salary_max?: number | null
          salary_min?: number | null
          salary_period?: string
          skills?: string[]
          target_roles?: string[]
          updated_at?: string
          work_authorization?: string | null
          work_modes?: string[]
          years_experience?: number | null
        }
        Relationships: []
      }
      saved_jobs: {
        Row: {
          created_at: string
          id: string
          job_id: string
          notes: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          job_id: string
          notes?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          job_id?: string
          notes?: string | null
          user_id?: string
        }
        Relationships: []
      }
      saved_searches: {
        Row: {
          created_at: string
          id: string
          name: string
          params: Json
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          params?: Json
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          params?: Json
          user_id?: string
        }
        Relationships: []
      }
      tailored_resumes: {
        Row: {
          content: Json
          created_at: string
          id: string
          job_id: string
          user_id: string
        }
        Insert: {
          content: Json
          created_at?: string
          id?: string
          job_id: string
          user_id: string
        }
        Update: {
          content?: Json
          created_at?: string
          id?: string
          job_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tailored_resumes_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_job_source: {
        Args: { _seconds: number; _source_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
