import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { StoryCard } from "./StoryCard";
import { useGameState } from "@/hooks/useGameState";
import type { StoryType, SavedGame } from "@/types/game";

interface StorySelectionProps {
  onSelectStory: (story: StoryType, continueGame?: boolean, sessionId?: string) => void;
  supabaseUrl: string;
  supabaseAnonKey: string;
}

const stories = [
  {
    id: "clockwork_heist" as StoryType,
    title: "The Clockwork Heist",
    subtitle: "Investigative Steampunk",
    description: "You are a disgraced detective. Find the stolen 'Heart of the City' before the oxygen fans stop in 24 clock-ticks.",
    theme: "steampunk",
  },
  {
    id: "last_sentinel" as StoryType,
    title: "The Last Sentinel of Aethelgard",
    subtitle: "Fantasy War",
    description: "You are the lone survivor guarding a mountain pass against shadow-constructs. Hold the line so civilians can escape.",
    theme: "fantasy",
  },
  {
    id: "whispers_trench" as StoryType,
    title: "Whispers of the Trench",
    subtitle: "Mythical Horror",
    description: "A 1920s deep-sea diver stranded in a ruined city. Oxygen is your currency. The statues are moving.",
    theme: "horror",
  },
  {
    id: "alchemist_debt" as StoryType,
    title: "The Alchemist's Debt",
    subtitle: "Magic/Stealth",
    description: "You've been turned into a crow. Find three legendary ingredients in a palace to reverse the spell, but beware the house cat.",
    theme: "magic",
  },
];

export function StorySelection({ onSelectStory, supabaseUrl, supabaseAnonKey }: StorySelectionProps) {
  const [savedGames, setSavedGames] = useState<Map<StoryType, SavedGame>>(new Map());
  const [loading, setLoading] = useState(true);
  const { getSavedGame } = useGameState(supabaseUrl, supabaseAnonKey);

  // Check for saved games
  useEffect(() => {
    const checkSavedGames = async () => {
      setLoading(true);
      // Safety timeout — never leave buttons permanently disabled
      const timeout = setTimeout(() => setLoading(false), 5000);
      try {
        const saves = new Map<StoryType, SavedGame>();
        for (const story of stories) {
          const savedGame = await getSavedGame(story.id);
          if (savedGame) {
            saves.set(story.id, savedGame);
          }
        }
        setSavedGames(saves);
      } catch (err) {
        console.error('[StorySelection] Error checking saved games:', err);
      } finally {
        clearTimeout(timeout);
        setLoading(false);
      }
    };

    checkSavedGames();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleContinue = (storyId: StoryType) => {
    const savedGame = savedGames.get(storyId);
    if (savedGame) {
      onSelectStory(storyId, true, savedGame.session.id);
    }
  };

  const handleNewGame = (storyId: StoryType) => {
    onSelectStory(storyId, false);
  };

  return (
    <div className="w-full h-full flex items-center justify-center p-4 md:p-8 overflow-auto">
      {/* Parchment pages background */}
      <div className="absolute inset-0 bg-gradient-to-b from-[hsl(var(--parchment-base))] via-[hsl(var(--parchment-aged))] to-[hsl(var(--parchment-base))]">
        {/* Page texture */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `
              repeating-linear-gradient(0deg, transparent, transparent 2px, hsl(var(--ink-faded)) 2px, hsl(var(--ink-faded)) 3px),
              repeating-linear-gradient(90deg, transparent, transparent 2px, hsl(var(--ink-faded)) 2px, hsl(var(--ink-faded)) 3px)
            `,
            backgroundSize: '100px 100px',
          }}
        />
        
        {/* Page edges (worn) */}
        <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-b from-[hsl(var(--parchment-dark)/0.3)] to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-[hsl(var(--parchment-dark)/0.3)] to-transparent" />
        <div className="absolute top-0 bottom-0 left-0 w-24 bg-gradient-to-r from-[hsl(var(--parchment-dark)/0.3)] to-transparent" />
        <div className="absolute top-0 bottom-0 right-0 w-24 bg-gradient-to-l from-[hsl(var(--parchment-dark)/0.3)] to-transparent" />
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-12"
        >
          <h1 className="font-decorative text-4xl md:text-6xl text-[hsl(var(--ink-black))] mb-4">
            Choose Your Tale
          </h1>
          <p className="font-serif text-lg md:text-xl text-[hsl(var(--ink-sepia))] italic">
            Each story awaits your hand to shape its destiny...
          </p>
        </motion.div>

        {/* Story cards grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
          {stories.map((story, index) => {
            const savedGame = savedGames.get(story.id);
            
            return (
              <motion.div
                key={story.id}
                initial={{ opacity: 0, y: 20, rotateX: -15 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                transition={{
                  duration: 0.6,
                  delay: index * 0.15,
                  ease: "easeOut",
                }}
              >
                <StoryCard
                  story={story}
                  onSelect={() => handleNewGame(story.id)}
                  hasSavedGame={!!savedGame}
                  savedGameInfo={savedGame ? {
                    lastPage: savedGame.lastPage,
                    lastUpdate: new Date(savedGame.lastUpdate).toLocaleDateString()
                  } : undefined}
                  onContinue={savedGame ? () => handleContinue(story.id) : undefined}
                  loading={loading}
                />
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
