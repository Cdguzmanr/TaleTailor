import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import type { StoryType, GameSession, StoryContext, StoryResponse, StoryEvent, SavedGame } from "@/types/game";

export function useGameState(supabaseUrl: string, supabaseAnonKey: string) {
  const [session, setSession] = useState<GameSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  // Check if user has a saved game for this story type
  const getSavedGame = async (storyType: StoryType): Promise<SavedGame | null> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      // Get the most recent session for this story type
      const { data: sessions, error: sessionError } = await supabase
        .from('game_sessions')
        .select('*')
        .eq('user_id', user.id)
        .eq('story_type', storyType)
        .order('updated_at', { ascending: false })
        .limit(1);

      if (sessionError || !sessions || sessions.length === 0) {
        return null;
      }

      const session = sessions[0] as GameSession;

      // Get the last page number
      const { data: events, error: eventsError } = await supabase
        .from('story_events')
        .select('page_number')
        .eq('session_id', session.id)
        .order('page_number', { ascending: false })
        .limit(1);

      if (eventsError) {
        console.error('[useGameState] Error fetching events:', eventsError);
        return null;
      }

      const lastPage = events && events.length > 0 && events[0].page_number 
        ? events[0].page_number 
        : 0;

      // Only return saved game if there are pages
      if (lastPage === 0) {
        console.log('[useGameState] Session has no pages, skipping:', session.id);
        return null;
      }

      console.log('[useGameState] Found saved game:', storyType, 'Page:', lastPage);

      return {
        session,
        lastPage,
        lastUpdate: session.updated_at || new Date().toISOString()
      };
    } catch (err) {
      console.error('[useGameState] Error checking saved game:', err);
      return null;
    }
  };

  // Load an existing session
  const loadSession = async (sessionId: string): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from('game_sessions')
        .select('*')
        .eq('id', sessionId)
        .single();

      if (fetchError) throw fetchError;

      setSession(data as GameSession);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load session");
      console.error("[useGameState] Load session error:", err);
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Create a new session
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

      setSession(data as GameSession);
      return data as GameSession;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create session");
      console.error("[useGameState] Create session error:", err);
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Update session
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

      setSession(data as GameSession);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update session");
    } finally {
      setLoading(false);
    }
  };

  // Save a story event with full context
  const saveStoryEvent = async (
    sessionId: string,
    pageNumber: number,
    fullResponse: StoryResponse,
    choiceSelected: string | null,
    illustrationUrl: string | null,
    gameStats: Record<string, unknown>
  ) => {
    try {
      console.log(`[useGameState] Saving page ${pageNumber} for session ${sessionId}`);
      
      const { data, error: insertError } = await supabase
        .from('story_events')
        .insert({
          session_id: sessionId,
          page_number: pageNumber,
          event_text: fullResponse.narrative,
          full_response_json: fullResponse as unknown as Record<string, unknown>,
          choices_available: fullResponse.choices,
          choice_selected: choiceSelected,
          illustration_url: illustrationUrl,
          game_stats: gameStats,
          player_choice: choiceSelected // Keep for backwards compatibility
        })
        .select()
        .single();

      if (insertError) {
        console.error("[useGameState] Failed to save story event:", insertError);
        return false;
      } else {
        console.log(`[useGameState] Successfully saved page ${pageNumber}:`, data);
        return true;
      }
    } catch (err) {
      console.error("[useGameState] Failed to save story event:", err);
      return false;
    }
  };

  // Get story history for navigation
  const getStoryHistory = async (sessionId: string): Promise<StoryEvent[]> => {
    try {
      const { data, error: fetchError } = await supabase
        .from('story_events')
        .select('*')
        .eq('session_id', sessionId)
        .order('page_number', { ascending: true });

      if (fetchError) {
        console.error("[useGameState] Failed to fetch history:", fetchError);
        return [];
      }

      return (data as StoryEvent[]) || [];
    } catch (err) {
      console.error("[useGameState] Failed to fetch history:", err);
      return [];
    }
  };

  // Get a specific page
  const getStoryPage = async (sessionId: string, pageNumber: number): Promise<StoryEvent | null> => {
    try {
      console.log(`[useGameState] Fetching page ${pageNumber} for session ${sessionId}`);
      const { data, error: fetchError } = await supabase
        .from('story_events')
        .select('*')
        .eq('session_id', sessionId)
        .eq('page_number', pageNumber)
        .maybeSingle(); // Use maybeSingle() instead of single() to handle 0 rows

      if (fetchError) {
        console.error("[useGameState] Failed to fetch page:", {
          error: fetchError,
          message: fetchError.message,
          code: fetchError.code,
          details: fetchError.details,
          sessionId,
          pageNumber
        });
        return null;
      }

      if (!data) {
        console.warn(`[useGameState] No data found for page ${pageNumber}`);
        return null;
      }

      console.log(`[useGameState] Successfully fetched page ${pageNumber}:`, data);
      return data as StoryEvent | null;
    } catch (err) {
      console.error("[useGameState] Failed to fetch page (exception):", err);
      return null;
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
    loadSession,
    updateSession,
    saveStoryEvent,
    getStoryHistory,
    getStoryPage,
    getSavedGame,
    getContext
  };
}
