// Generado desde Supabase (solo el tipo Database, sin helpers).
export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      games: {
        Row: {
          cat: string;
          color: string;
          cover: string;
          id: string;
          long: string;
          playable: boolean;
          position: number;
          short: string;
          title: string;
        };
        Insert: {
          cat: string;
          color: string;
          cover: string;
          id: string;
          long: string;
          playable?: boolean;
          position: number;
          short: string;
          title: string;
        };
        Update: {
          cat?: string;
          color?: string;
          cover?: string;
          id?: string;
          long?: string;
          playable?: boolean;
          position?: number;
          short?: string;
          title?: string;
        };
        Relationships: [];
      };
      scores: {
        Row: {
          created_at: string;
          game_id: string;
          id: number;
          name: string;
          score: number;
        };
        Insert: {
          created_at?: string;
          game_id: string;
          id?: never;
          name: string;
          score: number;
        };
        Update: {
          created_at?: string;
          game_id?: string;
          id?: never;
          name?: string;
          score?: number;
        };
        Relationships: [
          {
            foreignKeyName: "scores_game_id_fkey";
            columns: ["game_id"];
            isOneToOne: false;
            referencedRelation: "games";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scores_game_id_fkey";
            columns: ["game_id"];
            isOneToOne: false;
            referencedRelation: "games_with_stats";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      games_with_stats: {
        Row: {
          best: number | null;
          cat: string | null;
          color: string | null;
          cover: string | null;
          id: string | null;
          long: string | null;
          playable: boolean | null;
          plays: number | null;
          position: number | null;
          short: string | null;
          title: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
