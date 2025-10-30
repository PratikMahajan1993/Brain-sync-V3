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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      agent_knowledge_access: {
        Row: {
          access_count: number | null
          agent_id: string
          created_at: string | null
          id: string
          knowledge_file_id: string
          last_accessed_at: string | null
          relevance_score: number | null
        }
        Insert: {
          access_count?: number | null
          agent_id: string
          created_at?: string | null
          id?: string
          knowledge_file_id: string
          last_accessed_at?: string | null
          relevance_score?: number | null
        }
        Update: {
          access_count?: number | null
          agent_id?: string
          created_at?: string | null
          id?: string
          knowledge_file_id?: string
          last_accessed_at?: string | null
          relevance_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_knowledge_access_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_specialists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_knowledge_access_knowledge_file_id_fkey"
            columns: ["knowledge_file_id"]
            isOneToOne: false
            referencedRelation: "knowledge_files"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_specialists: {
        Row: {
          api_key_encrypted: string | null
          avatar_url: string | null
          capabilities: string[] | null
          created_at: string | null
          created_by: string
          description: string | null
          id: string
          is_active: boolean | null
          is_default: boolean | null
          model: string
          name: string
          project_id: string
          provider: Database["public"]["Enums"]["ai_provider"]
          system_prompt: string | null
          updated_at: string | null
        }
        Insert: {
          api_key_encrypted?: string | null
          avatar_url?: string | null
          capabilities?: string[] | null
          created_at?: string | null
          created_by: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          model: string
          name: string
          project_id: string
          provider: Database["public"]["Enums"]["ai_provider"]
          system_prompt?: string | null
          updated_at?: string | null
        }
        Update: {
          api_key_encrypted?: string | null
          avatar_url?: string | null
          capabilities?: string[] | null
          created_at?: string | null
          created_by?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          model?: string
          name?: string
          project_id?: string
          provider?: Database["public"]["Enums"]["ai_provider"]
          system_prompt?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_specialists_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_specialists_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      canvas_elements: {
        Row: {
          content: string | null
          created_at: string | null
          created_by: string
          element_type: Database["public"]["Enums"]["canvas_element_type"]
          height: number | null
          id: string
          metadata: Json | null
          position_x: number
          position_y: number
          project_id: string
          style: Json | null
          updated_at: string | null
          width: number | null
        }
        Insert: {
          content?: string | null
          created_at?: string | null
          created_by: string
          element_type: Database["public"]["Enums"]["canvas_element_type"]
          height?: number | null
          id?: string
          metadata?: Json | null
          position_x: number
          position_y: number
          project_id: string
          style?: Json | null
          updated_at?: string | null
          width?: number | null
        }
        Update: {
          content?: string | null
          created_at?: string | null
          created_by?: string
          element_type?: Database["public"]["Enums"]["canvas_element_type"]
          height?: number | null
          id?: string
          metadata?: Json | null
          position_x?: number
          position_y?: number
          project_id?: string
          style?: Json | null
          updated_at?: string | null
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "canvas_elements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "canvas_elements_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_contexts: {
        Row: {
          content: string
          context_type: string
          conversation_id: string
          created_at: string | null
          id: string
          metadata: Json | null
          relevance_score: number | null
          source_agent_id: string | null
          source_conversation_id: string | null
        }
        Insert: {
          content: string
          context_type: string
          conversation_id: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          relevance_score?: number | null
          source_agent_id?: string | null
          source_conversation_id?: string | null
        }
        Update: {
          content?: string
          context_type?: string
          conversation_id?: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          relevance_score?: number | null
          source_agent_id?: string | null
          source_conversation_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversation_contexts_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_contexts_source_agent_id_fkey"
            columns: ["source_agent_id"]
            isOneToOne: false
            referencedRelation: "ai_specialists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_contexts_source_conversation_id_fkey"
            columns: ["source_conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_summaries: {
        Row: {
          content: string
          conversation_id: string
          created_at: string | null
          id: string
          message_count: number | null
          summary_type: string
          updated_at: string | null
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string | null
          id?: string
          message_count?: number | null
          summary_type: string
          updated_at?: string | null
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string | null
          id?: string
          message_count?: number | null
          summary_type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversation_summaries_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          context_window_size: number | null
          conversation_metadata: Json | null
          created_at: string | null
          created_by: string
          id: string
          is_active: boolean | null
          last_activity_at: string | null
          project_id: string
          specialist_id: string | null
          title: string | null
          total_messages: number | null
          updated_at: string | null
        }
        Insert: {
          context_window_size?: number | null
          conversation_metadata?: Json | null
          created_at?: string | null
          created_by: string
          id?: string
          is_active?: boolean | null
          last_activity_at?: string | null
          project_id: string
          specialist_id?: string | null
          title?: string | null
          total_messages?: number | null
          updated_at?: string | null
        }
        Update: {
          context_window_size?: number | null
          conversation_metadata?: Json | null
          created_at?: string | null
          created_by?: string
          id?: string
          is_active?: boolean | null
          last_activity_at?: string | null
          project_id?: string
          specialist_id?: string | null
          title?: string | null
          total_messages?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_specialist_id_fkey"
            columns: ["specialist_id"]
            isOneToOne: false
            referencedRelation: "ai_specialists"
            referencedColumns: ["id"]
          },
        ]
      }
      cross_agent_references: {
        Row: {
          content: string
          created_at: string | null
          id: string
          reference_type: string
          relevance_score: number | null
          source_conversation_id: string
          target_conversation_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          reference_type: string
          relevance_score?: number | null
          source_conversation_id: string
          target_conversation_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          reference_type?: string
          relevance_score?: number | null
          source_conversation_id?: string
          target_conversation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cross_agent_references_source_conversation_id_fkey"
            columns: ["source_conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cross_agent_references_target_conversation_id_fkey"
            columns: ["target_conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      cross_agent_requests: {
        Row: {
          completed_at: string | null
          created_at: string | null
          id: string
          request_content: string
          response_content: string | null
          source_conversation_id: string
          status: string | null
          target_agent_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          request_content: string
          response_content?: string | null
          source_conversation_id: string
          status?: string | null
          target_agent_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          request_content?: string
          response_content?: string | null
          source_conversation_id?: string
          status?: string | null
          target_agent_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cross_agent_requests_source_conversation_id_fkey"
            columns: ["source_conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cross_agent_requests_target_agent_id_fkey"
            columns: ["target_agent_id"]
            isOneToOne: false
            referencedRelation: "ai_specialists"
            referencedColumns: ["id"]
          },
        ]
      }
      google_integrations: {
        Row: {
          access_token: string
          created_at: string | null
          expires_at: string
          id: string
          project_id: string | null
          provider: string
          refresh_token: string
          scope: string[]
          updated_at: string | null
          user_id: string
        }
        Insert: {
          access_token: string
          created_at?: string | null
          expires_at: string
          id?: string
          project_id?: string | null
          provider?: string
          refresh_token: string
          scope: string[]
          updated_at?: string | null
          user_id: string
        }
        Update: {
          access_token?: string
          created_at?: string | null
          expires_at?: string
          id?: string
          project_id?: string | null
          provider?: string
          refresh_token?: string
          scope?: string[]
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_integrations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "google_integrations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_chunks: {
        Row: {
          chunk_index: number
          content: string
          created_at: string | null
          embedding: string | null
          id: string
          knowledge_file_id: string
          metadata: Json | null
          updated_at: string | null
        }
        Insert: {
          chunk_index: number
          content: string
          created_at?: string | null
          embedding?: string | null
          id?: string
          knowledge_file_id: string
          metadata?: Json | null
          updated_at?: string | null
        }
        Update: {
          chunk_index?: number
          content?: string
          created_at?: string | null
          embedding?: string | null
          id?: string
          knowledge_file_id?: string
          metadata?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_chunks_knowledge_file_id_fkey"
            columns: ["knowledge_file_id"]
            isOneToOne: false
            referencedRelation: "knowledge_files"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_files: {
        Row: {
          chunk_count: number | null
          content: string
          created_at: string | null
          created_by: string
          embedding: string | null
          embedding_dimensions: number | null
          embedding_model: string | null
          file_hash: string | null
          file_path: string | null
          file_size: number | null
          file_type: string | null
          id: string
          last_accessed_at: string | null
          metadata: Json | null
          processing_status: string | null
          project_id: string
          summary: string | null
          tags: string[] | null
          title: string
          updated_at: string | null
        }
        Insert: {
          chunk_count?: number | null
          content: string
          created_at?: string | null
          created_by: string
          embedding?: string | null
          embedding_dimensions?: number | null
          embedding_model?: string | null
          file_hash?: string | null
          file_path?: string | null
          file_size?: number | null
          file_type?: string | null
          id?: string
          last_accessed_at?: string | null
          metadata?: Json | null
          processing_status?: string | null
          project_id: string
          summary?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          chunk_count?: number | null
          content?: string
          created_at?: string | null
          created_by?: string
          embedding?: string | null
          embedding_dimensions?: number | null
          embedding_model?: string | null
          file_hash?: string | null
          file_path?: string | null
          file_size?: number | null
          file_type?: string | null
          id?: string
          last_accessed_at?: string | null
          metadata?: Json | null
          processing_status?: string | null
          project_id?: string
          summary?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_files_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_files_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          context_sources: Json | null
          conversation_id: string
          created_at: string | null
          cross_agent_references: Json | null
          id: string
          knowledge_references: Json | null
          message_type: Database["public"]["Enums"]["message_type"]
          metadata: Json | null
          sender_id: string | null
          specialist_id: string | null
          token_count: number | null
        }
        Insert: {
          content: string
          context_sources?: Json | null
          conversation_id: string
          created_at?: string | null
          cross_agent_references?: Json | null
          id?: string
          knowledge_references?: Json | null
          message_type: Database["public"]["Enums"]["message_type"]
          metadata?: Json | null
          sender_id?: string | null
          specialist_id?: string | null
          token_count?: number | null
        }
        Update: {
          content?: string
          context_sources?: Json | null
          conversation_id?: string
          created_at?: string | null
          cross_agent_references?: Json | null
          id?: string
          knowledge_references?: Json | null
          message_type?: Database["public"]["Enums"]["message_type"]
          metadata?: Json | null
          sender_id?: string | null
          specialist_id?: string | null
          token_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_specialist_id_fkey"
            columns: ["specialist_id"]
            isOneToOne: false
            referencedRelation: "ai_specialists"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          full_name: string | null
          id: string
          updated_at: string | null
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          full_name?: string | null
          id: string
          updated_at?: string | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string | null
          username?: string | null
        }
        Relationships: []
      }
      project_invitations: {
        Row: {
          created_at: string | null
          email: string
          expires_at: string
          id: string
          invited_by: string
          message: string | null
          project_id: string
          role: string
          status: string
          token: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email: string
          expires_at: string
          id?: string
          invited_by: string
          message?: string | null
          project_id: string
          role: string
          status?: string
          token: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          message?: string | null
          project_id?: string
          role?: string
          status?: string
          token?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_invitations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_members: {
        Row: {
          id: string
          invited_by: string | null
          joined_at: string | null
          project_id: string
          role: string
          status: string
          user_id: string
        }
        Insert: {
          id?: string
          invited_by?: string | null
          joined_at?: string | null
          project_id: string
          role?: string
          status?: string
          user_id: string
        }
        Update: {
          id?: string
          invited_by?: string | null
          joined_at?: string | null
          project_id?: string
          role?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_members_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_members_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      project_settings: {
        Row: {
          allow_google_integration: boolean
          allow_member_invites: boolean
          canvas_snapshot_public: boolean
          created_at: string | null
          high_level_goals: string[]
          id: string
          max_team_members: number
          max_viewers: number
          mission_statement: string
          project_id: string
          require_approval_for_joins: boolean
          updated_at: string | null
        }
        Insert: {
          allow_google_integration?: boolean
          allow_member_invites?: boolean
          canvas_snapshot_public?: boolean
          created_at?: string | null
          high_level_goals?: string[]
          id?: string
          max_team_members?: number
          max_viewers?: number
          mission_statement?: string
          project_id: string
          require_approval_for_joins?: boolean
          updated_at?: string | null
        }
        Update: {
          allow_google_integration?: boolean
          allow_member_invites?: boolean
          canvas_snapshot_public?: boolean
          created_at?: string | null
          high_level_goals?: string[]
          id?: string
          max_team_members?: number
          max_viewers?: number
          mission_statement?: string
          project_id?: string
          require_approval_for_joins?: boolean
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_settings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          name: string
          owner_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          owner_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          owner_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      synapse_insights: {
        Row: {
          content: string
          created_at: string | null
          id: string
          insight_type: string
          priority: number | null
          project_id: string
          source_conversations: string[]
          status: string | null
          suggested_action: Json | null
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          insight_type: string
          priority?: number | null
          project_id: string
          source_conversations: string[]
          status?: string | null
          suggested_action?: Json | null
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          insight_type?: string
          priority?: number | null
          project_id?: string
          source_conversations?: string[]
          status?: string | null
          suggested_action?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "synapse_insights_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      synapse_suggestions: {
        Row: {
          action_data: Json | null
          conversation_id: string | null
          created_at: string | null
          description: string | null
          id: string
          is_applied: boolean | null
          project_id: string
          suggestion_type: string
          title: string
        }
        Insert: {
          action_data?: Json | null
          conversation_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_applied?: boolean | null
          project_id: string
          suggestion_type: string
          title: string
        }
        Update: {
          action_data?: Json | null
          conversation_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_applied?: boolean | null
          project_id?: string
          suggestion_type?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "synapse_suggestions_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synapse_suggestions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assemble_conversation_context: {
        Args: { conversation_id_param: string; max_tokens?: number }
        Returns: {
          content: string
          context_type: string
          priority: number
        }[]
      }
      binary_quantize: {
        Args: { "": string } | { "": unknown }
        Returns: unknown
      }
      create_default_agents_for_project: {
        Args: { created_by_param: string; project_id_param: string }
        Returns: undefined
      }
      exec: {
        Args: { sql: string }
        Returns: {
          result: Json
        }[]
      }
      exec_sql: {
        Args: { sql: string }
        Returns: Json
      }
      get_agent_conversation_history: {
        Args: {
          agent_id_param: string
          limit_count?: number
          project_id_param: string
        }
        Returns: {
          conversation_id: string
          last_message_at: string
          message_count: number
          title: string
        }[]
      }
      get_cross_agent_insights: {
        Args: {
          context_types?: string[]
          current_agent_id: string
          max_results?: number
          project_id_param: string
        }
        Returns: {
          content: string
          created_at: string
          reference_id: string
          reference_type: string
          relevance_score: number
          source_agent_name: string
        }[]
      }
      get_current_user_email: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_projects_for_user: {
        Args: { p_user_id: string }
        Returns: {
          created_at: string
          description: string
          id: string
          name: string
          owner_id: string
          updated_at: string
        }[]
      }
      get_user_email_by_id: {
        Args: { user_id: string }
        Returns: string
      }
      get_user_emails: {
        Args: { user_ids: string[] }
        Returns: {
          email: string
          user_id: string
        }[]
      }
      halfvec_avg: {
        Args: { "": number[] }
        Returns: unknown
      }
      halfvec_out: {
        Args: { "": unknown }
        Returns: unknown
      }
      halfvec_send: {
        Args: { "": unknown }
        Returns: string
      }
      halfvec_typmod_in: {
        Args: { "": unknown[] }
        Returns: number
      }
      hnsw_bit_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      hnsw_halfvec_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      hnsw_sparsevec_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      hnswhandler: {
        Args: { "": unknown }
        Returns: unknown
      }
      increment_conversation_message_count: {
        Args: { conversation_id_param: string }
        Returns: undefined
      }
      ivfflat_bit_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      ivfflat_halfvec_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      ivfflathandler: {
        Args: { "": unknown }
        Returns: unknown
      }
      l2_norm: {
        Args: { "": unknown } | { "": unknown }
        Returns: number
      }
      l2_normalize: {
        Args: { "": string } | { "": unknown } | { "": unknown }
        Returns: unknown
      }
      match_knowledge_files: {
        Args: {
          match_count?: number
          match_threshold?: number
          project_uuid?: string
          query_embedding: string
        }
        Returns: {
          content: string
          id: string
          similarity: number
          title: string
        }[]
      }
      search_knowledge_chunks: {
        Args: {
          max_results?: number
          project_id_param: string
          query_embedding: string
          similarity_threshold?: number
        }
        Returns: {
          chunk_id: string
          similarity: number
        }[]
      }
      sparsevec_out: {
        Args: { "": unknown }
        Returns: unknown
      }
      sparsevec_send: {
        Args: { "": unknown }
        Returns: string
      }
      sparsevec_typmod_in: {
        Args: { "": unknown[] }
        Returns: number
      }
      vector_avg: {
        Args: { "": number[] }
        Returns: string
      }
      vector_dims: {
        Args: { "": string } | { "": unknown }
        Returns: number
      }
      vector_norm: {
        Args: { "": string }
        Returns: number
      }
      vector_out: {
        Args: { "": string }
        Returns: unknown
      }
      vector_send: {
        Args: { "": string }
        Returns: string
      }
      vector_typmod_in: {
        Args: { "": unknown[] }
        Returns: number
      }
    }
    Enums: {
      ai_provider: "gemini" | "openai" | "anthropic" | "custom"
      canvas_element_type: "text" | "image" | "shape" | "note" | "diagram"
      message_type: "user" | "ai" | "system"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      ai_provider: ["gemini", "openai", "anthropic", "custom"],
      canvas_element_type: ["text", "image", "shape", "note", "diagram"],
      message_type: ["user", "ai", "system"],
    },
  },
} as const