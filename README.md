<div align="center">

# UTTI // URIYADI

**A blindfolded South Indian courtyard pot-breaking game built with spatial audio and crowd deduction.**

[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7_Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Canvas 2D](https://img.shields.io/badge/HTML5-Canvas_2D-E34F26?style=flat-square&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
[![Web Audio](https://img.shields.io/badge/Web_Audio-Hybrid_Spatial-F59E0B?style=flat-square)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)](./LICENSE)

<br />

<img src="./docs/screenshots/courtyard-banner.gif" alt="UTTI // URIYADI animated festival courtyard" width="840" />

<br />

[![Play Live on Vercel](https://img.shields.io/badge/Play_Live_on_Vercel-e8521a?style=for-the-badge&logo=vercel&logoColor=white)](https://utti-uriyadi.vercel.app/)

*Headphones are worth wearing for the stereo rope creaks and shouting crowd. If you play on mute, the Top-Rope Radar and crowd bubbles still give you everything you need to win.*

</div>

> Someone knots a cloth over your eyes and spins you three times. The courtyard goes dark, the street drums kick in, and the whole colony starts shouting at once. Half of them are trying to help. Your backbench cousins are calling the wrong side just to watch you whiff. Overhead, the pulley rope creaks under a clay pot filled with turmeric water. One bamboo stick. Three swings.

---

## Overview & Festival Concept

During **Krishnashtami, Sankranti, Pongal, and Onam**, neighborhoods across South India hang a clay pot overhead for *Utti Kottadam / Uriyadi*. Someone puts on a blindfold, gets spun around, and tries to smash the swinging pot with a bamboo stick while relatives yell advice, splash turmeric water, and yank the pulley rope higher whenever the swing looks close.

Most browser pot-breaking games reduce that to clicking a moving target. I wanted to build around the actual parts that make the street game funny and tense: losing track of where the pot is after the spin, trying to figure out which friends are telling the truth, and waiting out a pulley yank when you only have **3 swings** left.

Every round starts with a quick **3x courtyard spin** before a woven blindfold drops over the screen. From there you track the pot through stereo rope creaks, a visual radar along the top rope, rare **Eagle Vision** peeks, and 4 neighborhood factions where some groups are secretly trying to mess you up.

**Project objectives:**
- Turn *Utti Kottadam / Uriyadi* into a playable 3-round arcade game rooted in Telugu, Tamil, and Malayalam festival culture.
- Keep the simulation physics, AI, and particle math in pure TypeScript (`src/engine/`) with zero React imports.
- Make every round fair on mute using visual radar pulses, Miss Ghost outlines, and English sub-labels on every regional callout.

---

## Visual Showcase

| Hero Splash Screen | Per-Round "Get Ready!" Briefing |
| :---: | :---: |
| ![Hero Splash Screen](./docs/screenshots/01-title.png) | ![Round 1 Get Ready Briefing Card](./docs/screenshots/01b-round-briefing.png) |
| **Sunlit Courtyard & Pulley Rig** | **Blindfolded Play, Stick & Top-Rope Radar** |
| ![Sunlit Courtyard Spin Intro](./docs/screenshots/02-courtyard-spin.png) | ![Blindfold Gameplay](./docs/screenshots/03-blindfold-gameplay.png) |
| **Eagle Vision Sonar Peek** | **Round 3 Dual Pots: Gold True vs Grey Decoy** |
| ![Eagle Vision Flash](./docs/screenshots/04-eagle-vision.png) | ![Round 3 Dual-Pot Eagle Vision](./docs/screenshots/05-round3-decoy.png) |
| **Round Clear Summary & Faction Reveal** | **Mobile Portrait Handheld Deck (390x844)** |
| ![Round Clear Modal](./docs/screenshots/06-round-clear.png) | <img src="./docs/screenshots/07-mobile-arcade.png" alt="Mobile Portrait Handheld Deck" width="210" /> |

---

## Gameplay Mechanics & Controls

### 3-Round Festival Progression
- **Round 1: Sankranti / Krishnashtami Courtyard (Telugu, 30s).** One clay pot, moderate pendulum swing, gentle pulley yanks. Two Honest factions shout accurate advice while one Troll faction tries to steer you off target.
- **Round 2: Pongal Street Chaos (Tamil, 28s).** Faster swings, quicker pulley yanks, and two Honest factions competing against two Troll factions. Rivals also fling cold turmeric water every few seconds, soaking a round patch of the blindfold so you get a brief `0.45s` peek through the cloth.
- **Round 3: Onam Grand Finale (Malayalam, 30s).** Adds live courtyard wind gusts and a second hanging pot: a hollow straw decoy. Hitting the decoy wastes one swing and flashes `HOLLOW DECOY` without clearing the blindfold.

### Core Mechanics
- **Pulley & Pendulum Physics:** The pot swings horizontally on a pendulum while a 4-state pulley loop (`LOW_STRIKE_ZONE` -> `YANKING_UP` -> `HIGH_SAFE_ZONE` -> `DROPPING`) pulls it out of reach. Swinging when it sits too high misses underneath.
- **Crowd Factions & Live `480 Hz` Tune-Out:** Four factions (**Colony Elders**, **Akka Squad**, **Backbench Cousins**, and **Street Boys**, rotating through 16 local names) are secretly assigned Honest or Troll roles each round. Click or tap any faction's speech bubble to stamp **`[TUNED OUT]`**. In Web Audio, that immediately sends the whole faction's voice clips through a `480 Hz` low-pass filter at `0.15` gain so they fade into muffled background chatter.
- **Eagle Vision (3 charges, `3.5s` cooldown):** Fires an expanding golden sonar ring for `0.65s`. The live street drums drop down to a `420 Hz` muffled filter (`0.08` gain), the cloth thins under an indigo veil, the **True Clay Pot glows gold** with its strike-zone arc, and Round 3's **Hollow Decoy stays cold grey**.
- **Mute-Proof Radar & Miss Ghosts:** Along the top rope, tight bright gold pulses mean the pot is low enough to strike; faint wide ripples mean it is yanked high; cold-silver dashed ticks mark the decoy in Round 3. Every miss flashes a `0.5s` chalk outline of where the pot actually was alongside a `1.1s` hint toast (`TOO HIGH`, `WHIFFED LEFT`, or `WHIFFED RIGHT`).
- **Scoring & Ranks:** Clearing a round pays `+500` base, `+25/s` remaining time, `+150` per unused swing, `+100` per unused Eagle Vision charge, `+100` per Troll faction muted, and `-50` per Honest faction muted. Grades (`S` >= 3600, `A` >= 2800, `B` >= 2000, `C` below) and your best score persist in `localStorage` under `utti_uriyadi_best_v1`.

### Controls

| Action | Desktop | Mobile |
| :--- | :--- | :--- |
| **Aim Stick** | `Mouse X` · `A` / `D` · `←` / `→` | Drag Aim Rail (portrait) or canvas (landscape) |
| **Swing Bamboo** *(3 per round)* | `Left-Click` · `Space` | `SWING STICK` button or quick canvas tap |
| **Eagle Vision** *(3 charges, `3.5s` CD)* | `Right-Click` · `Shift` · `E` | `EAGLE VISION` thumb button |
| **Tune Out a Faction** | Click any speech bubble | Tap any speech bubble |
| **Retry Round** | `R` | `Retry Round` button on fail summary |
| **Mute / Unmute Audio** | `M` · speaker icon | Speaker icon in top bar |
| **Close Help Modal** | `Esc` | Close button or tap backdrop |

---

## Tech Stack & Architecture

- **Frontend:** React 18, TypeScript 5.7 (strict), Vite 6, Tailwind CSS 4, `lucide-react`
- **Rendering:** HTML5 Canvas 2D with DPR scaling and cover-fit pole/pulley coordinate mapping
- **Audio:** Web Audio API combining recorded festival SFX, static voice MP3s, `StereoPannerNode`, `BiquadFilterNode`, `WaveShaperNode`, a procedural `110ms` courtyard slapback convolver, and procedural synth fallbacks
- **AI-assisted tooling:** Developed with AI coding assistance, generated courtyard artwork, and offline Sarvam AI (`bulbul:v3`) voice synthesis for the static regional clip pack. No AI API runs in the browser, and no keys are needed to play or build.

### Why It Is Split This Way
Keeping `src/engine/` free of React imports means the fixed `60 Hz` loop, pendulum math, pulley state machine, crowd roles, and particle physics stay easy to read, test, and tweak without rerendering UI trees every frame. React only receives throttled state snapshots for the top bar, bubbles, briefing cards, and summary modals.

On the audio side, `street-drums-loop.mp3` ramps playback speed from `1.00x` to `1.12x` in the final 12 seconds, ducks when a directional shout plays, and drops to `420 Hz` during Eagle Vision. At the moment of impact on a winning hit, a single-fire guard locks out duplicates, all stale pre-hit voices fade out in `60ms`, `pot-shatter.mp3` lands clean at `t+0ms`, celebration drums and crowd roar enter at `t+160–180ms`, and 2 to 3 non-repeating `win_*` shouts stagger across left, center, and right so they never pile up into noise.

```mermaid
flowchart LR
  subgraph UI["src/ui/ (Warm Teak & Brass React UI)"]
    App["App.tsx (Responsive Stage)"]
    Title["TitleScreen"]
    Briefing["RoundBriefing"]
    HUD["TopBar & TunedOutChips"]
    Bubbles["CrowdBubbles"]
    Mobile["MobileControls"]
    Summary["RoundSummary & HowToPlay"]
  end

  subgraph Engine["src/engine/ (Pure TS, Zero React)"]
    Loop["GameLoop (Fixed 60Hz)"]
    Physics["PotPhysics"]
    Crowd["CrowdAI"]
    Particles["ParticleSystem"]
  end

  subgraph Renderer["src/renderer/ (Canvas 2D)"]
    Court["CourtyardRenderer"]
    Pot["PotRenderer"]
    Stick["StickRenderer"]
    Blind["BlindfoldRenderer"]
    PartR["ParticleRenderer"]
  end

  subgraph Audio["src/audio/ (Hybrid Web Audio)"]
    AE["AudioEngine"]
    VB["VoiceBank (66 Clips)"]
    SPA["SpatialPotAudio"]
    PS["PercussionSynth"]
  end

  Data["src/data/culturalData.ts"]

  App -->|Inputs| Loop
  Loop -->|Throttled State| UI
  Loop --> Physics & Crowd & Particles
  Data --> Crowd & Loop
  Loop -->|Render Frame| Court & Pot & Stick & Blind & PartR
  Loop -->|Events & Sync| AE
  AE --> VB & SPA & PS
```

### Project Structure

```text
utti-uriyadi/
├── docs/
│   ├── SPEC.md                 # Initial design spec
│   └── screenshots/            # 1 animated banner GIF + 8 PNG screenshots
├── public/
│   ├── favicon.svg             # Terracotta Uriyadi pot tab icon
│   └── assets/
│       ├── courtyard-bg.jpg    # Optimized 2688x1512 courtyard painting
│       ├── courtyard-title.gif # Animated title screen backdrop
│       ├── sfx/                # Street drums, pot shatter, crowd roar, celebration drums
│       └── voices/             # 48 directional + 18 reaction clips (12 actors)
├── src/
│   ├── engine/                 # Pure TypeScript simulation (zero React imports)
│   │   ├── CrowdAI.ts
│   │   ├── GameLoop.ts
│   │   ├── ParticleSystem.ts
│   │   ├── PotPhysics.ts
│   │   └── types.ts
│   ├── renderer/               # Modular HTML5 Canvas 2D renderers
│   │   ├── BlindfoldRenderer.ts
│   │   ├── CourtyardRenderer.ts
│   │   ├── EagleVisionFx.ts
│   │   ├── ParticleRenderer.ts
│   │   ├── PotRenderer.ts
│   │   ├── SpinCamera.ts
│   │   └── StickRenderer.ts
│   ├── audio/                  # Hybrid Web Audio engine, VoiceBank & spatial cues
│   │   ├── AudioEngine.ts
│   │   ├── audioUtils.ts
│   │   ├── PercussionSynth.ts
│   │   ├── SpatialPotAudio.ts
│   │   └── VoiceBank.ts
│   ├── data/
│   │   └── culturalData.ts     # Round configs, 4 factions (16 names), regional lines
│   ├── ui/                     # Warm teak & brass React HUD, briefing cards, and mobile arcade controls
│   │   ├── CrowdBubbles.tsx
│   │   ├── HowToPlayModal.tsx
│   │   ├── MobileControls.tsx
│   │   ├── RoundBriefing.tsx
│   │   ├── RoundSummary.tsx
│   │   ├── TitleScreen.tsx
│   │   ├── TopBar.tsx
│   │   └── TunedOutChips.tsx
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── LICENSE
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Local Setup & Commands

No `.env` file or API keys are required. Everything ships statically inside `public/assets/`.

```bash
git clone https://github.com/ironrdt001-tech/utti-uriyadi.git
cd utti-uriyadi
npm install
npm run dev      # Local dev server (Vite)
npm run build    # Type-check with tsc and bundle for production
```

---

## Credits, Assets & License

- **Code & Design:** Solo build by **Aryan Vishwakarma** for the SRM University-AP Unstop Igniters Club Festival Game Development Challenge.
- **Cultural Inspiration:** Traditional South Indian *Utti Kottadam / Uriyadi* courtyard games celebrated during Krishnashtami, Sankranti, Pongal, and Onam.
- **Courtyard Artwork & Banner:** Generated festival courtyard illustration (`courtyard-bg.jpg` and `courtyard-title.gif`).
- **Festival Audio (`public/assets/sfx/`):** Trimmed, high-pass filtered, and loudness-normalized street drum, clay pot shatter, celebration drum, and live crowd roar recordings.
- **Regional Voice Cast (`public/assets/voices/`):** 12-actor, 66-clip Telugu, Tamil, and Malayalam pack generated offline with **Sarvam AI (`bulbul:v3`)** and bundled as static MP3 files.
- **Libraries & Fonts:** [`lucide-react`](https://lucide.dev/), [Tailwind CSS](https://tailwindcss.com/), and [Google Fonts](https://fonts.google.com/) (`Outfit` and `Space Grotesk`).
- **License:** Released under the [MIT License](./LICENSE) (`Copyright (c) 2026 Aryan Vishwakarma`).
