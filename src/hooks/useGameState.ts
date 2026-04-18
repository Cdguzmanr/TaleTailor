import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import type { StoryType, GameSession, StoryContext } from "@/types/game";

export function useGameState(supabaseUrl: string, supabaseAnonKey: string) {
  const [session, setSession] = useState<GameSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  const createSession = async (storyType: StoryType): Promise<GameSession | null> => {
    setLoading(true);
    setError(null);

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error("User not authenticated");
      }

      const { data, error: insertError } = await supabase
        .from('game_sessions')
        .insert({
          user_id: user.id,
          story_type: storyType,
          current_chapter: 1,
          inventory: [],
          stats: {},
          moral_alignment: 0,
          last_story_beat: null
        })
        .select()
        .single();

      if (insertError) throw insertError;

      setSession(data);
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create session");
      console.error("[useGameState] Create session error:", err);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const updateSession = async (updates: Partial<GameSession>) => {
    if (!session) return;

    setLoading(true);
    setError(null);

    try {
      const { data, error: updateError } = await supabase
        .from('game_sessions')
        .update(updates)
        .eq('id', session.id)
        .select()
        .single();

      if (updateError) throw updateError;

      setSession(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update session");
    } finally {
      setLoading(false);
    }
  };

  const saveStoryEvent = async (sessionId: string, eventText: string, playerChoice: string | null, illustrationUrl: string | null) => {
    try {
      const { error: insertError } = await supabase
        .from('story_events')
        .insert({
          session_id: sessionId,
          event_text: eventText,
          player_choice: playerChoice,
          illustration_url: illustrationUrl
        });

      if (insertError) {
        console.error("Failed to save story event:", insertError);
      }
    } catch (err) {
      console.error("Failed to save story event:", err);
    }
  };

  const getContext = (): StoryContext => {
    if (!session) {
      return {
        chapter: 1,
        inventory: [],
        stats: {},
        moralAlignment: 0,
        lastChoice: ""
      };
    }

    return {
      chapter: session.current_chapter,
      inventory: session.inventory,
      stats: session.stats,
      moralAlignment: session.moral_alignment,
      lastChoice: session.last_story_beat || ""
    };
  };

  return {
    session,
    loading,
    error,
    createSession,
    updateSession,
    saveStoryEvent,
    getContext
  };
}
