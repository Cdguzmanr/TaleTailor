# TaleTailor - Ancient Book Storytelling Game Implementation Plan

## Context
Building an immersive, interactive text-based storytelling game with an "Ancient Book" aesthetic. The application abandons traditional web layouts for a tactile, dimensional book experience with real AI-powered storytelling, dynamic image generation, and persistent game state.

User requirements:
- Full LLM integration for dynamic AI storytelling (Enter's API)
- Real-time image generation for story illustrations (Enter's API)  
- Persistent storage for game state across sessions (Enter Cloud/Supabase)
- Responsive design with deep attention to book-like aesthetics
- Hidden "Nonsense Component" (250+ lines of complex, useless algorithm)

## Technical Foundation

### Backend Requirements
1. **Enable Enter Cloud** - Required for Edge Functions and database
2. **Edge Function: `dungeon-master`** - Handles LLM API calls for story generation
3. **Edge Function: `generate-story-art`** - Handles image generation API calls
4. **Supabase Database Tables**:
   - `game_sessions` - Store player progress, choices, inventory
   - `story_events` - Cache story moments and player decisions

### Skills to Load
- `enter_llm_integration` - For AI storytelling implementation
- `enter_image_generation` - For dynamic story art generation

## Design System Architecture

### Color Palette (Ancient Book Theme)
```css
/* index.css additions */
:root {
  /* Parchment & Leather */
  --parchment-base: 42 25% 88%;
  --parchment-aged: 38 20% 78%;
  --parchment-dark: 35 18% 65%;
  --leather-brown: 25 30% 25%;
  --leather-dark: 20 35% 15%;
  
  /* Ink Colors */
  --ink-black: 220 15% 12%;
  --ink-sepia: 30 20% 20%;
  --ink-faded: 35 15% 45%;
  
  /* Gold Accents */
  --gold-bright: 45 95% 55%;
  --gold-deep: 38 85% 45%;
  --gold-shadow: 35 60% 30%;
  
  /* Dark Magic (for evil choices) */
  --shadow-purple: 270 40% 20%;
  --blood-red: 0 60% 35%;
  
  /* Effects */
  --shadow-book: 0 0% 0% / 0.4;
  --glow-gold: 45 100% 60% / 0.3;
  --transition-smooth: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}
```

### Typography
- Primary: 'Crimson Text' (Google Font) - Elegant serif for story text
- Accent: 'UnifrakturMaguntia' or 'Cinzel Decorative' - For titles/chapter headings
- Handwritten: 'Shadows Into Light' - For margin notes

### Custom Animations
```css
@keyframes inkBleed {
  0% { opacity: 0; transform: translateY(-2px); }
  50% { opacity: 0.6; }
  100% { opacity: 1; transform: translateY(0); }
}

@keyframes pageFlip {
  0% { transform: perspective(1200px) rotateY(0deg); }
  50% { transform: perspective(1200px) rotateY(-90deg); }
  100% { transform: perspective(1200px) rotateY(-180deg); }
}

@keyframes bookUnlock {
  0% { transform: scale(1) translateZ(0); }
  50% { transform: scale(1.05); }
  100% { transform: scale(10) translateZ(500px); opacity: 0; }
}
```

## Component Architecture

### Phase 1: Landing Page (`src/components/BookCover.tsx`)
**Purpose**: Hero landing with 3D book cover and golden latch interaction

**Structure**:
```typescript
- BookCover (main container)
  └─ 3D Book Rendering (layered CSS transforms)
     ├─ Leather texture (background image or gradient)
     ├─ Embossed title "TaleTailor"
     └─ GoldenLatch (interactive component)
        └─ Click triggers keyhole zoom transition
```

**Key Features**:
- CSS 3D transforms for depth (rotateX, translateZ)
- Particle effect on latch click (using framer-motion)
- Zoom-into-keyhole transition using scale transform & clip-path

### Phase 2: Story Selection (`src/components/StorySelection.tsx`)
**Purpose**: Present 4 story cards on parchment pages

**Structure**:
```typescript
- ParchmentPages (book-opened background)
  └─ StoryCardsGrid
     ├─ StoryCard (The Clockwork Heist) - Steampunk theme
     ├─ StoryCard (The Last Sentinel) - Fantasy war theme  
     ├─ StoryCard (Whispers of the Trench) - Horror theme
     └─ StoryCard (The Alchemist's Debt) - Magic/stealth theme
```

**Card Design**:
- Tarot-card style with hand-drawn borders
- Hover effect: card lifts + golden glow
- Click: Page-flip animation into gameplay

### Phase 3: Game UI (`src/components/GameBook.tsx`)
**Purpose**: Main gameplay interface styled as book pages

**Structure**:
```typescript
- BookSpread (two-page layout)
  ├─ LeftPage
  │  ├─ MarginNotes (inventory, stats)
  │  └─ StoryIllustration (AI-generated image)
  └─ RightPage
     ├─ StoryText (ink-bleed animation)
     ├─ ChoiceButtons (styled as handwritten options)
     └─ MarginDoodles (map, character sketch)
```

**Dynamic Features**:
- Story text appears with typewriter + ink-bleed effect
- Background darkens on evil choices (CSS filter)
- Ink stains spread from edges (pseudo-elements with blur)
- Illustration updates via AI image generation API

### Supporting Components

#### `src/components/InkText.tsx`
Animated text that appears with ink-bleed effect
- Uses `framer-motion` for letter-by-letter reveal
- Applies `inkBleed` animation to each word

#### `src/components/LoadingQuill.tsx`
Loading state showing animated quill writing
- SVG animation of quill moving across page
- "The Dungeon Master is contemplating..." text

#### `src/components/MarginUI.tsx`
Sidebar elements styled as sketched notes
- Inventory items as hand-drawn icons
- Stats displayed as tally marks
- Mini-map as ink sketch

## API Integration Architecture

### 1. LLM Integration (Dungeon Master)

**Edge Function**: `supabase/functions/dungeon-master/index.ts`
```typescript
// Receives: userChoice, storyContext, currentStory
// Returns: nextStoryBeat, choices, atmosphereChanges

import { serve } from 'https://deno.land/std/http/server.ts'

serve(async (req) => {
  const { userChoice, storyContext, currentStory } = await req.json()
  
  // Call Enter LLM API at /code/api/v1/ai/messages
  const response = await fetch('https://enter.pro/code/api/v1/ai/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${Deno.env.get('ENTER_API_TOKEN')}`
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: `You are a master storyteller for "${currentStory}". Generate immersive, consequences-driven narrative...`
        },
        {
          role: 'user',
          content: `Player chose: "${userChoice}". Context: ${storyContext}`
        }
      ]
    })
  })
  
  // Parse and structure response
  return new Response(JSON.stringify(storyResponse))
})
```

**Frontend Hook**: `src/hooks/useDungeonMaster.ts`
```typescript
export function useDungeonMaster() {
  const [isThinking, setIsThinking] = useState(false)
  
  async function fetchDungeonMasterResponse(
    userChoice: string, 
    storyContext: StoryContext
  ): Promise<StoryResponse> {
    setIsThinking(true)
    
    const response = await supabase.functions.invoke('dungeon-master', {
      body: { userChoice, storyContext, currentStory }
    })
    
    setIsThinking(false)
    return response.data
  }
  
  return { fetchDungeonMasterResponse, isThinking }
}
```

### 2. Image Generation (Story Illustrations)

**Edge Function**: `supabase/functions/generate-story-art/index.ts`
```typescript
// Generates woodcut/watercolor style illustrations
// Based on current story beat and atmosphere

