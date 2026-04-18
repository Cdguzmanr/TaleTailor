import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Package, Heart, Sparkles, BookOpen, X } from "lucide-react";
import { InkText } from "./InkText";
import { LoadingQuill } from "./LoadingQuill";
import { DragonAerodynamics } from "./DragonAerodynamics";
import { useDungeonMaster } from "@/hooks/useDungeonMaster";
import { useStoryArt } from "@/hooks/useStoryArt";
import { useGameState } from "@/hooks/useGameState";
import { supabase } from "@/integrations/supabase/client";
import type { StoryType, StoryResponse } from "@/types/game";

interface GameBookProps {
  storyType: StoryType;
  supabaseUrl: string;
  supabaseAnonKey: string;
  onExit: () => void;
}

const storyTitles: Record<StoryType, string> = {
  clockwork_heist: "The Clockwork Heist",
  last_sentinel: "The Last Sentinel",
  whispers_trench: "Whispers of the Trench",
  alchemist_debt: "The Alchemist's Debt",
};

export function GameBook({ storyType, supabaseUrl, supabaseAnonKey, onExit }: GameBookProps) {
  const [currentNarrative, setCurrentNarrative] = useState("");
  const [choices, setChoices] = useState<string[]>([]);
  const [atmosphere, setAtmosphere] = useState<'lighter' | 'darker' | 'neutral'>('neutral');
  const [isInitializing, setIsInitializing] = useState(true);
  const [currentScene, setCurrentScene] = useState("");
  const lastSceneRef = useRef("");

  const { narrativeText, isThinking, fetchDungeonMasterResponse } = useDungeonMaster(supabaseUrl, supabaseAnonKey);
  const { imageUrl, isGenerating, generateIllustration } = useStoryArt(supabaseUrl, supabaseAnonKey);
  const { session, createSession, updateSession, saveStoryEvent, getContext } = useGameState(supabaseUrl, supabaseAnonKey);

  // Helper to parse AI response
  const parseAIResponse = (text: string): StoryResponse | null => {
    try {
      console.log("[GameBook] Parsing AI response, length:", text.length);
      
      // Step 1: Strip out <think>...</think> content from K2 Think V2
      let cleanedText = text;
      const thinkTagRegex = /<think>[\s\S]*?<\/think>/g;
      cleanedText = cleanedText.replace(thinkTagRegex, '');
      
      // Step 2: Extract JSON - find the last complete JSON object
      // This handles cases where there might be text before the JSON
      const jsonMatches = cleanedText.match(/\{(?:[^{}]|(\{(?:[^{}]|(\{[^{}]*\}))*\}))*\}/g);
      
      if (jsonMatches && jsonMatches.length > 0) {
        // Try parsing from the last match backwards (most likely to be complete)
        for (let i = jsonMatches.length - 1; i >= 0; i--) {
          try {
            const parsed = JSON.parse(jsonMatches[i]);
            
            // Validate it has the expected structure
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
            // Try next match
            continue;
          }
        }
      }
      
      console.warn("[GameBook] Could not find valid JSON in response, using fallback");
      // Fallback: treat entire text as narrative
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
      // Ensure user is authenticated before creating session
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        console.error('[GameBook] User not authenticated:', authError);
        setIsInitializing(false);
        return;
      }
      
      console.log('[GameBook] User authenticated:', user.id);
      
      const newSession = await createSession(storyType);
      if (!newSession) {
        console.error('[GameBook] Failed to create session');
        setIsInitializing(false);
        return;
      }
      
      console.log('[GameBook] Session created:', newSession.id);
      
      // Generate opening narrative
      const openingText = await fetchDungeonMasterResponse(
        "Begin this story with an engaging opening scene. Set the atmosphere and present the protagonist with their first meaningful choice.",
        {
          chapter: 1,
          inventory: [],
          stats: {},
          moralAlignment: 0,
          lastChoice: ""
        },
        storyType
      );
      
      if (openingText) {
        const parsed = parseAIResponse(openingText);
        if (parsed) {
          setCurrentNarrative(parsed.narrative);
          setChoices(parsed.choices);
          setCurrentScene(parsed.narrative.substring(0, 100));
          lastSceneRef.current = parsed.narrative.substring(0, 100);
          
          // Generate opening illustration
          await generateIllustration({
            sceneDescription: parsed.narrative.substring(0, 200),
            storyTheme: storyType,
            atmosphere: 'neutral'
          });
          
          // Save opening event
          if (newSession) {
            await saveStoryEvent(newSession.id, parsed.narrative, null, imageUrl);
          }
        }
      }
      
      setIsInitializing(false);
    };
    
    init();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storyType]);

  // Handle player choice
  const handleChoice = async (choice: string) => {
    const context = getContext();
    context.lastChoice = choice;
    
    // Get AI response
    const response = await fetchDungeonMasterResponse(choice, context, storyType);
    
    if (response) {
      const parsed = parseAIResponse(response);
      if (parsed) {
        setCurrentNarrative(parsed.narrative);
        setChoices(parsed.choices);
        
        const newAtmosphere = parsed.atmosphereChange;
        setAtmosphere(newAtmosphere);
        
        // Determine if scene changed (location/setting change)
        const newSceneSignature = parsed.narrative.substring(0, 100);
        const sceneChanged = !lastSceneRef.current || 
          (parsed.narrative.toLowerCase().includes("you arrive") ||
           parsed.narrative.toLowerCase().includes("you enter") ||
           parsed.narrative.toLowerCase().includes("you find yourself") ||
           parsed.narrative.toLowerCase().includes("you move to") ||
           parsed.narrative.toLowerCase().includes("you reach") ||
           parsed.narrative.toLowerCase().includes("the scene changes") ||
           parsed.narrative.toLowerCase().includes("you travel") ||
           Math.abs(newSceneSignature.length - lastSceneRef.current.length) > 50);
        
        // Update session
        if (session) {
          const updates: Partial<typeof session> = {
            moral_alignment: session.moral_alignment + (parsed.moralShift || 0),
            last_story_beat: parsed.narrative
          };
          
          if (parsed.inventoryUpdate && parsed.inventoryUpdate.length > 0) {
            updates.inventory = [...session.inventory, ...parsed.inventoryUpdate];
          }
          
          await updateSession(updates);
        }
        
        // Only generate new illustration on scene change
        if (sceneChanged && session) {
          lastSceneRef.current = newSceneSignature;
          setCurrentScene(newSceneSignature);
          
          await generateIllustration({
            sceneDescription: parsed.narrative.substring(0, 200),
            storyTheme: storyType,
            atmosphere: newAtmosphere
          });
        }
        
        // Save event
        if (session) {
          await saveStoryEvent(session.id, parsed.narrative, choice, sceneChanged ? imageUrl : null);
        }
      }
    }
  };

  // Calculate darkness overlay based on moral choices
  const darknessOpacity = atmosphere === 'darker' ? 0.3 : atmosphere === 'lighter' ? 0 : 0.1;

  if (isInitializing) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[hsl(var(--parchment-base))]">
        <LoadingQuill />
      </div>
    );
  }

  return (
    <div className="w-full h-full relative overflow-hidden bg-[hsl(var(--parchment-base))]">
      {/* Close Book Button */}
      <button
        onClick={onExit}
        className="absolute top-4 right-4 z-50 p-3 bg-[hsl(var(--leather-brown))] hover:bg-[hsl(var(--leather-dark))] text-[hsl(var(--gold-bright))] rounded-full shadow-2xl transition-all hover:scale-110 border-2 border-[hsl(var(--gold-deep))]"
        title="Close Book"
      >
        <X className="w-6 h-6" />
      </button>
      {/* Darkness overlay for evil choices */}
      <motion.div
        className="absolute inset-0 bg-[hsl(var(--shadow-purple))] pointer-events-none z-10"
        animate={{ opacity: darknessOpacity }}
        transition={{ duration: 1 }}
      />

      {/* Ink stains on edges (appear with dark choices) */}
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

      {/* Book spread container - Responsive with independent scrolling */}
      <div className="relative z-20 w-full h-full flex flex-col lg:flex-row overflow-hidden">
        {/* Left page - Illustration & margins - INDEPENDENTLY SCROLLABLE */}
        <div className="w-full lg:w-1/2 h-1/2 lg:h-full p-4 md:p-6 lg:p-8 flex flex-col border-b-2 lg:border-b-0 lg:border-r-2 border-[hsl(var(--border))] overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-[hsl(var(--border))] scrollbar-track-transparent">
          {/* Header with story title */}
          <div className="flex-shrink-0 flex items-center justify-center mb-4">
            <h2 className="font-decorative text-2xl md:text-3xl lg:text-4xl text-[hsl(var(--ink-black))] text-center">
              {storyTitles[storyType]}
            </h2>
          </div>

          {/* Illustration - FULL SIZE */}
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
                  <motion.div
                    className="w-12 h-12 border-4 border-[hsl(var(--ink-sepia))] border-t-transparent rounded-full"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  />
                  <p className="text-[hsl(var(--ink-faded))] font-serif text-sm">Crafting illustration...</p>
                </div>
              ) : imageUrl ? (
                <motion.img
                  key={imageUrl}
                  src={imageUrl}
                  alt="Story illustration"
                  className="w-full h-full object-cover"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.6 }}
                  crossOrigin="anonymous"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-[hsl(var(--ink-faded))] font-serif italic text-center p-4">
                  Illustration will appear on scene changes...
                </div>
              )}
            </motion.div>
          </div>

          {/* Margin UI - Stats & Inventory */}
          {session && (
            <div className="flex-shrink-0 bg-[hsl(var(--card))] rounded-lg p-4 border-2 border-[hsl(var(--border))] space-y-3 mb-4">
              <div className="flex items-center gap-2 text-[hsl(var(--ink-black))]">
                <BookOpen className="w-5 h-5 text-[hsl(var(--accent))]" />
                <span className="font-serif font-semibold">Chapter {session.current_chapter}</span>
              </div>
              
              <div className="flex items-center gap-2 text-[hsl(var(--ink-black))]">
                <Sparkles className="w-5 h-5 text-[hsl(var(--accent))]" />
                <span className="font-serif">
                  Alignment: <span className={`font-semibold ${
                    session.moral_alignment > 20 ? 'text-blue-600' :
                    session.moral_alignment < -20 ? 'text-red-600' :
                    'text-gray-600'
                  }`}>
                    {session.moral_alignment > 20 ? "Light" : session.moral_alignment < -20 ? "Dark" : "Neutral"}
                  </span>
                </span>
              </div>
              
              <div className="border-t border-[hsl(var(--border))] pt-3">
                <div className="flex items-center gap-2 mb-2 text-[hsl(var(--ink-black))]">
                  <Package className="w-5 h-5 text-[hsl(var(--accent))]" />
                  <span className="font-serif font-semibold">Inventory ({session.inventory.length})</span>
                </div>
                {session.inventory.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {session.inventory.map((item, i) => (
                      <span
                        key={i}
                        className="px-3 py-1 bg-[hsl(var(--muted))] text-[hsl(var(--ink-sepia))] rounded-full text-sm font-serif border border-[hsl(var(--border))]"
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

        {/* Right page - Story text & choices - INDEPENDENTLY SCROLLABLE */}
        <div className="w-full lg:w-1/2 h-1/2 lg:h-full p-4 md:p-6 lg:p-8 flex flex-col overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-[hsl(var(--border))] scrollbar-track-transparent">
          {/* Story text */}
          <div className="flex-1 mb-6 lg:mb-8">
            {isThinking ? (
              <LoadingQuill />
            ) : (
              <InkText text={currentNarrative || narrativeText} isStreaming={isThinking} />
            )}
          </div>

          {/* Choices */}
          {!isThinking && choices.length > 0 && (
            <div className="space-y-3">
              <div className="h-px bg-[hsl(var(--border))] mb-4" />
              <p className="font-handwritten text-sm text-[hsl(var(--ink-faded))] mb-3">
                What do you do?
              </p>
              {choices.map((choice, index) => (
                <motion.button
                  key={index}
                  onClick={() => handleChoice(choice)}
                  className="w-full text-left p-4 rounded-lg border-2 border-[hsl(var(--border))] bg-[hsl(var(--card))] hover:bg-[hsl(var(--muted))] hover:border-[hsl(var(--accent))] transition-all group"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  whileHover={{ x: 4 }}
                >
                  <span className="font-serif text-[hsl(var(--ink-black))] group-hover:text-[hsl(var(--accent-foreground))]">
                    {choice}
                  </span>
                </motion.button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Dragon Aerodynamics - Hidden decorative element */}
      <DragonAerodynamics />
    </div>
  );
}
