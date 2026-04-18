import { motion } from "framer-motion";
import { Feather } from "lucide-react";

export function LoadingQuill() {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <motion.div
        className="relative w-24 h-24"
        animate={{
          rotate: [0, 5, 0, -5, 0],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        {/* Quill */}
        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          animate={{
            x: [0, 30, 60, 30, 0],
            y: [0, -5, 0, 5, 0],
            rotate: [45, 42, 40, 42, 45],
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <Feather className="w-16 h-16 text-[hsl(var(--ink-sepia))]" />
        </motion.div>

        {/* Ink drops */}
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="absolute left-1/2 top-1/2 w-2 h-2 bg-[hsl(var(--ink-black))] rounded-full"
            initial={{ opacity: 0, scale: 0 }}
            animate={{
              opacity: [0, 1, 0],
              scale: [0, 1, 0.5],
              x: [-10 + i * 30, 0 + i * 30, 10 + i * 30],
              y: [10, 20, 30],
            }}
            transition={{
              duration: 2,
              delay: i * 0.4,
              repeat: Infinity,
              ease: "easeOut",
            }}
          />
        ))}
      </motion.div>

      {/* Text */}
      <motion.div
        className="mt-8 font-serif text-[hsl(var(--ink-sepia))] text-lg"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <p className="text-center italic">The Dungeon Master is contemplating...</p>
      </motion.div>

      {/* Decorative line */}
      <motion.div
        className="mt-4 h-0.5 bg-[hsl(var(--ink-faded))]"
        initial={{ width: 0 }}
        animate={{ width: [0, 200, 0] }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
    </div>
  );
}
