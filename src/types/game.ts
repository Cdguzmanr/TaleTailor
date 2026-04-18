export type StoryType = 'clockwork_heist' | 'last_sentinel' | 'whispers_trench' | 'alchemist_debt';

export type GamePhase = 'cover' | 'selection' | 'gameplay';

export interface Message {
  role: "user" | "assistant";
  content: string;
  thinking?: string;
  isStreaming?: boolean;
}

export interface StoryContext {
  chapter: number;
  inventory: string[];
  stats: Record<string, number>;
  moralAlignment: number;
  lastChoice: string;
}

export interface StoryResponse {
  narrative: string;
  choices: string[];
  atmosphereChange: 'lighter' | 'darker' | 'neutral';
  inventoryUpdate?: string[];
  moralShift?: number;
}

export interface GameSession {
  id: string;
  story_type: StoryType;
  current_chapter: number;
  inventory: string[];
  stats: Record<string, number>;
  moral_alignment: number;
  last_story_beat: string | null;
}

export interface StoryCard {
  id: StoryType;
  title: string;
  subtitle: string;
  description: string;
  theme: string;
}
