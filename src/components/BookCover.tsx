import { motion } from "framer-motion";
import { GoldenLatch } from "./GoldenLatch";

interface BookCoverProps {
  onUnlock: () => void;
}

export function BookCover({ onUnlock }: BookCoverProps) {
  return (
    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[hsl(var(--leather-dark))] to-[hsl(var(--leather-brown))] overflow-hidden">
      {/* Particle effects background */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-[hsl(var(--gold-bright))] rounded-full opacity-30"
            initial={{
              x: Math.random() * window.innerWidth,
              y: Math.random() * window.innerHeight,
            }}
            animate={{
              y: [null, Math.random() * window.innerHeight],
              opacity: [0.3, 0.6, 0.3],
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>

      {/* 3D Book */}
      <motion.div
        className="relative"
        style={{ perspective: "1200px" }}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1, ease: "easeOut" }}
      >
        <motion.div
          className="relative w-[400px] h-[550px] max-w-[90vw] max-h-[70vh]"
          style={{
            transformStyle: "preserve-3d",
          }}
          animate={{
            rotateY: [0, 2, 0, -2, 0],
            rotateX: [0, -1, 0, 1, 0],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {/* Book front cover */}
          <div
            className="absolute inset-0 rounded-lg shadow-2xl overflow-hidden"
            style={{
              background: `linear-gradient(135deg, 
                hsl(var(--leather-dark)) 0%, 
                hsl(var(--leather-brown)) 50%, 
                hsl(var(--leather-dark)) 100%)`,
              boxShadow: `
                0 20px 60px -10px hsl(var(--shadow-book) / 0.6),
                inset 0 1px 0 hsl(var(--gold-bright) / 0.3),
                inset 0 -1px 0 hsl(var(--shadow-book) / 0.5)
              `,
            }}
          >
            {/* Leather texture overlay */}
            <div className="absolute inset-0 opacity-20 mix-blend-overlay"
              style={{
                backgroundImage: `repeating-linear-gradient(
                  45deg,
                  transparent,
                  transparent 2px,
                  hsl(var(--leather-dark)) 2px,
                  hsl(var(--leather-dark)) 4px
                )`
              }}
            />

            {/* Ornate border */}
            <div className="absolute inset-4 border-2 border-[hsl(var(--gold-deep))] rounded-md"
              style={{
                boxShadow: `
                  inset 0 0 20px hsl(var(--gold-shadow) / 0.5),
                  0 0 20px hsl(var(--gold-bright) / 0.3)
                `
              }}
            >
              {/* Corner decorations */}
              {["top-left", "top-right", "bottom-left", "bottom-right"].map((corner) => (
                <div
                  key={corner}
                  className={`absolute w-8 h-8 border-[hsl(var(--gold-bright))] ${
                    corner.includes("top") ? "top-0" : "bottom-0"
                  } ${corner.includes("left") ? "left-0" : "right-0"} ${
                    corner === "top-left" ? "border-t-2 border-l-2" :
                    corner === "top-right" ? "border-t-2 border-r-2" :
                    corner === "bottom-left" ? "border-b-2 border-l-2" :
                    "border-b-2 border-r-2"
                  }`}
                />
              ))}
            </div>

            {/* Title */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-8">
              <motion.h1
                className="font-decorative text-5xl md:text-6xl text-[hsl(var(--gold-bright))] mb-4"
                style={{
                  textShadow: `
                    0 0 30px hsl(var(--gold-bright) / 0.8),
                    0 0 60px hsl(var(--gold-bright) / 0.4),
                    2px 2px 4px hsl(var(--shadow-book) / 0.8)
                  `,
                }}
                animate={{
                  textShadow: [
                    "0 0 30px hsl(var(--gold-bright) / 0.8), 0 0 60px hsl(var(--gold-bright) / 0.4), 2px 2px 4px hsl(var(--shadow-book) / 0.8)",
                    "0 0 40px hsl(var(--gold-bright) / 1), 0 0 80px hsl(var(--gold-bright) / 0.6), 2px 2px 4px hsl(var(--shadow-book) / 0.8)",
                    "0 0 30px hsl(var(--gold-bright) / 0.8), 0 0 60px hsl(var(--gold-bright) / 0.4), 2px 2px 4px hsl(var(--shadow-book) / 0.8)",
                  ],
                }}
                transition={{ duration: 3, repeat: Infinity }}
              >
                TaleTailor
              </motion.h1>
              
              <p className="font-serif text-[hsl(var(--parchment-base))] text-lg md:text-xl mb-8 italic">
                Where Your Choices Weave the Story
              </p>

              {/* Golden Latch */}
              <GoldenLatch onUnlock={onUnlock} />
            </div>

            {/* Book spine shadow */}
            <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-[hsl(var(--shadow-book)/0.6)] to-transparent" />
          </div>

          {/* Book depth/pages */}
          <div
            className="absolute top-1 right-[-8px] bottom-1 w-8 bg-[hsl(var(--parchment-aged))] rounded-r-sm"
            style={{
              transform: "translateZ(-10px)",
              boxShadow: "2px 0 10px hsl(var(--shadow-book) / 0.5)",
              background: `repeating-linear-gradient(
                180deg,
                hsl(var(--parchment-aged)),
                hsl(var(--parchment-aged)) 2px,
                hsl(var(--parchment-base)) 2px,
                hsl(var(--parchment-base)) 3px
              )`
            }}
          />
        </motion.div>
      </motion.div>

      {/* Instruction text */}
      <motion.p
        className="absolute bottom-8 text-[hsl(var(--parchment-base))] font-serif text-sm md:text-base opacity-70"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 0.7, y: 0 }}
        transition={{ delay: 1.5, duration: 1 }}
      >
        Click the latch to begin your journey...
      </motion.p>
    </div>
  );
}
