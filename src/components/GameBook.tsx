import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Package, Heart, Sparkles, BookOpen, X, ChevronLeft, ChevronRight } from "lucide-react";
import { InkText } from "./InkText";
import { LoadingQuill } from "./LoadingQuill";
import { DragonAerodynamics } from "./DragonAerodynamics";
import { useDungeonMaster } from "@/hooks/useDungeonMaster";
import { useStoryArt } from "@/hooks/useStoryArt";
import { useGameState } from "@/hooks/useGameState";
import { supabase } from "@/integrations/supabase/client";
import type { StoryType, StoryResponse, StoryEvent } from "@/types/game";

interface GameBookProps {
  storyType: StoryType;
  supabaseUrl: string;
  supabaseAnonKey: string;
  onExit: () => void;
  continueSessionId?: string | null;
}

const storyTitles: Record<StoryType, string> = {
  clockwork_heist: "The Clockwork Heist",
  last_sentinel: "The Last Sentinel",
  whispers_trench: "Whispers of the Trench",
  alchemist_debt: "The Alchemist's Debt",
};

export function GameBook({ storyType, supabaseUrl, supabaseAnonKey, onExit, continueSessionId }: GameBookProps) {
  // Story state
  const [currentNarrative, setCurrentNarrative] = useState("");
  const [choices, setChoices] = useState<string[]>([]);
  const [atmosphere, setAtmosphere] = useState<'lighter' | 'darker' | 'neutral'>('neutral');
  const [isInitializing, setIsInitializing] = useState(true);
  const [currentScene, setCurrentScene] = useState("");
  const lastSceneRef = useRef("");

  // Navigation state
  const [storyHistory, setStoryHistory] = useState<StoryEvent[]>([]);
  const [currentPage, setCurrentPage] = useState(0); // Start at 0, will be set properly on init
  const [totalPages, setTotalPages] = useState(0); // Start at 0, actual pages tracked
  const [isViewingHistory, setIsViewingHistory] = useState(false);

  const { narrativeText, isThinking, fetchDungeonMasterResponse } = useDungeonMaster(supabaseUrl, supabaseAnonKey);
  const { imageUrl, isGenerating, generateIllustration } = useStoryArt(supabaseUrl, supabaseAnonKey);
  const { 
    session, 
    createSession, 
    loadSession,
    updateSession, 
    saveStoryEvent, 
    getStoryHistory,
    getStoryPage,
    getContext 
  } = useGameState(supabaseUrl, supabaseAnonKey);

  // Helper to parse AI response
  const parseAIResponse = (text: string): StoryResponse | null => {
    try {
      console.log("[GameBook] Parsing AI response, length:", text.length);
      
      // Step 1: Strip out <think>...</think> content from K2 Think V2
      let cleanedText = text;
      const thinkTagRegex = /<think>[\s\S]*?<\/think>/g;
      cleanedText = cleanedText.replace(thinkTagRegex, '');
      
      // Step 2: Extract JSON - find the last complete JSON object
      const jsonMatches = cleanedText.match(/\{(?:[^{}]|(\{(?:[^{}]|(\{[^{}]*\}))*\}))*\}/g);
      
      if (jsonMatches && jsonMatches.length > 0) {
        for (let i = jsonMatches.length - 1; i >= 0; i--) {
          try {
            const parsed = JSON.parse(jsonMatches[i]);
            
            if (parsed.narrative && parsed.choices) {
              console.log("[GameBook] Successfully parsed JSON response");
              return {
                narrative: parsed.narrative || "",
                choices: Array.isArray(parsed.choices) ? parsed.choices : ["Continue"],
                atmosphereChange: parsed.atmosphereChange || 'neutral',
                inventoryUpdate: parsed.inventoryUpdate || [],
                moralShift: parsed.moralShift || 0
              };
            }
          } catch (e) {
            continue;
          }
        }
      }
      
      console.warn("[GameBook] Could not find valid JSON in response, using fallback");
      return {
        narrative: cleanedText.trim() || "The story continues...",
        choices: ["Continue the story", "Look around", "Think about your options"],
        atmosphereChange: 'neutral'
      };
    } catch {
      return {
        narrative: text,
        choices: ["Continue the story", "Look around", "Think about your options"],
        atmosphereChange: 'neutral'
      };
    }
  };

  // Initialize game session
  useEffect(() => {
    const init = async () => {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        console.error('[GameBook] User not authenticated:', authError);
        setIsInitializing(false);
        return;
      }

      let gameSession;

      // Load existing session or create new one
      if (continueSessionId) {
        console.log('[GameBook] Loading existing session:', continueSessionId);
        const loaded = await loadSession(continueSessionId);
        
        if (loaded) {
          // Load story history
          const history = await getStoryHistory(continueSessionId);
          console.log('[GameBook] Loaded history:', history.length, 'pages');
          
          if (history.length > 0) {
            setStoryHistory(history);
            setTotalPages(history.length);
            setCurrentPage(history.length);
            
            // Display the last page
            const lastEvent = history[history.length - 1];
            if (lastEvent.full_response_json) {
              setCurrentNarrative(lastEvent.full_response_json.narrative);
              setChoices(lastEvent.full_response_json.choices || []);
              setAtmosphere(lastEvent.full_response_json.atmosphereChange || 'neutral');
            }
            
            // Set illustration if available
            if (lastEvent.illustration_url) {
              setCurrentScene(lastEvent.illustration_url);
              setImageUrl(lastEvent.illustration_url); // Also set imageUrl for display
            }
          }
        }
      } else {
        console.log('[GameBook] Creating new session for:', storyType);
        gameSession = await createSession(storyType);
        
        if (gameSession) {
          console.log('[GameBook] Starting first story beat');
          await fetchDungeonMasterResponse("Begin the story.", getContext());
        }
      }

      setIsInitializing(false);
    };

    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storyType, continueSessionId]);

  // Update narrative when AI responds
  useEffect(() => {
    if (narrativeText && !isThinking) {
      const parsed = parseAIResponse(narrativeText);
      
      if (parsed) {
        setCurrentNarrative(parsed.narrative);
        setChoices(parsed.choices);
        
        const newAtmosphere = parsed.atmosphereChange || 'neutral';
        setAtmosphere(newAtmosphere);

        // Detect scene change for illustration
        const sceneKeywords = ['enter', 'arrive', 'reach', 'see', 'discover', 'find', 'encounter'];
        const hasSceneChange = sceneKeywords.some(keyword => 
          parsed.narrative.toLowerCase().includes(keyword)
        );

        const newSceneSignature = `${parsed.narrative.substring(0, 100)}_${newAtmosphere}`;
        const sceneChanged = hasSceneChange && newSceneSignature !== lastSceneRef.current;
        
        if (sceneChanged && session) {
          lastSceneRef.current = newSceneSignature;
          setCurrentScene(newSceneSignature);
          
          generateIllustration({
            sceneDescription: parsed.narrative.substring(0, 200),
            storyTheme: storyType,
            atmosphere: newAtmosphere
          });
        }

        // Save this page
        if (session) {
          const nextPage = storyHistory.length + 1; // Use history length, not totalPages
          console.log(`[GameBook] Saving page ${nextPage}`);
          
          saveStoryEvent(
            session.id,
            nextPage,
            parsed,
            null, // No choice yet
            sceneChanged ? imageUrl : storyHistory[storyHistory.length - 1]?.illustration_url || null,
            {
              inventory: session.inventory,
              stats: session.stats,
              moral_alignment: session.moral_alignment,
              chapter: session.current_chapter
            }
          ).then(async (success) => {
            if (success) {
              // Reload history
              const history = await getStoryHistory(session.id);
              console.log(`[GameBook] Reloaded history: ${history.length} pages`);
              setStoryHistory(history);
              setTotalPages(history.length);
              setCurrentPage(history.length);
            }
          });
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [narrativeText, isThinking]);

  // Handle player choice
  const handleChoice = async (choice: string) => {
    if (!session || isThinking || isViewingHistory) return;

    console.log("[GameBook] Player chose:", choice);

    // Update the last page with the selected choice
    if (storyHistory.length > 0) {
      const lastPage = storyHistory[storyHistory.length - 1];
      if (lastPage) {
        await supabase
          .from('story_events')
          .update({ choice_selected: choice })
          .eq('id', lastPage.id);
      }
    }

    // Update context with choice
    const context = getContext();
    const updatedContext = {
      ...context,
      lastChoice: choice
    };

    // Update session if there are inventory or moral changes from last response
    if (session) {
      const lastResponse = parseAIResponse(narrativeText);
      if (lastResponse) {
        const updates: Record<string, unknown> = {
          last_story_beat: choice
        };

        if (lastResponse.inventoryUpdate && lastResponse.inventoryUpdate.length > 0) {
          updates.inventory = [...session.inventory, ...lastResponse.inventoryUpdate];
        }

        if (lastResponse.moralShift) {
          const newAlignment = Math.max(-100, Math.min(100, session.moral_alignment + lastResponse.moralShift));
          updates.moral_alignment = newAlignment;
        }

        await updateSession(updates);
      }
    }

    // Fetch next story beat
    await fetchDungeonMasterResponse(choice, updatedContext);
  };

  // Navigate to a specific page
  const navigateToPage = async (pageNumber: number) => {
    if (!session || pageNumber < 1 || pageNumber > totalPages) return;

    const page = await getStoryPage(session.id, pageNumber);
    if (page && page.full_response_json) {
      setCurrentNarrative(page.full_response_json.narrative);
      setChoices(page.full_response_json.choices || []);
      setAtmosphere(page.full_response_json.atmosphereChange || 'neutral');
      setCurrentPage(pageNumber);
      setIsViewingHistory(pageNumber < totalPages);
      
      // Set both currentScene and imageUrl for display
      if (page.illustration_url) {
        setCurrentScene(page.illustration_url);
        setImageUrl(page.illustration_url);
      }
    } else {
      console.error(`[GameBook] Failed to load page ${pageNumber}`);
    }
  };

  // Navigation handlers
  const handlePreviousPage = () => {
    if (currentPage > 1) {
      navigateToPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      navigateToPage(currentPage + 1);
    }
  };

  // Calculate darkness overlay
  const darknessOpacity = atmosphere === 'darker' ? 0.3 : atmosphere === 'lighter' ? 0 : 0.1;

  if (isInitializing) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[hsl(var(--parchment-base))]">
        <LoadingQuill />
      </div>
    );
  }

  // Get selected choice for history view
  const selectedChoice = isViewingHistory && storyHistory[currentPage - 1]
    ? storyHistory[currentPage - 1].choice_selected
    : null;

  return (
    <div className="w-full h-full relative overflow-hidden bg-[hsl(var(--parchment-base))]">

      {/* Darkness overlay */}
      <motion.div
        className="absolute inset-0 bg-[hsl(var(--shadow-purple))] pointer-events-none z-10"
        animate={{ opacity: darknessOpacity }}
        transition={{ duration: 1 }}
      />

      {/* Ink stains */}
      <AnimatePresence>
        {atmosphere === 'darker' && (
          <>
            <motion.div
              className="absolute top-0 left-0 w-64 h-64 bg-[hsl(var(--ink-black))] rounded-full blur-3xl opacity-20 pointer-events-none z-10"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 0.2 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ duration: 2 }}
            />
            <motion.div
              className="absolute bottom-0 right-0 w-96 h-96 bg-[hsl(var(--blood-red))] rounded-full blur-3xl opacity-10 pointer-events-none z-10"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 0.1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ duration: 2, delay: 0.5 }}
            />
          </>
        )}
      </AnimatePresence>

      {/* Page texture */}
      <div className="absolute inset-0 opacity-5 pointer-events-none"
        style={{
          backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 2px, hsl(var(--ink-faded)) 2px, hsl(var(--ink-faded)) 3px)`
        }}
      />

      {/* Book spread container */}
      <div className="relative z-20 w-full h-full flex flex-col lg:flex-row overflow-hidden">
        {/* Left page - Illustration & stats */}
        <div className="w-full lg:w-1/2 h-1/2 lg:h-full p-4 md:p-6 lg:p-8 flex flex-col border-b-2 lg:border-b-0 lg:border-r-2 border-[hsl(var(--border))] overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-[hsl(var(--border))] scrollbar-track-transparent">
          {/* Header */}
          <div className="flex-shrink-0 flex items-center justify-center mb-4">
            <h2 className="font-decorative text-2xl md:text-3xl lg:text-4xl text-[hsl(var(--ink-black))] text-center">
              {storyTitles[storyType]}
            </h2>
          </div>

          {/* Illustration */}
          <div className="flex-shrink-0 flex items-center justify-center mb-4">
            <motion.div
              className="relative w-full max-w-md aspect-[3/4] rounded-lg overflow-hidden border-2 border-[hsl(var(--border))] bg-[hsl(var(--parchment-aged))]"
              style={{
                boxShadow: "inset 0 2px 8px hsl(var(--shadow-book) / 0.2)"
              }}
              layout
            >
              {isGenerating ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                  <LoadingQuill />
                  <p className="font-serif text-sm text-[hsl(var(--ink-sepia))]">
                    Illuminating the manuscript...
                  </p>
                </div>
              ) : imageUrl ? (
                <img
                  src={imageUrl}
                  alt="Story illustration"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <p className="font-serif text-sm text-[hsl(var(--ink-faded))] italic">
                    The scene awaits illumination...
                  </p>
                </div>
              )}
            </motion.div>
          </div>

          {/* Stats Panel */}
          {session && (
            <div className="flex-shrink-0 bg-[hsl(var(--card))] rounded-lg p-4 border-2 border-[hsl(var(--border))] space-y-3 mb-4">
              <div className="flex items-center gap-2 text-sm text-[hsl(var(--foreground))] font-serif">
                <BookOpen className="w-4 h-4 text-[hsl(var(--ink-sepia))]" />
                <span>Chapter: {session.current_chapter}</span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-[hsl(var(--foreground))] font-serif">
                  <Heart className="w-4 h-4 text-[hsl(var(--blood-red))]" />
                  <span>Moral Alignment:</span>
                </div>
                <div className="w-full h-2 bg-[hsl(var(--parchment-dark))] rounded-full overflow-hidden">
                  <motion.div
                    className="h-full"
                    style={{
                      width: `${((session.moral_alignment + 100) / 200) * 100}%`,
                      background: session.moral_alignment > 0 
                        ? 'linear-gradient(90deg, hsl(var(--gold-bright)), hsl(var(--gold-deep)))'
                        : 'linear-gradient(90deg, hsl(var(--blood-red)), hsl(var(--shadow-purple)))'
                    }}
                    initial={{ width: 0 }}
                    animate={{ width: `${((session.moral_alignment + 100) / 200) * 100}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[hsl(var(--border))]">
                <div className="flex items-center gap-2 text-sm text-[hsl(var(--foreground))] font-serif mb-2">
                  <Package className="w-4 h-4 text-[hsl(var(--ink-sepia))]" />
                  <span>Inventory:</span>
                </div>
                {session.inventory.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {session.inventory.map((item, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-[hsl(var(--parchment-aged))] border border-[hsl(var(--border))] rounded text-xs font-serif text-[hsl(var(--ink-sepia))]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[hsl(var(--ink-faded))] font-serif italic text-sm">No items yet</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right page - Story & choices */}
        <div className="w-full lg:w-1/2 h-1/2 lg:h-full flex flex-col overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-[hsl(var(--border))] scrollbar-track-transparent">
          {/* Controls Bar - Fixed at top of right panel */}
          <div className="flex-shrink-0 sticky top-0 z-30 bg-[hsl(var(--parchment-base))] border-b-2 border-[hsl(var(--border))] px-4 py-3 flex items-center justify-between shadow-sm">
            {/* Page Navigation */}
            {totalPages > 1 && currentPage > 0 ? (
              <div className="flex items-center gap-2 bg-[hsl(var(--card))] px-3 py-1.5 rounded-full border border-[hsl(var(--border))]">
                <button
                  onClick={handlePreviousPage}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-full hover:bg-[hsl(var(--muted))] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Previous Page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                
                <span className="font-serif text-xs whitespace-nowrap px-2">
                  Page {currentPage} of {totalPages}
                </span>
                
                <button
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages}
                  className="p-1.5 rounded-full hover:bg-[hsl(var(--muted))] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Next Page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div></div>
            )}

            {/* Close Book Button */}
            <button
              onClick={onExit}
              className="p-2 bg-[hsl(var(--leather-brown))] hover:bg-[hsl(var(--leather-dark))] text-[hsl(var(--gold-bright))] rounded-full shadow-lg transition-all hover:scale-105 border border-[hsl(var(--gold-deep))]"
              title="Close Book"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Story text */}
          <div className="flex-1 mb-6 lg:mb-8 px-4 md:px-6 lg:px-8 pt-4">
            {isThinking ? (
              <LoadingQuill />
            ) : (
              <InkText text={currentNarrative || narrativeText} isStreaming={isThinking} />
            )}
          </div>

          {/* Choices */}
          {!isThinking && choices.length > 0 && (
            <div className="space-y-3 px-4 md:px-6 lg:px-8 pb-4">
              <div className="h-px bg-[hsl(var(--border))] mb-4" />
              <p className="font-handwritten text-sm text-[hsl(var(--ink-faded))] mb-3">
                {isViewingHistory ? "You chose:" : "What do you do?"}
              </p>
              {choices.map((choice, index) => {
                const isSelected = isViewingHistory && choice === selectedChoice;
                const isDisabled = isViewingHistory;
                
                return (
                  <motion.button
                    key={index}
                    onClick={() => !isDisabled && handleChoice(choice)}
                    disabled={isDisabled}
                    className={`w-full p-3 md:p-4 rounded-lg text-left font-serif text-sm md:text-base border-2 transition-all ${
                      isSelected
                        ? 'bg-[hsl(var(--muted))] border-[hsl(var(--leather-brown))] text-[hsl(var(--leather-brown))] shadow-md'
                        : isDisabled
                        ? 'bg-[hsl(var(--parchment-dark))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))] opacity-50 cursor-not-allowed'
                        : 'bg-[hsl(var(--card))] border-[hsl(var(--border))] text-[hsl(var(--card-foreground))] hover:border-[hsl(var(--leather-brown))] hover:bg-[hsl(var(--parchment-aged))] hover:shadow-md'
                    }`}
                    whileHover={!isDisabled ? { scale: 1.01, x: 5 } : {}}
                    whileTap={!isDisabled ? { scale: 0.99 } : {}}
                  >
                    <div className="flex items-center gap-2">
                      {isSelected && <Sparkles className="w-4 h-4 flex-shrink-0" />}
                      <span>{choice}</span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}

          {/* Dragon Aerodynamics Easter Egg */}
          <DragonAerodynamics />
        </div>
      </div>
    </div>
  );
}
