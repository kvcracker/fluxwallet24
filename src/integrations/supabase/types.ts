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
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
          target: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target?: string | null
        }
        Relationships: []
      }
      money_requests: {
        Row: {
          account: string
          admin_note: string | null
          amount: number
          created_at: string
          id: string
          kind: string
          method_id: string | null
          method_name: string
          reference: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account?: string
          admin_note?: string | null
          amount: number
          created_at?: string
          id?: string
          kind: string
          method_id?: string | null
          method_name: string
          reference?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          account?: string
          admin_note?: string | null
          amount?: number
          created_at?: string
          id?: string
          kind?: string
          method_id?: string | null
          method_name?: string
          reference?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "money_requests_method_id_fkey"
            columns: ["method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          read: boolean
          title: string
          tx_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          read?: boolean
          title: string
          tx_id?: string | null
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          read?: boolean
          title?: string
          tx_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      payment_methods: {
        Row: {
          account_info: string
          created_at: string
          id: string
          instructions: string
          is_active: boolean
          kind: string
          logo_url: string | null
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          account_info?: string
          created_at?: string
          id?: string
          instructions?: string
          is_active?: boolean
          kind?: string
          logo_url?: string | null
          name: string
          sort_order?: number
        }
        Update: {
          account_info?: string
          created_at?: string
          id?: string
          instructions?: string
          is_active?: boolean
          kind?: string
          logo_url?: string | null
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          balance: number
          created_at: string
          full_name: string
          id: string
          phone: string
          status: string
          wallet_number: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          full_name?: string
          id: string
          phone: string
          status?: string
          wallet_number: string
        }
        Update: {
          balance?: number
          created_at?: string
          full_name?: string
          id?: string
          phone?: string
          status?: string
          wallet_number?: string
        }
        Relationships: []
      }
      push_deliveries: {
        Row: {
          attempts: number
          claimed_at: string | null
          device_id: string
          error_code: string | null
          notification_id: string
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          claimed_at?: string | null
          device_id: string
          error_code?: string | null
          notification_id: string
          sent_at?: string | null
          status?: string
        }
        Update: {
          attempts?: number
          claimed_at?: string | null
          device_id?: string
          error_code?: string | null
          notification_id?: string
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_deliveries_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "push_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_deliveries_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      push_devices: {
        Row: {
          id: string
          origin: string
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          origin: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          origin?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_devices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      push_dispatch_config: {
        Row: {
          bearer_secret: string
          callback_url: string
          id: number
        }
        ComputedFields: never
        Insert: {
          bearer_secret: string
          callback_url: string
          id: number
        }
        Update: {
          bearer_secret?: string
          callback_url?: string
          id?: number
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          created_at: string
          from_user: string | null
          from_wallet: string | null
          id: string
          idempotency_key: string | null
          method_name: string | null
          note: string | null
          status: string
          to_user: string | null
          to_wallet: string | null
          tx_ref: string
          type: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          from_user?: string | null
          from_wallet?: string | null
          id?: string
          idempotency_key?: string | null
          method_name?: string | null
          note?: string | null
          status?: string
          to_user?: string | null
          to_wallet?: string | null
          tx_ref: string
          type: string
        }
        Update: {
          amount?: number
          created_at?: string
          from_user?: string | null
          from_wallet?: string | null
          id?: string
          idempotency_key?: string | null
          method_name?: string | null
          note?: string | null
          status?: string
          to_user?: string | null
          to_wallet?: string | null
          tx_ref?: string
          type?: string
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
      wallet_settings: {
        Row: {
          announcement: string
          deposits_enabled: boolean
          id: number
          max_transfer: number
          min_deposit: number
          min_transfer: number
          min_withdraw: number
          transfers_enabled: boolean
          withdrawals_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          announcement?: string
          deposits_enabled?: boolean
          id?: number
          max_transfer?: number
          min_deposit?: number
          min_transfer?: number
          min_withdraw?: number
          transfers_enabled?: boolean
          withdrawals_enabled?: boolean
        }
        Update: {
          announcement?: string
          deposits_enabled?: boolean
          id?: number
          max_transfer?: number
          min_deposit?: number
          min_transfer?: number
          min_withdraw?: number
          transfers_enabled?: boolean
          withdrawals_enabled?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _audit: {
        Args: { _action: string; _details: Json; _target: string }
        Returns: undefined
      }
      _check_pin: { Args: { _pin: string }; Returns: boolean }
      _gen_ref: { Args: { prefix: string }; Returns: string }
      _notify: {
        Args: {
          _body: string
          _kind: string
          _title: string
          _tx: string
          _user: string
        }
        Returns: undefined
      }
      admin_broadcast: {
        Args: { _body: string; _title: string }
        Returns: number
      }
      admin_review_request: {
        Args: { _approve: boolean; _id: string; _note?: string }
        Returns: undefined
      }
      admin_set_user_status: {
        Args: { _status: string; _user: string }
        Returns: undefined
      }
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_update_settings: { Args: { _s: Json }; Returns: undefined }
      claim_notification_push: {
        Args: { _notification_id: string }
        Returns: {
          body: string
          device_id: string
          origin: string
          title: string
          token: string
          tx_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      lookup_wallet: {
        Args: { _wallet: string }
        Returns: {
          display_name: string
          wallet_number: string
        }[]
      }
      register_wallet_push: {
        Args: { _origin: string; _token: string }
        Returns: undefined
      }
      request_deposit: {
        Args: {
          _account: string
          _amount: number
          _method: string
          _reference: string
        }
        Returns: string
      }
      request_withdraw: {
        Args: {
          _account: string
          _amount: number
          _method: string
          _pin: string
        }
        Returns: string
      }
      send_money: {
        Args: {
          _amount: number
          _idem: string
          _note?: string
          _pin: string
          _to_wallet: string
        }
        Returns: Json
      }
      test_wallet_push: { Args: { _token: string }; Returns: undefined }
      unregister_wallet_push: { Args: { _token: string }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
