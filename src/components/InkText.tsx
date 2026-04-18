import { motion } from "framer-motion";
import { useEffect, useState } from "react";

interface InkTextProps {
  text: string;
  isStreaming?: boolean;
}

export function InkText({ text, isStreaming }: InkTextProps) {
  const [displayedText, setDisplayedText] = useState("");

  useEffect(() => {
    setDisplayedText(text);
  }, [text]);

  // Split into paragraphs
  const paragraphs = displayedText.split('\n').filter(p => p.trim());

  return (
    <div className="space-y-6 font-serif text-[hsl(var(--ink-black))] text-lg leading-relaxed">
      {paragraphs.map((paragraph, pIndex) => (
        <motion.p
          key={pIndex}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.6,
            delay: pIndex * 0.1,
            ease: "easeOut",
          }}
          className="relative"
        >
          {/* Ink bleed effect on first letter */}
          <motion.span
            className="inline-block font-decorative text-4xl float-left mr-2 mt-1 text-[hsl(var(--ink-sepia))]"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              duration: 0.8,
              delay: pIndex * 0.1,
            }}
            style={{
              textShadow: "1px 1px 3px hsl(var(--ink-faded))",
            }}
          >
            {paragraph[0]}
          </motion.span>
          
          {/* Rest of the paragraph */}
          <span>{paragraph.slice(1)}</span>

          {/* Streaming cursor */}
          {isStreaming && pIndex === paragraphs.length - 1 && (
            <motion.span
              className="inline-block w-0.5 h-5 bg-[hsl(var(--ink-black))] ml-1 align-middle"
              animate={{ opacity: [1, 0, 1] }}
              transition={{ duration: 0.8, repeat: Infinity }}
            />
          )}

          {/* Subtle ink spread effect */}
          <motion.span
            className="absolute -left-1 top-0 w-1 h-full bg-gradient-to-r from-[hsl(var(--ink-faded)/0.3)] to-transparent"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.5, 0] }}
            transition={{
              duration: 1.5,
              delay: pIndex * 0.1,
            }}
          />
        </motion.p>
      ))}
    </div>
  );
}
