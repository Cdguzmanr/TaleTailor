import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookCover } from "@/components/BookCover";
import { StorySelection } from "@/components/StorySelection";
import { GameBook } from "@/components/GameBook";
import { supabase, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "@/integrations/supabase/client";
import type { GamePhase, StoryType } from "@/types/game";

const Index = () => {
  const [phase, setPhase] = useState<GamePhase>('cover');
  const [selectedStory, setSelectedStory] = useState<StoryType | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [continueSession, setContinueSession] = useState<string | null>(null);

  // Automatically sign in users anonymously
  useEffect(() => {
    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          console.log('[Auth] No session found, signing in anonymously...');
          const { data, error } = await supabase.auth.signInAnonymously();
          
          if (error) {
            console.error('[Auth] Anonymous sign-in failed:', error);
          } else {
            console.log('[Auth] Anonymous sign-in successful:', data.user?.id);
          }
        } else {
          console.log('[Auth] Existing session found:', session.user.id);
        }
      } catch (error) {
        console.error('[Auth] Error during authentication:', error);
      } finally {
        setAuthReady(true);
      }
    };

    initAuth();
  }, []);

  const handleUnlock = () => {
    setPhase('selection');
  };

  const handleSelectStory = (story: StoryType, continueGame?: boolean, sessionId?: string) => {
    setSelectedStory(story);
    setContinueSession(continueGame && sessionId ? sessionId : null);
    setPhase('gameplay');
  };

  const handleExitGame = () => {
    setSelectedStory(null);
    setContinueSession(null);
    setPhase('selection');
  };

  // Show loading until auth is ready
  if (!authReady) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-parchment">
        <div className="text-ink-primary font-serif text-lg">Preparing your adventure...</div>
      </div>
    );
  }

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
            <StorySelection 
              onSelectStory={handleSelectStory}
              supabaseUrl={SUPABASE_URL}
              supabaseAnonKey={SUPABASE_PUBLISHABLE_KEY}
            />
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
              continueSessionId={continueSession}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Index;
