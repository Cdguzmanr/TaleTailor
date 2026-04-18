import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookCover } from "@/components/BookCover";
import { StorySelection } from "@/components/StorySelection";
import { GameBook } from "@/components/GameBook";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "@/integrations/supabase/client";
import type { GamePhase, StoryType } from "@/types/game";

const Index = () => {
  const [phase, setPhase] = useState<GamePhase>('cover');
  const [selectedStory, setSelectedStory] = useState<StoryType | null>(null);

  const handleUnlock = () => {
    setPhase('selection');
  };

  const handleSelectStory = (story: StoryType) => {
    setSelectedStory(story);
    setPhase('gameplay');
  };

  const handleExitGame = () => {
    setSelectedStory(null);
    setPhase('selection');
  };

  return (
    <div className="w-full h-full relative">
      <AnimatePresence mode="wait">
        {phase === 'cover' && (
          <motion.div
            key="cover"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ 
              opacity: 0,
              scale: 10,
              filter: "blur(20px)",
            }}
            transition={{ 
              exit: { duration: 1.2, ease: "easeInOut" }
            }}
            className="absolute inset-0"
          >
            <BookCover onUnlock={handleUnlock} />
          </motion.div>
        )}

        {phase === 'selection' && (
          <motion.div
            key="selection"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ 
              opacity: 0,
              rotateY: -90,
              transformOrigin: "left center"
            }}
            transition={{ 
              duration: 0.8,
              ease: "easeInOut"
            }}
            className="absolute inset-0"
            style={{ perspective: "1200px" }}
          >
            <StorySelection onSelectStory={handleSelectStory} />
          </motion.div>
        )}

        {phase === 'gameplay' && selectedStory && (
          <motion.div
            key="gameplay"
            initial={{ 
              opacity: 0,
              rotateY: 90,
              transformOrigin: "right center"
            }}
            animate={{ 
              opacity: 1,
              rotateY: 0
            }}
            exit={{ opacity: 0 }}
            transition={{ 
              duration: 0.8,
              ease: "easeInOut"
            }}
            className="absolute inset-0"
            style={{ perspective: "1200px" }}
          >
            <GameBook
              storyType={selectedStory}
              supabaseUrl={SUPABASE_URL}
              supabaseAnonKey={SUPABASE_PUBLISHABLE_KEY}
              onExit={handleExitGame}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Index;
