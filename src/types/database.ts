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
      achievements: {
        Row: {
          created_at: string
          description: string
          icon: string
          id: string
          name: string
          requirement: Json
          reward_item_id: string | null
          slug: string
        }
        Insert: {
          created_at?: string
          description: string
          icon?: string
          id?: string
          name: string
          requirement?: Json
          reward_item_id?: string | null
          slug: string
        }
        Update: {
          created_at?: string
          description?: string
          icon?: string
          id?: string
          name?: string
          requirement?: Json
          reward_item_id?: string | null
          slug?: string
        }
        Relationships: []
      }
      battle_players: {
        Row: {
          attacks_blocked: number
          cooldown_until: string | null
          energy: number
          energy_generated: number
          energy_stored: number
          freeze_immunity_until: string | null
          genuine_mistakes: number
          input_recovery_until: string | null
          match_id: string
          mistake_pressure: number
          pressure_energy_received: number
          pressure_rewards: number
          skills_cast: number
          user_id: string
          version: number
        }
        Insert: {
          attacks_blocked?: number
          cooldown_until?: string | null
          energy?: number
          energy_generated?: number
          energy_stored?: number
          freeze_immunity_until?: string | null
          genuine_mistakes?: number
          input_recovery_until?: string | null
          match_id: string
          mistake_pressure?: number
          pressure_energy_received?: number
          pressure_rewards?: number
          skills_cast?: number
          user_id: string
          version?: number
        }
        Update: {
          attacks_blocked?: number
          cooldown_until?: string | null
          energy?: number
          energy_generated?: number
          energy_stored?: number
          freeze_immunity_until?: string | null
          genuine_mistakes?: number
          input_recovery_until?: string | null
          match_id?: string
          mistake_pressure?: number
          pressure_energy_received?: number
          pressure_rewards?: number
          skills_cast?: number
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "battle_players_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "game_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "battle_players_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_series: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          outcome: string | null
          room_id: string
          rules: Json
          status: string
          winner_id: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          outcome?: string | null
          room_id: string
          rules: Json
          status?: string
          winner_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          outcome?: string | null
          room_id?: string
          rules?: Json
          status?: string
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "battle_series_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "battle_series_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_series_players: {
        Row: {
          rounds_won: number
          series_id: string
          user_id: string
        }
        Insert: {
          rounds_won?: number
          series_id: string
          user_id: string
        }
        Update: {
          rounds_won?: number
          series_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "battle_series_players_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "battle_series"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "battle_series_players_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_posts: {
        Row: {
          achievement_id: string | null
          author_id: string
          body: string
          created_at: string
          deleted_at: string | null
          id: string
          kind: string
          match_id: string | null
        }
        Insert: {
          achievement_id?: string | null
          author_id: string
          body: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          kind?: string
          match_id?: string | null
        }
        Update: {
          achievement_id?: string | null
          author_id?: string
          body?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          kind?: string
          match_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "community_posts_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_posts_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "game_matches"
            referencedColumns: ["id"]
          },
        ]
      }
      competitive_seasons: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          name: string
          reset_factor: number
          reset_target: number
          starts_at: string
          status: string
        }
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          name: string
          reset_factor?: number
          reset_target?: number
          starts_at: string
          status?: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          name?: string
          reset_factor?: number
          reset_target?: number
          starts_at?: string
          status?: string
        }
        Relationships: []
      }
      content_reports: {
        Row: {
          comment_id: string | null
          created_at: string
          id: string
          post_id: string | null
          reason: string
          reported_user_id: string | null
          reporter_id: string
          status: string
        }
        Insert: {
          comment_id?: string | null
          created_at?: string
          id?: string
          post_id?: string | null
          reason: string
          reported_user_id?: string | null
          reporter_id: string
          status?: string
        }
        Update: {
          comment_id?: string | null
          created_at?: string
          id?: string
          post_id?: string | null
          reason?: string
          reported_user_id?: string | null
          reporter_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_reports_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_reported_user_id_fkey"
            columns: ["reported_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cosmetic_items: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          is_default: boolean
          name: string
          preview: Json
          slug: string
          unlock_requirement: Json
        }
        Insert: {
          category: string
          created_at?: string
          description?: string
          id?: string
          is_default?: boolean
          name: string
          preview?: Json
          slug: string
          unlock_requirement?: Json
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          is_default?: boolean
          name?: string
          preview?: Json
          slug?: string
          unlock_requirement?: Json
        }
        Relationships: []
      }
      friend_requests: {
        Row: {
          created_at: string
          id: string
          recipient_id: string
          responded_at: string | null
          sender_id: string
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          recipient_id: string
          responded_at?: string | null
          sender_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          recipient_id?: string
          responded_at?: string | null
          sender_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "friend_requests_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friend_requests_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          created_at: string
          friend_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          friend_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          friend_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "friendships_friend_id_fkey"
            columns: ["friend_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_matches: {
        Row: {
          battle_rules: Json | null
          clues: number[]
          completed_at: string | null
          difficulty: string
          ends_at: string
          id: string
          mode: string
          outcome: string | null
          previous_match_id: string | null
          room_id: string
          round_number: number
          series_id: string | null
          started_at: string
          status: string
          winner_id: string | null
        }
        Insert: {
          battle_rules?: Json | null
          clues: number[]
          completed_at?: string | null
          difficulty: string
          ends_at: string
          id?: string
          mode?: string
          outcome?: string | null
          previous_match_id?: string | null
          room_id: string
          round_number?: number
          series_id?: string | null
          started_at: string
          status?: string
          winner_id?: string | null
        }
        Update: {
          battle_rules?: Json | null
          clues?: number[]
          completed_at?: string | null
          difficulty?: string
          ends_at?: string
          id?: string
          mode?: string
          outcome?: string | null
          previous_match_id?: string | null
          room_id?: string
          round_number?: number
          series_id?: string | null
          started_at?: string
          status?: string
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "game_matches_previous_match_id_fkey"
            columns: ["previous_match_id"]
            isOneToOne: true
            referencedRelation: "game_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_matches_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_matches_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "battle_series"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_matches_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_rooms: {
        Row: {
          code: string
          created_at: string
          current_match_id: string | null
          difficulty: string
          expires_at: string
          host_id: string
          id: string
          mode: string
          ranked: boolean
          status: string
          time_limit: number
        }
        Insert: {
          code: string
          created_at?: string
          current_match_id?: string | null
          difficulty?: string
          expires_at?: string
          host_id: string
          id?: string
          mode?: string
          ranked?: boolean
          status?: string
          time_limit?: number
        }
        Update: {
          code?: string
          created_at?: string
          current_match_id?: string | null
          difficulty?: string
          expires_at?: string
          host_id?: string
          id?: string
          mode?: string
          ranked?: boolean
          status?: string
          time_limit?: number
        }
        Relationships: [
          {
            foreignKeyName: "game_rooms_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_current_match"
            columns: ["current_match_id"]
            isOneToOne: false
            referencedRelation: "game_matches"
            referencedColumns: ["id"]
          },
        ]
      }
      match_events: {
        Row: {
          created_at: string
          kind: string
          match_id: string | null
          payload: Json
          room_id: string
          sequence: number
        }
        Insert: {
          created_at?: string
          kind: string
          match_id?: string | null
          payload?: Json
          room_id: string
          sequence?: never
        }
        Update: {
          created_at?: string
          kind?: string
          match_id?: string | null
          payload?: Json
          room_id?: string
          sequence?: never
        }
        Relationships: [
          {
            foreignKeyName: "match_events_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "game_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_events_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      match_players: {
        Row: {
          completed_at: string | null
          correct_cells: number
          match_id: string
          mistakes: number
          rematch: string
          rematch_requested_at: string | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          correct_cells?: number
          match_id: string
          mistakes?: number
          rematch?: string
          rematch_requested_at?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          correct_cells?: number
          match_id?: string
          mistakes?: number
          rematch?: string
          rematch_requested_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_players_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "game_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_players_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      player_achievements: {
        Row: {
          achievement_id: string
          equipped: boolean
          progress: number
          unlocked_at: string | null
          user_id: string
        }
        Insert: {
          achievement_id: string
          equipped?: boolean
          progress?: number
          unlocked_at?: string | null
          user_id: string
        }
        Update: {
          achievement_id?: string
          equipped?: boolean
          progress?: number
          unlocked_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_achievements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      player_equipped_cosmetics: {
        Row: {
          avatar_id: string | null
          board_skin_id: string | null
          effect_id: string | null
          profile_border_id: string | null
          title_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_id?: string | null
          board_skin_id?: string | null
          effect_id?: string | null
          profile_border_id?: string | null
          title_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_id?: string | null
          board_skin_id?: string | null
          effect_id?: string | null
          profile_border_id?: string | null
          title_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_equipped_cosmetics_avatar_id_fkey"
            columns: ["avatar_id"]
            isOneToOne: false
            referencedRelation: "cosmetic_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_equipped_cosmetics_board_skin_id_fkey"
            columns: ["board_skin_id"]
            isOneToOne: false
            referencedRelation: "cosmetic_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_equipped_cosmetics_effect_id_fkey"
            columns: ["effect_id"]
            isOneToOne: false
            referencedRelation: "cosmetic_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_equipped_cosmetics_profile_border_id_fkey"
            columns: ["profile_border_id"]
            isOneToOne: false
            referencedRelation: "cosmetic_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_equipped_cosmetics_title_id_fkey"
            columns: ["title_id"]
            isOneToOne: false
            referencedRelation: "cosmetic_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_equipped_cosmetics_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      player_inventory: {
        Row: {
          item_id: string
          source: string
          unlocked_at: string
          user_id: string
        }
        Insert: {
          item_id: string
          source?: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          item_id?: string
          source?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_inventory_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "cosmetic_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_inventory_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      player_notifications: {
        Row: {
          action_url: string | null
          body: string
          created_at: string
          id: string
          kind: string
          read_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          action_url?: string | null
          body: string
          created_at?: string
          id?: string
          kind: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          action_url?: string | null
          body?: string
          created_at?: string
          id?: string
          kind?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      player_ratings: {
        Row: {
          best_streak: number
          current_streak: number
          placement_games: number
          provisional_games: number
          rank_tier: string
          ranked_matches: number
          rating: number
          season_peak: number
          shield_losses: number
          shield_tier: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          best_streak?: number
          current_streak?: number
          placement_games?: number
          provisional_games?: number
          rank_tier?: string
          ranked_matches?: number
          rating?: number
          season_peak?: number
          shield_losses?: number
          shield_tier?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          best_streak?: number
          current_streak?: number
          placement_games?: number
          provisional_games?: number
          rank_tier?: string
          ranked_matches?: number
          rating?: number
          season_peak?: number
          shield_losses?: number
          shield_tier?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_ratings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      player_season_results: {
        Row: {
          final_division: number | null
          final_rating: number
          final_tier: string
          peak_rating: number
          season_id: string
          series_played: number
          user_id: string
        }
        Insert: {
          final_division?: number | null
          final_rating: number
          final_tier: string
          peak_rating: number
          season_id: string
          series_played?: number
          user_id: string
        }
        Update: {
          final_division?: number | null
          final_rating?: number
          final_tier?: string
          peak_rating?: number
          season_id?: string
          series_played?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_season_results_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "competitive_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_season_results_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      player_stats: {
        Row: {
          completed_puzzles: number
          draws: number
          losses: number
          total_completion_time: number
          total_matches: number
          total_playtime: number
          user_id: string
          wins: number
        }
        Insert: {
          completed_puzzles?: number
          draws?: number
          losses?: number
          total_completion_time?: number
          total_matches?: number
          total_playtime?: number
          user_id: string
          wins?: number
        }
        Update: {
          completed_puzzles?: number
          draws?: number
          losses?: number
          total_completion_time?: number
          total_matches?: number
          total_playtime?: number
          user_id?: string
          wins?: number
        }
        Relationships: [
          {
            foreignKeyName: "player_stats_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          deleted_at: string | null
          id: string
          post_id: string
        }
        Insert: {
          author_id: string
          body: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          post_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_reactions: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string
          created_at: string
          display_name: string
          hidden_from_public: boolean
          id: string
          privacy_mode: string
          updated_at: string
          username: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string
          created_at?: string
          display_name: string
          hidden_from_public?: boolean
          id: string
          privacy_mode?: string
          updated_at?: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string
          created_at?: string
          display_name?: string
          hidden_from_public?: boolean
          id?: string
          privacy_mode?: string
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      ranked_matches: {
        Row: {
          completed_at: string | null
          created_at: string
          draw: boolean
          game_match_id: string | null
          id: string
          player_one: string
          player_one_delta: number
          player_two: string
          player_two_delta: number
          room_id: string | null
          season_id: string | null
          status: string
          winner_id: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          draw?: boolean
          game_match_id?: string | null
          id?: string
          player_one: string
          player_one_delta?: number
          player_two: string
          player_two_delta?: number
          room_id?: string | null
          season_id?: string | null
          status?: string
          winner_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          draw?: boolean
          game_match_id?: string | null
          id?: string
          player_one?: string
          player_one_delta?: number
          player_two?: string
          player_two_delta?: number
          room_id?: string | null
          season_id?: string | null
          status?: string
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ranked_matches_game_match_id_fkey"
            columns: ["game_match_id"]
            isOneToOne: true
            referencedRelation: "game_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ranked_matches_player_one_fkey"
            columns: ["player_one"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ranked_matches_player_two_fkey"
            columns: ["player_two"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ranked_matches_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ranked_matches_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "competitive_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ranked_matches_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ranked_queue: {
        Row: {
          joined_at: string
          rating: number
          search_window: number
          status: string
          user_id: string
        }
        Insert: {
          joined_at?: string
          rating: number
          search_window?: number
          status?: string
          user_id: string
        }
        Update: {
          joined_at?: string
          rating?: number
          search_window?: number
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ranked_queue_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rating_history: {
        Row: {
          created_at: string
          delta: number
          division: number | null
          id: number
          ranked_match_id: string | null
          rating: number
          season_id: string | null
          series_id: string | null
          tier: string
          user_id: string
        }
        Insert: {
          created_at?: string
          delta: number
          division?: number | null
          id?: never
          ranked_match_id?: string | null
          rating: number
          season_id?: string | null
          series_id?: string | null
          tier: string
          user_id: string
        }
        Update: {
          created_at?: string
          delta?: number
          division?: number | null
          id?: never
          ranked_match_id?: string | null
          rating?: number
          season_id?: string | null
          series_id?: string | null
          tier?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rating_history_ranked_match_id_fkey"
            columns: ["ranked_match_id"]
            isOneToOne: false
            referencedRelation: "ranked_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rating_history_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "competitive_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rating_history_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "battle_series"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rating_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      room_chat_messages: {
        Row: {
          body: string
          client_id: string
          created_at: string
          id: number
          room_id: string
          user_id: string
        }
        Insert: {
          body: string
          client_id: string
          created_at?: string
          id?: never
          room_id: string
          user_id: string
        }
        Update: {
          body?: string
          client_id?: string
          created_at?: string
          id?: never
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_chat_messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_chat_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      room_players: {
        Row: {
          joined_at: string
          last_seen: string
          ready: boolean
          room_id: string
          seat: number
          user_id: string
        }
        Insert: {
          joined_at?: string
          last_seen?: string
          ready?: boolean
          room_id: string
          seat: number
          user_id: string
        }
        Update: {
          joined_at?: string
          last_seen?: string
          ready?: boolean
          room_id?: string
          seat?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_players_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_players_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      skill_effects: {
        Row: {
          consumed_at: string | null
          expires_at: string
          id: string
          keypad: number[] | null
          match_id: string
          region: number | null
          skill: string
          source_id: string
          starts_at: string
          target_id: string
        }
        Insert: {
          consumed_at?: string | null
          expires_at: string
          id?: string
          keypad?: number[] | null
          match_id: string
          region?: number | null
          skill: string
          source_id: string
          starts_at: string
          target_id: string
        }
        Update: {
          consumed_at?: string | null
          expires_at?: string
          id?: string
          keypad?: number[] | null
          match_id?: string
          region?: number | null
          skill?: string
          source_id?: string
          starts_at?: string
          target_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "skill_effects_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "game_matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_effects_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_effects_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      player_ranks: {
        Row: {
          division: number | null
          ladder_position: number | null
          placement_games: number | null
          rating: number | null
          shield_losses: number | null
          tier: string | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_ratings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      cancel_ranked_queue: { Args: never; Returns: Json }
      create_community_post: {
        Args: {
          p_achievement?: string
          p_body: string
          p_kind: string
          p_match?: string
        }
        Returns: {
          achievement_id: string | null
          author_id: string
          body: string
          created_at: string
          deleted_at: string | null
          id: string
          kind: string
          match_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "community_posts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      enter_ranked_queue: { Args: never; Returns: Json }
      equip_cosmetic: {
        Args: { p_item: string }
        Returns: {
          avatar_id: string | null
          board_skin_id: string | null
          effect_id: string | null
          profile_border_id: string | null
          title_id: string | null
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "player_equipped_cosmetics"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      leaderboard_movement: {
        Args: { p_days?: number }
        Returns: {
          position_now: number
          position_then: number
          user_id: string
        }[]
      }
      player_recent_results: {
        Args: { p_limit?: number; p_username: string }
        Returns: {
          played_at: string
          result: string
        }[]
      }
      public_top_players: {
        Args: never
        Returns: {
          rating: number
          username: string
        }[]
      }
      rank_division_for: {
        Args: { p_rating: number; p_tier: string }
        Returns: number
      }
      rank_tier_for: { Args: { p_rating: number }; Returns: string }
      ranked_queue_status: { Args: never; Returns: Json }
      season_climbers: {
        Args: { p_days?: number; p_limit?: number }
        Returns: {
          avatar_url: string
          display_name: string
          gained: number
          username: string
        }[]
      }
      send_friend_request: {
        Args: { p_recipient: string }
        Returns: {
          created_at: string
          id: string
          recipient_id: string
          responded_at: string | null
          sender_id: string
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "friend_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      send_room_chat: {
        Args: { p_action_id: string; p_body: string; p_room: string }
        Returns: Json
      }
      series_stats: {
        Args: { p_series: string }
        Returns: {
          attacks_blocked: number
          attacks_sent: number
          cells_filled: number
          energy_earned: number
          mistakes: number
          rounds_filled: number
          rounds_played: number
          rounds_won: number
          time_to_fill_ms: number
          user_id: string
        }[]
      }
      suduel_command: {
        Args: { p_action_id?: string; p_command: string; p_payload: Json }
        Returns: Json
      }
      suduel_start: {
        Args: {
          p_action: string
          p_actor: string
          p_clues: number[]
          p_room: string
          p_solution: number[]
        }
        Returns: string
      }
      suduel_start_battle: {
        Args: {
          p_action: string
          p_actor: string
          p_puzzles: Json
          p_room: string
        }
        Returns: string
      }
      suduel_username_available: {
        Args: { p_username: string }
        Returns: boolean
      }
      suduel_username_status: { Args: { p_username: string }; Returns: string }
      tier_order: { Args: { p_tier: string }; Returns: number }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
