import { motion } from "framer-motion";
import { GoldenLatch } from "./GoldenLatch";

interface BookCoverProps {
  onUnlock: () => void;
}

export function BookCover({ onUnlock }: BookCoverProps) {
  return (
    <div className="w-full h-full flex items-center justify-center overflow-hidden relative bg-gradient-to-b from-[#2a1810] via-[#3d2415] to-[#2a1810]">
      {/* Ancient library background */}
      <div className="absolute inset-0">
        {/* Wooden shelves effect */}
        <div className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: `
              repeating-linear-gradient(90deg, #1a0f08 0px, #2a1810 2px, #1a0f08 4px),
              repeating-linear-gradient(0deg, transparent 0px, transparent 150px, #1a0f08 150px, #1a0f08 152px)
            `
          }}
        />
        {/* Vignette */}
        <div className="absolute inset-0 bg-radial-gradient" style={{
          background: 'radial-gradient(circle at center, transparent 0%, rgba(0,0,0,0.8) 100%)'
        }} />
      </div>

      {/* Book holder/stand */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[90vw] md:w-[60vw] h-32 opacity-40"
        style={{
          background: 'linear-gradient(180deg, transparent 0%, #1a0f08 40%, #2a1810 100%)',
          clipPath: 'polygon(20% 0%, 80% 0%, 100% 100%, 0% 100%)'
        }}
      />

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

      {/* 3D Book - Much Larger */}
      <motion.div
        className="relative z-10"
        style={{ perspective: "2000px" }}
        initial={{ scale: 0.5, opacity: 0, y: 100 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
      >
        <motion.div
          className="relative w-[85vw] h-[90vh] md:w-[70vw] md:h-[85vh] max-w-[900px] max-h-[1200px]"
          style={{
            transformStyle: "preserve-3d",
          }}
          animate={{
            rotateY: [0, 1, 0, -1, 0],
            rotateX: [0, -0.5, 0, 0.5, 0],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {/* Book front cover */}
          <div
            className="absolute inset-0 rounded-xl shadow-2xl overflow-hidden"
            style={{
              background: `linear-gradient(135deg, 
                #3d2415 0%, 
                #5a3d2a 30%,
                #4a2f1c 70%, 
                #3d2415 100%)`,
              boxShadow: `
                0 40px 120px -20px rgba(0,0,0,0.9),
                0 0 60px rgba(0,0,0,0.5),
                inset 0 2px 4px rgba(255,215,0,0.2),
                inset 0 -2px 8px rgba(0,0,0,0.7)
              `,
            }}
          >
            {/* Ancient worn leather texture */}
            <div className="absolute inset-0 opacity-40"
              style={{
                backgroundImage: `
                  url("data:image/svg+xml,%3Csvg width='100' height='100' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' /%3E%3C/filter%3E%3Crect width='100' height='100' filter='url(%23noise)' opacity='0.3'/%3E%3C/svg%3E"),
                  repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(0,0,0,0.1) 3px, rgba(0,0,0,0.1) 6px),
                  repeating-linear-gradient(-45deg, transparent, transparent 4px, rgba(255,255,255,0.05) 4px, rgba(255,255,255,0.05) 8px)
                `,
                backgroundBlendMode: 'overlay, multiply, screen'
              }}
            />
            
            {/* Age spots and wear marks */}
            <div className="absolute inset-0 opacity-20">
              {[...Array(30)].map((_, i) => (
                <div
                  key={i}
                  className="absolute rounded-full bg-[#2a1810]"
                  style={{
                    width: `${Math.random() * 40 + 10}px`,
                    height: `${Math.random() * 40 + 10}px`,
                    top: `${Math.random() * 100}%`,
                    left: `${Math.random() * 100}%`,
                    opacity: Math.random() * 0.5,
                    filter: 'blur(2px)'
                  }}
                />
              ))}
            </div>

            {/* Ornate border */}
            <div className="absolute inset-6 md:inset-12 border-4 border-[hsl(var(--gold-deep))] rounded-lg"
              style={{
                boxShadow: `
                  inset 0 0 30px hsl(var(--gold-shadow) / 0.6),
                  0 0 30px hsl(var(--gold-bright) / 0.4),
                  inset 0 0 60px rgba(255,215,0,0.2)
                `
              }}
            >
              {/* Enhanced corner decorations */}
              {["top-left", "top-right", "bottom-left", "bottom-right"].map((corner) => (
                <div
                  key={corner}
                  className={`absolute w-16 h-16 md:w-24 md:h-24 border-[hsl(var(--gold-bright))] ${
                    corner.includes("top") ? "top-0" : "bottom-0"
                  } ${corner.includes("left") ? "left-0" : "right-0"} ${
                    corner === "top-left" ? "border-t-4 border-l-4" :
                    corner === "top-right" ? "border-t-4 border-r-4" :
                    corner === "bottom-left" ? "border-b-4 border-l-4" :
                    "border-b-4 border-r-4"
                  }`}
                  style={{
                    boxShadow: '0 0 15px rgba(255,215,0,0.6)'
                  }}
                />
              ))}
            </div>

            {/* Title */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-8 md:px-16">
              <motion.h1
                className="font-decorative text-6xl md:text-8xl lg:text-9xl text-[hsl(var(--gold-bright))] mb-6 md:mb-8"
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
              
              <p className="font-serif text-[hsl(var(--parchment-base))] text-xl md:text-2xl lg:text-3xl mb-12 md:mb-16 italic">
                Where Your Choices Weave the Story
              </p>

              {/* Golden Latch */}
              <GoldenLatch onUnlock={onUnlock} />
            </div>

            {/* Book spine shadow */}
            <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-[hsl(var(--shadow-book)/0.6)] to-transparent" />
          </div>

          {/* Book depth/pages - Thicker for larger book */}
          <div
            className="absolute top-2 right-[-16px] bottom-2 w-16 md:w-20 bg-[hsl(var(--parchment-aged))] rounded-r-md"
            style={{
              transform: "translateZ(-15px)",
              boxShadow: "4px 0 20px rgba(0,0,0,0.6)",
              background: `repeating-linear-gradient(
                180deg,
                hsl(var(--parchment-aged)),
                hsl(var(--parchment-aged)) 1px,
                hsl(var(--parchment-base)) 1px,
                hsl(var(--parchment-base)) 2px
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
