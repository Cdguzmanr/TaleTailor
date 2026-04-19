import { motion } from "framer-motion";
import { Compass, Skull, Sword, Wand2, BookOpen, Plus } from "lucide-react";

interface StoryCardProps {
  story: {
    id: string;
    title: string;
    subtitle: string;
    description: string;
    theme: string;
  };
  onSelect: () => void;
  hasSavedGame?: boolean;
  savedGameInfo?: {
    lastPage: number;
    lastUpdate: string;
  };
  onContinue?: () => void;
  loading?: boolean;
}

const themeIcons = {
  steampunk: Compass,
  fantasy: Sword,
  horror: Skull,
  magic: Wand2,
};

const themeColors = {
  steampunk: "hsl(38, 85%, 45%)",
  fantasy: "hsl(220, 70%, 50%)",
  horror: "hsl(0, 60%, 35%)",
  magic: "hsl(270, 60%, 50%)",
};

export function StoryCard({ story, onSelect, hasSavedGame, savedGameInfo, onContinue, loading }: StoryCardProps) {
  const Icon = themeIcons[story.theme as keyof typeof themeIcons] || Compass;
  const themeColor = themeColors[story.theme as keyof typeof themeColors] || themeColors.steampunk;

  // If no saved game, show simple card
  if (!hasSavedGame || !onContinue) {
    return (
      <motion.button
        onClick={onSelect}
        className="relative w-full group perspective-1000"
        whileHover={{ scale: 1.02, y: -5 }}
        whileTap={{ scale: 0.98 }}
        style={{ perspective: "1000px" }}
        disabled={loading}
      >
        <motion.div
          className="relative w-full h-full bg-[hsl(var(--card))] rounded-lg p-6 border-2 border-[hsl(var(--border))] overflow-hidden"
          style={{
            boxShadow: `
              0 10px 30px -5px hsl(var(--shadow-book) / 0.3),
              inset 0 1px 0 hsl(var(--parchment-base) / 0.5)
            `,
          }}
          whileHover={{
            boxShadow: `
              0 20px 50px -5px ${themeColor}33,
              inset 0 1px 0 hsl(var(--parchment-base) / 0.5)
            `,
          }}
          transition={{ duration: 0.3 }}
        >
          {/* Decorative corner ornaments */}
          {["top-left", "top-right", "bottom-left", "bottom-right"].map((corner) => (
            <div
              key={corner}
              className={`absolute w-12 h-12 opacity-20 ${
                corner.includes("top") ? "top-2" : "bottom-2"
              } ${corner.includes("left") ? "left-2" : "right-2"}`}
              style={{
                borderColor: themeColor,
                borderWidth: "2px",
                borderStyle: "solid",
                ...(corner === "top-left" && { borderRight: "none", borderBottom: "none" }),
                ...(corner === "top-right" && { borderLeft: "none", borderBottom: "none" }),
                ...(corner === "bottom-left" && { borderRight: "none", borderTop: "none" }),
                ...(corner === "bottom-right" && { borderLeft: "none", borderTop: "none" }),
              }}
            />
          ))}

          {/* Background pattern */}
          <div
            className="absolute inset-0 opacity-5"
            style={{
              backgroundImage: `radial-gradient(circle at 30% 50%, ${themeColor} 0%, transparent 50%)`,
            }}
          />

          {/* Icon */}
          <div className="flex items-start justify-between mb-4">
            <motion.div
              className="p-3 rounded-lg"
              style={{
                backgroundColor: `${themeColor}20`,
                border: `2px solid ${themeColor}40`,
              }}
              whileHover={{ rotate: [0, -10, 10, 0], scale: 1.1 }}
              transition={{ duration: 0.5 }}
            >
              <Icon className="w-8 h-8" style={{ color: themeColor }} />
            </motion.div>

            {/* Hover glow */}
            <motion.div
              className="absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl opacity-0 group-hover:opacity-30"
              style={{ backgroundColor: themeColor }}
              transition={{ duration: 0.5 }}
            />
          </div>

          {/* Content */}
          <div className="relative z-10 text-left">
            <h3 className="font-decorative text-2xl md:text-3xl text-[hsl(var(--foreground))] mb-2 leading-tight">
              {story.title}
            </h3>
            
            <p
              className="font-serif text-sm font-semibold uppercase tracking-wider mb-3"
              style={{ color: themeColor }}
            >
              {story.subtitle}
            </p>
            
            <p className="font-serif text-base text-[hsl(var(--muted-foreground))] leading-relaxed">
              {story.description}
            </p>
          </div>

          {/* Bottom ornament */}
          <div className="mt-6 pt-4 border-t border-[hsl(var(--border))] flex items-center justify-between">
            <span className="font-serif text-sm text-[hsl(var(--muted-foreground))] italic">
              Begin this journey
            </span>
            <motion.div
              className="w-8 h-0.5 bg-[hsl(var(--border))]"
              style={{ originX: 0 }}
              whileHover={{ scaleX: 1.5, backgroundColor: themeColor }}
              transition={{ duration: 0.3 }}
            />
          </div>

          {/* Hover effect overlay */}
          <motion.div
            className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-[hsl(var(--accent)/0.1)] opacity-0 group-hover:opacity-100 pointer-events-none rounded-lg"
            transition={{ duration: 0.3 }}
          />
        </motion.div>
      </motion.button>
    );
  }

  // If saved game exists, show card with continue/new buttons
  return (
    <div className="relative w-full">
      <div
        className="relative w-full bg-[hsl(var(--card))] rounded-lg p-6 border-2 border-[hsl(var(--border))] overflow-hidden"
        style={{
          boxShadow: `
            0 10px 30px -5px hsl(var(--shadow-book) / 0.3),
            inset 0 1px 0 hsl(var(--parchment-base) / 0.5)
          `,
        }}
      >
        {/* Saved game badge */}
        <div 
          className="absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-serif font-semibold backdrop-blur-sm border"
          style={{
            backgroundColor: `${themeColor}20`,
            borderColor: `${themeColor}60`,
            color: themeColor
          }}
        >
          Saved
        </div>

        {/* Decorative corner ornaments */}
        {["top-left", "bottom-left", "bottom-right"].map((corner) => (
          <div
            key={corner}
            className={`absolute w-12 h-12 opacity-20 ${
              corner.includes("top") ? "top-2" : "bottom-2"
            } ${corner.includes("left") ? "left-2" : "right-2"}`}
            style={{
              borderColor: themeColor,
              borderWidth: "2px",
              borderStyle: "solid",
              ...(corner === "top-left" && { borderRight: "none", borderBottom: "none" }),
              ...(corner === "bottom-left" && { borderRight: "none", borderTop: "none" }),
              ...(corner === "bottom-right" && { borderLeft: "none", borderTop: "none" }),
            }}
          />
        ))}

        {/* Background pattern */}
        <div
          className="absolute inset-0 opacity-5"
          style={{
            backgroundImage: `radial-gradient(circle at 30% 50%, ${themeColor} 0%, transparent 50%)`,
          }}
        />

        {/* Icon */}
        <div className="flex items-start justify-between mb-4">
          <div
            className="p-3 rounded-lg"
            style={{
              backgroundColor: `${themeColor}20`,
              border: `2px solid ${themeColor}40`,
            }}
          >
            <Icon className="w-8 h-8" style={{ color: themeColor }} />
          </div>
        </div>

        {/* Content */}
        <div className="relative z-10 text-left mb-4">
          <h3 className="font-decorative text-2xl md:text-3xl text-[hsl(var(--foreground))] mb-2 leading-tight">
            {story.title}
          </h3>
          
          <p
            className="font-serif text-sm font-semibold uppercase tracking-wider mb-3"
            style={{ color: themeColor }}
          >
            {story.subtitle}
          </p>
          
          <p className="font-serif text-base text-[hsl(var(--muted-foreground))] leading-relaxed mb-3">
            {story.description}
          </p>

          {/* Saved game info */}
          {savedGameInfo && (
            <div className="flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))] font-serif">
              <BookOpen className="w-4 h-4" />
              <span>Page {savedGameInfo.lastPage} • {savedGameInfo.lastUpdate}</span>
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="relative z-10 flex gap-3 mt-4">
          <motion.button
            onClick={onContinue}
            className="flex-1 px-4 py-3 rounded-lg font-serif font-semibold text-sm transition-all"
            style={{
              backgroundColor: themeColor,
              color: "white",
            }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            disabled={loading}
          >
            <div className="flex items-center justify-center gap-2">
              <BookOpen className="w-4 h-4" />
              <span>Continue</span>
            </div>
          </motion.button>

          <motion.button
            onClick={onSelect}
            className="px-4 py-3 rounded-lg font-serif font-semibold text-sm border-2 bg-[hsl(var(--background))] transition-all"
            style={{
              borderColor: themeColor,
              color: themeColor,
            }}
            whileHover={{ scale: 1.02, backgroundColor: `${themeColor}10` }}
            whileTap={{ scale: 0.98 }}
            disabled={loading}
          >
            <div className="flex items-center justify-center gap-2">
              <Plus className="w-4 h-4" />
              <span>New</span>
            </div>
          </motion.button>
        </div>
      </div>
    </div>
  );
}
