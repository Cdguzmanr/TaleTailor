import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Package, Heart, Sparkles, ArrowLeft } from "lucide-react";
import { InkText } from "./InkText";
import { LoadingQuill } from "./LoadingQuill";
import { DragonAerodynamics } from "./DragonAerodynamics";
import { useDungeonMaster } from "@/hooks/useDungeonMaster";
import { useStoryArt } from "@/hooks/useStoryArt";
import { useGameState } from "@/hooks/useGameState";
import type { StoryType } from "@/types/game";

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

  const { narrativeText, isThinking, fetchDungeonMasterResponse } = useDungeonMaster(supabaseUrl, supabaseAnonKey);
  const { imageUrl, isGenerating, generateIllustration } = useStoryArt(supabaseUrl, supabaseAnonKey);
  const { session, createSession, updateSession, saveStoryEvent, getContext } = useGameState(supabaseUrl, supabaseAnonKey);

  // Initialize game session
  useEffect(() => {
    const init = async () => {
      await createSession(storyType);
      
      // Generate opening narrative
      const openingText = await fetchDungeonMasterResponse(
        "Begin the story",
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
        try {
          const parsed = JSON.parse(openingText);
          setCurrentNarrative(parsed.narrative || openingText);
          setChoices(parsed.choices || ["Continue", "Look around", "Investigate"]);
          
          // Generate opening illustration
          await generateIllustration({
            sceneDescription: parsed.narrative?.substring(0, 200) || "Opening scene",
            storyTheme: storyType,
            atmosphere: 'neutral'
          });
        } catch {
          setCurrentNarrative(openingText);
          setChoices(["Continue", "Look around", "Investigate"]);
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
      try {
        const parsed = JSON.parse(response);
        setCurrentNarrative(parsed.narrative || response);
        setChoices(parsed.choices || ["Continue"]);
        
        const newAtmosphere = parsed.atmosphereChange || 'neutral';
        setAtmosphere(newAtmosphere);
        
        // Update session
        if (session) {
          await updateSession({
            moral_alignment: session.moral_alignment + (parsed.moralShift || 0),
            inventory: parsed.inventoryUpdate ? [...session.inventory, ...parsed.inventoryUpdate] : session.inventory,
            last_story_beat: parsed.narrative
          });
        }
        
        // Generate new illustration
        await generateIllustration({
          sceneDescription: parsed.narrative?.substring(0, 200) || "Scene continues",
          storyTheme: storyType,
          atmosphere: newAtmosphere
        });
        
        // Save event
        await saveStoryEvent(parsed.narrative, choice, imageUrl);
      } catch {
        setCurrentNarrative(response);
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

      {/* Book spread container */}
      <div className="relative z-20 w-full h-full flex flex-col md:flex-row">
        {/* Left page - Illustration & margins */}
        <div className="w-full md:w-1/2 h-1/2 md:h-full p-4 md:p-8 flex flex-col border-r-2 border-[hsl(var(--border))]">
          {/* Header with story title */}
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={onExit}
              className="p-2 hover:bg-[hsl(var(--muted))] rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-[hsl(var(--ink-sepia))]" />
            </button>
            <h2 className="font-decorative text-xl md:text-2xl text-[hsl(var(--ink-black))]">
              {storyTitles[storyType]}
            </h2>
            <div className="w-9" /> {/* Spacer */}
          </div>

          {/* Illustration */}
          <div className="flex-1 flex items-center justify-center mb-4">
            <motion.div
              className="relative w-full max-w-md aspect-[3/4] rounded-lg overflow-hidden border-2 border-[hsl(var(--border))] bg-[hsl(var(--parchment-aged))]"
              style={{
                boxShadow: "inset 0 2px 8px hsl(var(--shadow-book) / 0.2)"
              }}
              layout
            >
              {isGenerating ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.div
                    className="w-12 h-12 border-4 border-[hsl(var(--ink-sepia))] border-t-transparent rounded-full"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  />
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
                <div className="absolute inset-0 flex items-center justify-center text-[hsl(var(--ink-faded))] font-serif italic">
                  Illustration pending...
                </div>
              )}
            </motion.div>
          </div>

          {/* Margin UI - Stats */}
          {session && (
            <div className="font-handwritten text-sm text-[hsl(var(--ink-sepia))] space-y-2">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4" />
                <span>Items: {session.inventory.length}</span>
              </div>
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4" />
                <span>Chapter: {session.current_chapter}</span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span>Alignment: {session.moral_alignment > 0 ? "Light" : session.moral_alignment < 0 ? "Dark" : "Neutral"}</span>
              </div>
            </div>
          )}
        </div>

        {/* Right page - Story text & choices */}
        <div className="w-full md:w-1/2 h-1/2 md:h-full p-4 md:p-8 flex flex-col overflow-y-auto">
          {/* Story text */}
          <div className="flex-1 mb-8">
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
