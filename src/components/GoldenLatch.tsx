import { useState } from "react";
import { motion } from "framer-motion";
import { Lock } from "lucide-react";

interface GoldenLatchProps {
  onUnlock: () => void;
}

export function GoldenLatch({ onUnlock }: GoldenLatchProps) {
  const [isUnlocking, setIsUnlocking] = useState(false);

  const handleClick = () => {
    if (isUnlocking) return;
    
    setIsUnlocking(true);
    
    // Play unlock animation, then trigger transition
    setTimeout(() => {
      onUnlock();
    }, 1200);
  };

  return (
    <motion.button
      className="relative group"
      onClick={handleClick}
      whileHover={!isUnlocking ? { scale: 1.1 } : {}}
      whileTap={!isUnlocking ? { scale: 0.95 } : {}}
      disabled={isUnlocking}
    >
      {/* Keyhole glow effect */}
      <motion.div
        className="absolute inset-0 rounded-full blur-xl"
        style={{
          background: `radial-gradient(circle, hsl(var(--gold-bright) / 0.6) 0%, transparent 70%)`,
        }}
        animate={
          isUnlocking
            ? {
                scale: [1, 2, 4],
                opacity: [0.6, 0.8, 0],
              }
            : {
                scale: [1, 1.2, 1],
                opacity: [0.4, 0.6, 0.4],
              }
        }
        transition={
          isUnlocking
            ? { duration: 1.2, ease: "easeOut" }
            : { duration: 2, repeat: Infinity }
        }
      />

      {/* Latch body */}
      <motion.div
        className="relative w-20 h-20 rounded-full flex items-center justify-center"
        style={{
          background: `linear-gradient(135deg, 
            hsl(var(--gold-bright)) 0%, 
            hsl(var(--gold-deep)) 50%, 
            hsl(var(--gold-shadow)) 100%)`,
          boxShadow: `
            0 8px 32px hsl(var(--gold-bright) / 0.4),
            inset 0 2px 8px hsl(var(--gold-bright) / 0.6),
            inset 0 -2px 8px hsl(var(--gold-shadow) / 0.8)
          `,
        }}
        animate={
          isUnlocking
            ? {
                rotate: [0, 0, 720],
                scale: [1, 1.2, 10],
                opacity: [1, 1, 0],
              }
            : {}
        }
        transition={
          isUnlocking
            ? { duration: 1.2, ease: "easeInOut" }
            : {}
        }
      >
        {/* Lock icon */}
        <motion.div
          animate={
            isUnlocking
              ? {
                  rotate: [0, 0, 180],
                  scale: [1, 1.5, 0],
                }
              : {
                  y: [0, -2, 0],
                }
          }
          transition={
            isUnlocking
              ? { duration: 0.6, ease: "easeOut" }
              : { duration: 1.5, repeat: Infinity, ease: "easeInOut" }
          }
        >
          <Lock className="w-8 h-8 text-[hsl(var(--leather-dark))]" />
        </motion.div>

        {/* Decorative ring */}
        <motion.div
          className="absolute inset-[-4px] rounded-full border-2 border-[hsl(var(--gold-bright))]"
          style={{
            opacity: 0.6,
          }}
          animate={
            isUnlocking
              ? {}
              : {
                  rotate: [0, 360],
                  scale: [1, 1.1, 1],
                }
          }
          transition={{
            rotate: { duration: 20, repeat: Infinity, ease: "linear" },
            scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
          }}
        />
      </motion.div>

      {/* Particle burst on unlock */}
      {isUnlocking && (
        <>
          {[...Array(12)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute top-1/2 left-1/2 w-2 h-2 bg-[hsl(var(--gold-bright))] rounded-full"
              initial={{ scale: 0, x: 0, y: 0 }}
              animate={{
                scale: [0, 1, 0],
                x: Math.cos((i * Math.PI * 2) / 12) * 100,
                y: Math.sin((i * Math.PI * 2) / 12) * 100,
                opacity: [1, 1, 0],
              }}
              transition={{
                duration: 0.8,
                ease: "easeOut",
              }}
            />
          ))}
        </>
      )}

      {/* Hover instruction */}
      {!isUnlocking && (
        <motion.span
          className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-[hsl(var(--gold-bright))] text-xs font-serif whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity"
          style={{
            textShadow: "0 0 10px hsl(var(--gold-bright) / 0.8)",
          }}
        >
          Unlock the Tales
        </motion.span>
      )}
    </motion.button>
  );
}
