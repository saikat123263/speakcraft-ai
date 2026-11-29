# SpeakCraft AI — Multilingual Communication Coach Studio

An interactive AI communication practice platform featuring **animated human coaches**, **8 supported languages**, **live voice & text conversations**, **6-dimension communication scoring**, **granular error analysis**, **personalized sentence/vocabulary feedback**, and **longitudinal progress tracking**.

Works **100% out of the box** with zero external API keys using built-in multilingual linguistic analysis, Web Speech API recognition/synthesis, and a real-time 60fps SVG facial animation & viseme lip-sync engine — plus optional **Google Gemini 4 Hydrogen** (`@google/genai`) support if you supply an API key in Studio Settings.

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

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Speech & Audio:** Browser Web Speech API (`SpeechRecognition` + `SpeechSynthesis`) & Web Audio API mic meter
- **Optional LLM Upgrade:** `@google/genai` (`gemini-4-hydrogen` via `ai.interactions.create`)
- **Testing:** Vitest

---

## Getting Started

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Available Scripts

- `npm run dev` — Start the Vite development server
- `npm run build` — Run TypeScript typechecking (`tsc --noEmit`) and production bundle build
- `npm run test` — Run the Vitest unit test suite
- `npm run preview` — Preview the production build locally

### Optional: Enable Live Gemini 4 Hydrogen Mode

1. Copy `.env.example` to `.env` and set `VITE_GEMINI_API_KEY=your_key`, **or**
2. Click the **Settings** button in the app navbar and paste your Gemini API key (stored only in browser `localStorage`).
