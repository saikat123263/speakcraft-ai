# SpeakCraft AI — Multilingual Communication Coach Studio

An interactive AI communication practice platform featuring **animated human coaches**, **8 supported languages**, **live voice & text conversations**, **6-dimension communication scoring**, **granular error analysis**, **personalized sentence/vocabulary feedback**, and **longitudinal progress tracking**.

Works **100% out of the box** with zero external API keys using built-in multilingual linguistic analysis, Web Speech API recognition/synthesis, and a real-time 60fps SVG facial animation & viseme lip-sync engine — plus optional **Google Gemini 4 Hydrogen** (`@google/genai`) support if you supply an API key in Studio Settings.

---

## Live Website (Open in Browser)

**[Launch SpeakCraft AI Live → https://saikat123263.github.io/speakcraft-ai/](https://saikat123263.github.io/speakcraft-ai/)**

- Hosted directly on **GitHub Pages** and auto-deployed from `main` via GitHub Actions.
- Works immediately in Chrome, Edge, or any modern browser with zero installation.
- *(Want to run locally on `localhost` instead? Follow [Getting Started (Run Locally)](#getting-started-run-locally) below first — `localhost:5173` only works while the Vite dev server is running.)*

---

## Core Features

1. **Multiple Languages (8 Languages)**
   - Practice in **English**, **Spanish (Español)**, **French (Français)**, **German (Deutsch)**, **Japanese (日本語)**, **Hindi (हिन्दी)**, **Bengali (বাংলা)**, and **Mandarin Chinese (中文)**.
   - Includes localized coach openers, starter prompts, cultural communication tips, localized filler detection, and BCP-47 speech recognition/synthesis voice selection.

2. **AI Animated Humans**
   - **4 distinct animated human coaches** (*Elena Vance*, *Marcus Sterling*, *Sofia Morales*, *Kenji Takahashi*) rendered in a 60fps `requestAnimationFrame` studio viewport with natural breathing, randomized blinking, iris micro-saccades & gaze shifts, expressive eyebrows/smiles, listening head nods, and **real-time viseme lip-sync** synchronized to speech playback.

3. **Interactive Conversation (Voice & Text)**
   - Practice across **Daily Conversation**, **Job Interviews**, **Public Speaking**, and **Social Communication** (plus custom scenario prompts).
   - Switch seamlessly between **Voice Mode** (Web Speech API live microphone + audio level meter + WPM telemetry) and **Text Mode**.

4. **Communication Assessment**
   - Generates a **0–100 overall score**, CEFR readiness band, and **6-dimension radar profile** covering **Fluency**, **Confidence**, **Grammar**, **Vocabulary**, **Pronunciation**, and **Clarity**.

5. **Error Analysis**
   - Highlights issues directly inside your sentences across four categories: **Grammar Errors**, **Word Usage & Collocations**, **Hesitation & Fillers**, and **Unclear / Hedging Sentences**.

6. **Personalized Feedback**
   - Side-by-side **Original → Corrected → Elevated** sentence rewrites (with one-click coach audio playback), **Vocabulary Upgrades**, and **Targeted Practice Drills** tailored to your lowest-scoring dimensions.

7. **Progress Tracking**
   - Tracks score progression across sessions with interactive multi-metric SVG trajectory charts, recurring weakness breakdowns, WPM trends, and a full clickable session history archive with JSON export.

---

## Working Flow

### 1. End-to-End User & Data Flow

```mermaid
flowchart TD
    A["1. Studio Setup\nSelect Language, Proficiency Level,\nAI Human Coach & Topic/Scenario"] --> B["2. Interactive Conversation\nVoice Mode (Web Speech STT + Mic Meter)\nor Text Mode + Starter Hints"]
    B --> C["3. AI Coach Response Engine\nBuilt-in Multilingual Coach\n(or Optional Gemini 4 Hydrogen)"]
    C --> D["4. Animated Human Studio\n60fps SVG Face + Viseme Lip-Sync\n+ Web Speech TTS Playback"]
    D -->|Next Turn| B
    B -->|Finish & Assess| E["5. Assessment & Error Analyzer\n6-Dimension Scoring + Inline Error Spans\n+ Sentence Rewrites & Vocab Upgrades"]
    E --> F["6. Persistent Progress Store\nlocalStorage History, Score Trajectory,\nWeakness Trends & Targeted Drills"]
    F -->|Practice Weak Area Next| A
```

### 2. Step-by-Step Working Pipeline

1. **Session Configuration (`PracticeStudio.tsx` + `src/data/*`)**
   - The user picks one of **8 languages** (`languages.ts`), **proficiency level** (`beginner`, `intermediate`, `advanced`), **AI coach** (`characters.ts`), and **topic/scenario** (`scenarios.ts`), or enters a custom scenario prompt.
   - Switching any configuration resets the studio cleanly and loads the coach's localized greeting in the target language.

2. **Dual-Mode Input & Speech Telemetry (`speechService.ts`)**
   - **Voice Mode:** Uses browser `SpeechRecognition` / `webkitSpeechRecognition` with the selected language's BCP-47 tag plus a Web Audio API `AnalyserNode` microphone meter. Captures live interim text, final transcripts, recognition confidence (`0..1`), turn duration, and words-per-minute (WPM).
   - **Text Mode:** Tracks composing duration and lets users type freely or insert localized starter prompts.

3. **Conversational AI & Expression Selection (`conversationEngine.ts`)**
   - **Built-in Engine (Default):** Evaluates each user turn for quick inline mistakes, extracts context keywords, tracks turn progression across scenario follow-ups, chooses a responsive `CharacterExpression` (`encouraging`, `impressed`, `curious`, `emphatic`), and attaches a subtle coaching tip.
   - **Optional Gemini 4 Hydrogen Mode:** When a Gemini API key is configured in **Settings** (`VITE_GEMINI_API_KEY` or browser `localStorage`), `conversationEngine.ts` dynamically loads `@google/genai` and calls `ai.interactions.create({ model: 'gemini-4-hydrogen', previous_interaction_id, response_format })` for stateful multi-turn dialogue and LLM-powered assessment, falling back cleanly to the built-in engine on error.

4. **Real-Time Animated Human Rendering (`AnimatedCoach.tsx`)**
   - When the AI coach speaks, `speechService.speak()` matches the best system/neural voice for the chosen language and character pitch/rate, emitting real-time **viseme frames** (`openness`, `width`, `roundness`) from `onboundary` events and character-level phoneme timelines.
   - A `requestAnimationFrame` loop interpolates facial bones and SVG paths at 60fps: chest breathing, idle sway, randomized blinking, iris micro-saccades, listening head nods, eyebrow tilt, smile curves, and articulated lip/teeth/jaw motion.

5. **Linguistic Error Analysis & 6-Dimension Assessment (`analyzer.ts` + `AssessmentReport.tsx`)**
   - Clicking **Finish & Assess** evaluates every user turn across 4 error categories (**Grammar**, **Word Usage**, **Hesitation / Fillers**, **Unclear / Hedging**) and computes:
     - **Fluency, Confidence, Grammar, Vocabulary, Pronunciation, Clarity** (`0–100` each) and overall CEFR readiness band.
     - **Ordered Sentence Rewrites:** Applies fixes longest-span-first (avoiding partial replacement collisions) to produce side-by-side **Original → Corrected → Elevated** sentences with one-click voice playback.
     - **Vocabulary Upgrades & Action Drills:** Suggests sharper alternatives for generic words and generates 3 drills targeting the user's lowest-scoring dimensions.

6. **Longitudinal Progress Tracking (`storage.ts` + `ProgressTracker.tsx`)**
   - Every completed session is saved to `localStorage` alongside optional starter baseline sessions (`seedSessions.ts`, clearable anytime).
   - `computeProgressSummary()` aggregates score deltas, active practice days, average WPM, recurring error counts, and per-dimension trajectories into interactive SVG line charts and a clickable session archive.

---

## Project Structure

```text
speakcraft-ai/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── .env.example
└── src/
    ├── App.tsx                     # Root state, navigation & workspace coordinator
    ├── types/communication.ts      # Core TypeScript domain models
    ├── data/
    │   ├── languages.ts            # 8 languages, fillers, hints, cultural tips
    │   ├── characters.ts           # 4 animated human coach profiles & openers
    │   ├── scenarios.ts            # Daily, Interview, Public Speaking & Social scenarios
    │   └── seedSessions.ts         # Optional sample starter history
    ├── engine/
    │   ├── speechService.ts        # Web Speech STT/TTS, visemes & voice selection
    │   ├── conversationEngine.ts   # Built-in dialogue + optional Gemini 4 Hydrogen
    │   ├── analyzer.ts             # Error detection, 6-dim scoring, rewrites & drills
    │   ├── storage.ts              # localStorage persistence & progress aggregation
    │   └── __tests__/              # Vitest unit test suites
    └── components/
        ├── Navbar.tsx              # Top navigation & engine indicator
        ├── AnimatedCoach.tsx       # 60fps animated SVG human studio engine
        ├── PracticeStudio.tsx      # Setup ribbon, coach stage & voice/text chat
        ├── AssessmentReport.tsx    # Radar chart, error highlights & feedback cards
        ├── ProgressTracker.tsx     # Score trajectory, weakness bars & archive
        ├── CoachGallery.tsx        # Multilingual coach & voice preview gallery
        └── SettingsModal.tsx       # Gemini key, voice picker & JSON export
```

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Speech & Audio:** Browser Web Speech API (`SpeechRecognition` + `SpeechSynthesis`) & Web Audio API mic meter
- **Optional LLM Upgrade:** `@google/genai` (`gemini-4-hydrogen` via `ai.interactions.create`)
- **Testing:** Vitest

---

## Getting Started (Run Locally)

If you cloned the repository and want to run it locally instead of using [the live GitHub Pages site](https://saikat123263.github.io/speakcraft-ai/), make sure you `cd` into the folder containing `package.json` and start the Vite dev server:

```bash
git clone https://github.com/saikat123263/speakcraft-ai.git
cd speakcraft-ai
npm install
npm run dev
```

While `npm run dev` is running in your terminal, open `http://localhost:5173/` in your browser (opening `localhost:5173` without starting `npm run dev` will show `ERR_CONNECTION_REFUSED`).

### Available Scripts

- `npm run dev` — Start the Vite development server
- `npm run build` — Run TypeScript typechecking (`tsc --noEmit`) and production bundle build
- `npm run test` — Run the Vitest unit test suite
- `npm run preview` — Preview the production build locally

### Optional: Enable Live Gemini 4 Hydrogen Mode

1. Copy `.env.example` to `.env` and set `VITE_GEMINI_API_KEY=your_key`, **or**
2. Click the **Settings** button in the app navbar and paste your Gemini API key (stored only in browser `localStorage`).
