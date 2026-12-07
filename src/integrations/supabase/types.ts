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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      ai_agents: {
        Row: {
          allowed_roles: string[]
          code: string
          description: string
          enabled: boolean
          id: string
          instructions: string
          name: string
          sort: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allowed_roles?: string[]
          code: string
          description: string
          enabled?: boolean
          id?: string
          instructions: string
          name: string
          sort?: number
          updated_at?: string
        }
        Update: {
          allowed_roles?: string[]
          code?: string
          description?: string
          enabled?: boolean
          id?: string
          instructions?: string
          name?: string
          sort?: number
          updated_at?: string
        }
        Relationships: []
      }
      ai_execution_logs: {
        Row: {
          agent_code: string
          created_at: string
          duration_ms: number | null
          error: string | null
          id: string
          input: Json | null
          model: string | null
          output: Json | null
          request_id: string | null
          review_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          triggered_by: string | null
          validation: string | null
        }
        ComputedFields: never
        Insert: {
          agent_code: string
          created_at?: string
          duration_ms?: number | null
          error?: string | null
          id?: string
          input?: Json | null
          model?: string | null
          output?: Json | null
          request_id?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          triggered_by?: string | null
          validation?: string | null
        }
        Update: {
          agent_code?: string
          created_at?: string
          duration_ms?: number | null
          error?: string | null
          id?: string
          input?: Json | null
          model?: string | null
          output?: Json | null
          request_id?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          triggered_by?: string | null
          validation?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_execution_logs_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json | null
          entity: string
          entity_id: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          entity: string
          entity_id?: string | null
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          entity?: string
          entity_id?: string | null
          id?: string
        }
        Relationships: []
      }
      companies: {
        Row: {
          address: string | null
          cin: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          deleted_at: string | null
          gstin: string | null
          id: string
          legal_name: string
          owner_id: string
          pan: string | null
          registration_no: string | null
          updated_at: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          cin?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          deleted_at?: string | null
          gstin?: string | null
          id?: string
          legal_name: string
          owner_id: string
          pan?: string | null
          registration_no?: string | null
          updated_at?: string
          verification_status?: string
        }
        Update: {
          address?: string | null
          cin?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          deleted_at?: string | null
          gstin?: string | null
          id?: string
          legal_name?: string
          owner_id?: string
          pan?: string | null
          registration_no?: string | null
          updated_at?: string
          verification_status?: string
        }
        Relationships: []
      }
      documents: {
        Row: {
          company_id: string | null
          created_at: string
          deleted_at: string | null
          doc_type: string | null
          file_name: string
          file_path: string
          id: string
          kind: string
          mime_type: string | null
          request_id: string | null
          review_note: string | null
          size_bytes: number | null
          status: string
          uploaded_by: string
          version: number
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          deleted_at?: string | null
          doc_type?: string | null
          file_name: string
          file_path: string
          id?: string
          kind?: string
          mime_type?: string | null
          request_id?: string | null
          review_note?: string | null
          size_bytes?: number | null
          status?: string
          uploaded_by: string
          version?: number
        }
        Update: {
          company_id?: string | null
          created_at?: string
          deleted_at?: string | null
          doc_type?: string | null
          file_name?: string
          file_path?: string
          id?: string
          kind?: string
          mime_type?: string | null
          request_id?: string | null
          review_note?: string | null
          size_bytes?: number | null
          status?: string
          uploaded_by?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "documents_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount: number
          client_id: string
          created_at: string
          due_date: string | null
          id: string
          invoice_no: string
          paid_at: string | null
          payment_mode: string | null
          payment_ref: string | null
          request_id: string
          status: string
          tax_amount: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_id: string
          created_at?: string
          due_date?: string | null
          id?: string
          invoice_no?: string
          paid_at?: string | null
          payment_mode?: string | null
          payment_ref?: string | null
          request_id: string
          status?: string
          tax_amount?: number
        }
        Update: {
          amount?: number
          client_id?: string
          created_at?: string
          due_date?: string | null
          id?: string
          invoice_no?: string
          paid_at?: string | null
          payment_mode?: string | null
          payment_ref?: string | null
          request_id?: string
          status?: string
          tax_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoices_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read: boolean
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      quotations: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          request_id: string
          responded_at: string | null
          status: string
          tax_amount: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          request_id: string
          responded_at?: string | null
          status?: string
          tax_amount?: number
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          request_id?: string
          responded_at?: string | null
          status?: string
          tax_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "quotations_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      request_messages: {
        Row: {
          author_id: string
          author_role: string
          body: string
          created_at: string
          id: string
          request_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_role: string
          body: string
          created_at?: string
          id?: string
          request_id: string
          visibility?: string
        }
        Update: {
          author_id?: string
          author_role?: string
          body?: string
          created_at?: string
          id?: string
          request_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_messages_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      service_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          slug: string
          sort: number
          vendor_category: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          slug: string
          sort?: number
          vendor_category?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          slug?: string
          sort?: number
          vendor_category?: string
        }
        Relationships: []
      }
      service_requests: {
        Row: {
          admin_notes: string | null
          ai_summary: Json | null
          assigned_vendor_id: string | null
          checklist: NonNullable<Json>
          client_id: string
          company_id: string | null
          created_at: string
          deleted_at: string | null
          id: string
          missing_documents: string[]
          priority: string
          progress: number
          ref_code: string
          requirements: string
          service_id: string | null
          sla_due: string | null
          status: Database["public"]["Enums"]["request_status"]
          task_code: string | null
          title: string
          updated_at: string
          urgency: string
          vendor_fee: number | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          ai_summary?: Json | null
          assigned_vendor_id?: string | null
          checklist?: NonNullable<Json>
          client_id: string
          company_id?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          missing_documents?: string[]
          priority?: string
          progress?: number
          ref_code?: string
          requirements?: string
          service_id?: string | null
          sla_due?: string | null
          status?: Database["public"]["Enums"]["request_status"]
          task_code?: string | null
          title: string
          updated_at?: string
          urgency?: string
          vendor_fee?: number | null
        }
        Update: {
          admin_notes?: string | null
          ai_summary?: Json | null
          assigned_vendor_id?: string | null
          checklist?: NonNullable<Json>
          client_id?: string
          company_id?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          missing_documents?: string[]
          priority?: string
          progress?: number
          ref_code?: string
          requirements?: string
          service_id?: string | null
          sla_due?: string | null
          status?: Database["public"]["Enums"]["request_status"]
          task_code?: string | null
          title?: string
          updated_at?: string
          urgency?: string
          vendor_fee?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "service_requests_assigned_vendor_id_fkey"
            columns: ["assigned_vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          active: boolean
          base_price: number
          category_id: string
          created_at: string
          description: string | null
          id: string
          name: string
          required_documents: string[]
          requires_professional_signoff: boolean
          sla_days: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          base_price?: number
          category_id: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          required_documents?: string[]
          requires_professional_signoff?: boolean
          sla_days?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          base_price?: number
          category_id?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          required_documents?: string[]
          requires_professional_signoff?: boolean
          sla_days?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "services_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      status_history: {
        Row: {
          changed_by: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["request_status"] | null
          id: string
          request_id: string
          to_status: Database["public"]["Enums"]["request_status"]
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["request_status"] | null
          id?: string
          request_id: string
          to_status: Database["public"]["Enums"]["request_status"]
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["request_status"] | null
          id?: string
          request_id?: string
          to_status?: Database["public"]["Enums"]["request_status"]
        }
        Relationships: [
          {
            foreignKeyName: "status_history_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      system_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      vendor_credentials: {
        Row: {
          created_at: string
          expires_on: string | null
          file_name: string | null
          file_path: string | null
          id: string
          status: string
          title: string
          vendor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_on?: string | null
          file_name?: string | null
          file_path?: string | null
          id?: string
          status?: string
          title: string
          vendor_id: string
        }
        Update: {
          created_at?: string
          expires_on?: string | null
          file_name?: string | null
          file_path?: string | null
          id?: string
          status?: string
          title?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_credentials_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_payouts: {
        Row: {
          commission_amount: number
          commission_pct: number
          created_at: string
          gross_amount: number
          id: string
          net_amount: number
          paid_at: string | null
          request_id: string
          status: string
          vendor_id: string
        }
        ComputedFields: never
        Insert: {
          commission_amount: number
          commission_pct: number
          created_at?: string
          gross_amount: number
          id?: string
          net_amount: number
          paid_at?: string | null
          request_id: string
          status?: string
          vendor_id: string
        }
        Update: {
          commission_amount?: number
          commission_pct?: number
          created_at?: string
          gross_amount?: number
          id?: string
          net_amount?: number
          paid_at?: string | null
          request_id?: string
          status?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_payouts_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_payouts_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendors: {
        Row: {
          availability: string
          bio: string | null
          category: string
          created_at: string
          email: string | null
          experience_years: number
          expertise: string[]
          full_name: string
          id: string
          max_capacity: number
          phone: string | null
          qualifications: string | null
          rating: number
          registration_no: string | null
          updated_at: string
          user_id: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          availability?: string
          bio?: string | null
          category?: string
          created_at?: string
          email?: string | null
          experience_years?: number
          expertise?: string[]
          full_name?: string
          id?: string
          max_capacity?: number
          phone?: string | null
          qualifications?: string | null
          rating?: number
          registration_no?: string | null
          updated_at?: string
          user_id: string
          verification_status?: string
        }
        Update: {
          availability?: string
          bio?: string | null
          category?: string
          created_at?: string
          email?: string | null
          experience_years?: number
          expertise?: string[]
          full_name?: string
          id?: string
          max_capacity?: number
          phone?: string | null
          qualifications?: string | null
          rating?: number
          registration_no?: string | null
          updated_at?: string
          user_id?: string
          verification_status?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_exists: { Args: Record<PropertyKey, never>; Returns: boolean }
      can_access_request: { Args: { _request: string }; Returns: boolean }
      claim_first_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      client_cancel_request: { Args: { _request: string }; Returns: undefined }
      client_pay_invoice: {
        Args: { _invoice: string; _mode: string }
        Returns: undefined
      }
      client_respond_quotation: {
        Args: { _accept: boolean; _quote: string }
        Returns: undefined
      }
      client_submit_for_review: {
        Args: { _request: string }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_vendor_id: { Args: Record<PropertyKey, never>; Returns: string }
      notify_admins: {
        Args: { _body: string; _link: string; _title: string }
        Returns: undefined
      }
      vendor_decline_task: {
        Args: { _reason: string; _request: string }
        Returns: undefined
      }
      vendor_request_company_names: {
        Args: Record<PropertyKey, never>
        Returns: {
          company_id: string
          legal_name: string
        }[]
      }
      vendor_update_task: {
        Args: {
          _progress: number
          _request: string
          _to: Database["public"]["Enums"]["request_status"]
        }
        Returns: undefined
      }
      vendor_workloads: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_tasks: number
          completed_tasks: number
          vendor_id: string
        }[]
      }
      write_audit: {
        Args: { _action: string; _details: Json; _entity: string; _id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "client" | "vendor"
      request_status:
        | "new_request"
        | "ai_analysis"
        | "missing_documents"
        | "under_admin_review"
        | "ready_for_assignment"
        | "assigned"
        | "accepted"
        | "in_progress"
        | "submitted_for_review"
        | "revision_required"
        | "approved"
        | "delivered"
        | "payment_pending"
        | "completed"
        | "cancelled"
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
      app_role: ["admin", "client", "vendor"],
      request_status: [
        "new_request",
        "ai_analysis",
        "missing_documents",
        "under_admin_review",
        "ready_for_assignment",
        "assigned",
        "accepted",
        "in_progress",
        "submitted_for_review",
        "revision_required",
        "approved",
        "delivered",
        "payment_pending",
        "completed",
        "cancelled",
      ],
    },
  },
} as const