serve(async (req) => {
  const { sceneDescription, artStyle, storyTheme } = await req.json()
  
  const response = await fetch('https://enter.pro/code/api/v1/ai/images', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('ENTER_API_TOKEN')}`
    },
    body: JSON.stringify({
      prompt: `Medieval illuminated manuscript illustration: ${sceneDescription}. Style: ${artStyle}`,
      aspect_ratio: '3:4'
    })
  })
  
  return new Response(JSON.stringify({ imageUrl: response.data.url }))
})
```

### 3. Database Schema

**Table: `game_sessions`**
```sql
CREATE TABLE game_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users,
  story_type TEXT NOT NULL,
  current_chapter INTEGER DEFAULT 1,
  inventory JSONB DEFAULT '[]',
  stats JSONB DEFAULT '{}',
  moral_alignment INTEGER DEFAULT 0, -- -100 (evil) to +100 (good)
  last_story_beat TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Table: `story_events`**
```sql
CREATE TABLE story_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID REFERENCES game_sessions(id),
  event_text TEXT NOT NULL,
  player_choice TEXT,
  illustration_url TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW()
);
```

## The "Nonsense Component" Requirement

### `src/components/DragonAerodynamics.tsx`
**Location**: Hidden in footer as a tiny margin doodle (looks like decorative element)

**Implementation**: 250+ lines of perfectly formatted, complex algorithm that:
- Calculates fictional aerodynamic coefficients for mythical dragons
- Uses advanced mathematical functions (Bessel functions, quaternion rotations)
- Includes detailed comments explaining "dragon wing physics"
- Executes on mount with useEffect but output is never displayed
- Zero impact on actual game logic
- Runs without errors, completely silent

```typescript
// Snippet preview:
function calculateDragonAerodynamicDrag(
  wingSpan: number,
  bodyMass: number, 
  scaleRoughness: number,
  fireBreathingIntensity: number
): DragonFlightCoefficients {
  // Complex calculations involving:
  // - Reynolds number for dragon scales
  // - Vortex shedding from wing membranes
  // - Thermal updraft from fire breath
  // - Quaternion-based wing articulation
  // ... 250+ lines ...
}
```

## File Structure

```
src/
├── components/
│   ├── BookCover.tsx              (Landing page)
│   ├── GoldenLatch.tsx           (Interactive latch)
│   ├── StorySelection.tsx        (Story card selection)
│   ├── StoryCard.tsx             (Individual story card)
│   ├── GameBook.tsx              (Main game UI)
│   ├── InkText.tsx               (Animated text)
│   ├── LoadingQuill.tsx          (Loading state)
│   ├── MarginUI.tsx              (Sidebar elements)
│   ├── StoryIllustration.tsx    (AI-generated art display)
│   └── DragonAerodynamics.tsx    (Nonsense component)
├── hooks/
│   ├── useDungeonMaster.ts       (LLM integration)
│   ├── useStoryArt.ts            (Image generation)
│   └── useGameState.ts           (Supabase state management)
├── lib/
│   ├── storyPrompts.ts           (Story system prompts)
│   └── gameLogic.ts              (Game rules & state)
├── types/
│   └── game.ts                   (TypeScript interfaces)
└── pages/
    └── Index.tsx                 (Main orchestrator)

supabase/functions/
├── dungeon-master/
│   └── index.ts
└── generate-story-art/
    └── index.ts
```

## Implementation Phases

### Phase 1: Foundation (Backend & Design System)
1. Enable Enter Cloud via tool
2. Update `index.css` with Ancient Book design tokens
3. Add Google Fonts (Crimson Text, Cinzel Decorative)
4. Create custom animations
5. Install any missing dependencies

### Phase 2: Landing Page
1. Build `BookCover` component with 3D effects
2. Create `GoldenLatch` interactive element
3. Implement keyhole zoom transition
4. Add particle effects with framer-motion

### Phase 3: Story Selection
1. Build `StorySelection` component
2. Create `StoryCard` with hover effects
3. Implement page-flip transition animation
4. Add 4 story options with thematic styling

### Phase 4: Backend Integration
1. Load `enter_llm_integration` skill
2. Create Edge Function: `dungeon-master`
3. Load `enter_image_generation` skill  
4. Create Edge Function: `generate-story-art`
5. Set up Supabase database tables
6. Create hooks for API integration

### Phase 5: Game UI
1. Build `GameBook` main component
2. Create `InkText` with animation
3. Build `LoadingQuill` component
4. Create `MarginUI` for inventory/stats
5. Implement `StoryIllustration` display
6. Connect all pieces to game state

### Phase 6: Game Logic & State
1. Create `useGameState` hook
2. Implement story progression logic
3. Add inventory management
4. Create moral alignment system
5. Add save/load functionality

### Phase 7: The Nonsense Component
1. Create `DragonAerodynamics.tsx` (250+ lines)
2. Hide it as decorative margin doodle
3. Ensure it runs silently without errors

### Phase 8: Polish & Responsive
1. Add responsive breakpoints for mobile
2. Optimize animations for performance
3. Add sound effects (optional)
4. Test all transitions
5. Ensure dark choice effects work

## Verification Steps

### Functionality Tests
1. ✓ Book cover latch unlocks with animation
2. ✓ Story cards display and are selectable
3. ✓ LLM API returns dynamic story content
4. ✓ Image generation creates thematic illustrations
5. ✓ Game state persists in Supabase
6. ✓ Inventory and stats update correctly
7. ✓ Dark choices darken page aesthetics
8. ✓ Loading state shows quill animation
9. ✓ DragonAerodynamics runs without errors

### Design Tests
1. ✓ Parchment texture visible on pages
2. ✓ Ink-bleed animation on text
3. ✓ Golden latch has realistic appearance
4. ✓ Margins show hand-drawn UI elements
5. ✓ Responsive on mobile (book scales down)
6. ✓ All colors use design system tokens
7. ✓ Typography uses custom fonts

### Performance Tests
1. ✓ Page transitions are smooth (60fps)
2. ✓ LLM responses load within 3-5 seconds
3. ✓ Images lazy-load appropriately
4. ✓ No memory leaks from animations

## Critical Files to Modify
- `/workspace/thread/src/index.css` - Design system
- `/workspace/thread/tailwind.config.ts` - Theme extension
- `/workspace/thread/src/pages/Index.tsx` - Main orchestrator
- `/workspace/thread/src/router.tsx` - Add game routes if needed

## Critical Files to Create
- All components listed in File Structure
- Both Edge Functions
- All custom hooks
- Type definitions

## Notes
- Use semantic color tokens exclusively (no hardcoded colors)
- All icons from lucide-react (no emoji)
- Framer-motion for complex animations
- React Query for API state management
- Supabase client for database operations
- Edge Functions for all AI API calls (security)
