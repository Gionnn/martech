# MarTech Assessment

A single-page Next.js app covering a 4-task marketing technology assessment. Everything runs in the browser — no backend, no API keys, no cost.

## Stack

- **Next.js 16** (App Router, Turbopack)
- **TensorFlow.js** — COCO-SSD + MobileNet v1, runs entirely client-side
- **shadcn/ui** + Tailwind CSS
- **TypeScript**

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev
```

Open http://localhost:3000.

> The first time you run an analysis in Task 1, the browser downloads the ML model weights (~6 MB from Google's CDN). Subsequent runs use the browser cache.

## Build for production

```bash
npm run build
npm run start
```

---

## Tasks

### Task 1 — Auto-Tag a Media Library

Upload images or videos (drag-and-drop or click). Two AI models analyse each file entirely in your browser:

- **COCO-SSD** — detects objects (person, laptop, dog, bottle…)
- **MobileNet v1** — classifies the scene (workspace, outdoor, food…)

Each file gets a set of tags covering objects, mood, dominant colours, orientation, and which social channels the dimensions fit. Videos are sampled at 4 points (0 %, 25 %, 50 %, 75 %) so scene changes are captured without analysing every frame.

Results can be exported as JSON. Any file you analyse here flows directly into Task 2.

---

### Task 2 — Natural-Language Media Browser

Search a library of tagged assets using plain English — *"outdoor landscape no text"*, *"minimal warm indoor"*, *"no portrait"*. Prefix a word with `no` or `-` to exclude it.

- Type filter (image / video) and orientation filter (landscape / portrait / square)
- Assets tagged in Task 1 are merged with 5 built-in sample photos
- Select multiple assets and export them as JSON

---

### Task 3 — Multi-Source Customer Pipeline

A written walkthrough of how to build a daily data pipeline that pulls from four sources (Quiz API, Shopify, Webinar registrations, CRM), deduplicates contacts, merges them into a single record per person, segments them, and fans out to email, SMS, and ad platforms.

Covers: identity resolution, normalisation rules, source-of-truth precedence, idempotency, failure handling, observability, and what a non-technical teammate sees each morning in Slack.

---

### Task 4 — AI Usage

Honest account of how GitHub Copilot (Claude Sonnet) was used during this build — what it helped with, where the decisions stayed with the developer, and two concrete mistakes it made that were caught before shipping.

Also includes five ideas for AI-powered tools that would be useful in a marketing team context.

---

## Project structure

```
app/
  page.tsx               # Main page — tab navigation, passes tagged assets Task 1 → 2
  layout.tsx
  globals.css

components/
  task1/MediaTagger.tsx  # File upload + TF.js analysis pipeline
  task2/MediaBrowser.tsx # NL search, filters, asset grid, preview
  task3/PipelineDoc.tsx  # Pipeline architecture document
  task4/AIReflection.tsx # AI usage reflection

lib/
  types.ts               # Shared TypeScript interfaces
  mediaAnalyzer.ts       # TF.js model loading + image/video analysis
  colorAnalyzer.ts       # Colour extraction, mood tags, smart name generation
  searchEngine.ts        # Keyword search with synonym expansion and negation
  sampleData.ts          # 5 pre-tagged sample assets (real picsum.photos images)

public/
  images/                # Static assets (pipeline architecture diagram)
```
