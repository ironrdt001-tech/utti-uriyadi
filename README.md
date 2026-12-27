<div align="center">

# UTTI // URIYADI

**The Blindfolded South Indian Festival Courtyard Challenge**

*Hear the rope creak, pulse Eagle Vision, dodge flying turmeric water, and tune out lying neighborhood factions.*

[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7_Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Canvas 2D](https://img.shields.io/badge/HTML5-Canvas_2D-E34F26?style=flat-square&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
[![Web Audio](https://img.shields.io/badge/Web_Audio-Spatial_Hybrid-F59E0B?style=flat-square)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)](./LICENSE)

<br />

<img src="./docs/screenshots/courtyard-banner.gif" alt="UTTI // URIYADI animated sunlit festival courtyard banner" width="840" />

<br />

### **[Play Live on Vercel](https://utti-uriyadi.vercel.app)**

*(Best experienced with headphones for 3D stereo rope creaks and spatial crowd voices. Fully playable on mute via the Top-Rope Visual Radar.)*

</div>

---

## Cultural Roots & Game Concept

Across South India, sunlit village courtyards erupt during **Krishnashtami, Sankranti, Pongal, and Onam** for *Utti Kottadam / Uriyadi*: a joyful tradition where a blindfolded player swings a bamboo stick at a hanging clay pot while neighbors cheer, tease, splash turmeric water, and tug the pulley rope sky-high.

**UTTI // URIYADI** brings that festival tradition to the browser as a sensory and social-deduction arcade game. After a disorienting **3× courtyard spin**, a handloom woven blindfold snaps down. You have **3 bamboo stick swings**, **30 seconds**, and **3 Eagle Vision sonar pulses** to read the swinging pot through spatial audio, mute-proof visual radar, turmeric water peeks, and lying neighborhood factions.

### Project Objectives

- **Celebrate Living Cultural Heritage:** Turn South India's *Utti Kottadam / Uriyadi* tradition into an authentic, playful experience honoring Telugu, Tamil, and Malayalam festival flavor.
- **Demonstrate Clean, Modular Architecture:** Decouple simulation physics, AI, and particles (`src/engine/`, zero React dependencies) from Canvas 2D rendering, hybrid Web Audio, and thin React UI overlays.
- **Deliver Accessible, Mute-Proof Design:** Pair spatial 3D audio and regional voice acting with the Top-Rope Visual Radar, Miss Ghost outlines, and English sub-labels so every round is fair and completable with sound off.

---

## Signature Features & Engineering Highlights

- **Blindfolded Pulley & Pendulum Physics (`src/engine/`, zero React imports):**
  Fixed-timestep simulation driving length-coupled horizontal pendulum sway, a 4-state pulley operator (`LOW_STRIKE_ZONE` → `YANKING_UP` → `HIGH_SAFE_ZONE` → `DROPPING`), Round 3 courtyard wind gusts, and dual-pot choreography (True Pot vs Hollow Decoy). Swings only register inside the **Lower Strike Zone**; swinging while the pot is yanked high whiffs underneath.

- **Social Deduction & Live `480 Hz` Tune-Out Filtering:**
  Four South Indian neighborhood factions (**Backbench Cousins**, **Colony Elders**, **Akka Squad**, **Street Boys**, with 16 rotating local names) are secretly designated **HONEST** or **TROLL** every round. Honest neighbors call accurate directions relative to your stance; trolls invert Left/Right or bait you to strike when the pot is too high. **Click any speech bubble** to stamp **`[TUNED OUT]`**, routing that entire faction's voices live through a **`480 Hz` Web Audio low-pass filter at `0.15` gain** so trolls drop into muffled background chatter.

- **Hybrid Web Audio Engine (`src/audio/`):**
  - **Real-world festival recordings (`public/assets/sfx/`):** Seamless 150ms-crossfaded street drums loop (`street-drums-loop.mp3`) with a **dynamic panic tempo ramp (`1.00× → 1.12×`)** below 12s, instant terracotta impact (`pot-shatter.mp3`), live crowd roar (`crowd-celebration.mp3`), and celebratory percussion (`celebration-drums.mp3`).
  - **12-actor, 66-clip Telugu / Tamil / Malayalam voice bank (`public/assets/voices/`):** 48 urgent directional shouts (with subtle `WaveShaperNode` soft-clipping grit, close/distant depth variation, and up to 2 overlapping shouts) + 18 event reactions (wins, whiffs, fails, decoy laughs, splash laughs) driven by non-repeating Fisher-Yates **Shuffle-Bags** and routed through a procedural **110ms stereo outdoor courtyard slapback convolver** + dynamic voice ducking.
  - **Spatial rope cues & fallbacks:** `StereoPannerNode` pans wooden rope creaks relative to `(pot.x - stick.stanceX)`, shifts pitch upward when yanked high, and separates Round 3's deep clay True Pot from the Hollow Decoy's tinny clink, with automatic procedural Web Audio fallbacks if any clip has not decoded yet.

- **Assassin's Creed-Style Eagle Vision (`Right-Click` / `Shift` / `E`):**
  Smoothly drops the live street drums into a **`420 Hz` muffled focus state** (`0.08` gain), thins the woven cloth under a desaturated indigo veil, and fires an expanding golden sonar ring (`0.65s` window, `3.5s` cooldown, 3 charges) that lights up the **True Clay Pot in blazing Gold** (with rope & strike zone arc) and exposes Round 3's **Hollow Decoy in cold grey**.

- **Turmeric Water Splash Peeks & 100% Mute-Proof Playability:**
  In Rounds 2–3, rivals splash cold turmeric water (*"CHHAPP!"*), turning a feathered circular patch of the cloth translucent for `0.45s` with sliding yellow liquid streaks. Combined with the **Top-Rope Visual Radar** (tight bright gold pulses = LOW/strike; faint wide ripples = HIGH/wait; cold-silver dashed ticks = Decoy), bold **0.5s Miss Ghost chalk outlines** + `1.1s` directional hint toasts, and English sub-labels on every regional callout, the entire game is fully beatable on mute.

- **Slow-Mo Shatter Payoff & 3 Curated Rounds:**
  **Round 1** (*Sankranti Courtyard* · Telugu) → **Round 2** (*Pongal Street Chaos* · Tamil) → **Round 3** (*Onam Grand Finale* · Malayalam + Dual Pots & Wind Gusts). Clean True Pot hits trigger an `80ms` hitstop, tear the blindfold open, erupt with ~90 gravity/bounce particles (terracotta shards, turmeric splatters, white curd blobs, spinning gold coins), fire 2–3 staggered celebration shouts over the real crowd roar & drums, and persist high scores in `localStorage` (`utti_uriyadi_best_v1`).

---

## Controls

| Action | Input |
| :--- | :--- |
| **Move Stance (Left / Right)** | `Mouse X` · `A` / `D` · `←` / `→` |
| **Swing Bamboo Stick** *(3 per round)* | `Left-Click` · `Space` |
| **Eagle Vision Sonar** *(3 charges, 3.5s CD)* | `Right-Click` · `Shift` · `E` |
| **Tune Out Crowd Faction** *(+100 Troll / −50 Honest)* | `Click` any speech bubble |
| **Retry / Restart Current Round** | `R` |
| **Mute / Unmute Hybrid Audio** | `M` · Top bar speaker button |
| **Close How to Play Modal** | `Esc` |

---

## System Architecture

```mermaid
flowchart LR
  subgraph UI["src/ui/ (Thin React HUD)"]
    App["App.tsx (16:9 Stage Host)"]
    Title["TitleScreen"]
    Briefing["RoundBriefing"]
    HUD["TopBar & TunedOutChips"]
    Bubbles["CrowdBubbles"]
    Summary["RoundSummary & HowToPlay"]
  end

  subgraph Engine["src/engine/ (Pure TS, Zero React)"]
    Loop["GameLoop (Fixed 60Hz)"]
    Physics["PotPhysics (Pendulum + Pulley)"]
    Crowd["CrowdAI (Honest vs Troll)"]
    Particles["ParticleSystem"]
  end

  subgraph Renderer["src/renderer/ (HTML5 Canvas 2D)"]
    Court["CourtyardRenderer"]
    Pot["PotRenderer"]
    Stick["StickRenderer"]
    Blind["BlindfoldRenderer"]
    PartR["ParticleRenderer"]
  end

  subgraph Audio["src/audio/ (Hybrid Web Audio)"]
    AE["AudioEngine (Bus + Ducking)"]
    VB["VoiceBank (66 Clips + Convolver)"]
    SPA["SpatialPotAudio (StereoPanner)"]
    PS["PercussionSynth (Fallbacks + Bed)"]
  end

  Data["src/data/culturalData.ts"]

  App -->|Inputs| Loop
  Loop -->|Throttled State| UI
  Loop --> Physics & Crowd & Particles
  Data --> Crowd & Loop
  Loop -->|Render Frame| Court & Pot & Stick & Blind & PartR
  Loop -->|Events & Frame Sync| AE
  AE --> VB & SPA & PS
```

---

## Visual Showcase

| Hero Splash Screen | Per-Round "Get Ready!" Briefing |
| :---: | :---: |
| ![Hero Splash Screen](./docs/screenshots/01-title.png) | ![Round 1 Get Ready Briefing Card](./docs/screenshots/01b-round-briefing.png) |
| **Sunlit Courtyard & Welded Pulleys** | **Blindfold Gameplay, Stick & Top-Rope Radar** |
| ![Sunlit Courtyard Spin Intro](./docs/screenshots/02-courtyard-spin.png) | ![Blindfold Gameplay](./docs/screenshots/03-blindfold-gameplay.png) |
| **Assassin's Creed-Style Eagle Vision** | **Round 3 Dual Pots: Gold True vs Grey Decoy** |
| ![Eagle Vision Flash](./docs/screenshots/04-eagle-vision.png) | ![Round 3 Dual-Pot Eagle Vision](./docs/screenshots/05-round3-decoy.png) |

<div align="center">

**Round Clear & Balanced Faction Reveal**

<img src="./docs/screenshots/06-round-clear.png" alt="Round Clear Summary" width="520" />

</div>

---

## Project Structure

```text
utti-uriyadi/
├── docs/
│   ├── SPEC.md                 # Master game design specification
│   └── screenshots/            # Verified hero GIF & 7 gameplay screenshots
├── public/assets/
│   ├── courtyard-bg.jpg        # Optimized 2688×1512 sunlit festival courtyard
│   ├── courtyard-title.gif     # Animated Title Screen backdrop
│   ├── sfx/                    # Real street drums, shatter, crowd roar & celebration drums
│   └── voices/                 # 48 directional + 18 reaction clips (12 actors)
├── src/
│   ├── engine/                 # Pure TypeScript simulation (zero React imports)
│   ├── renderer/               # Modular HTML5 Canvas 2D renderers
│   ├── audio/                  # Hybrid Web Audio engine, VoiceBank & spatial rope audio
│   ├── data/                   # Round configs, 4 factions (16 names), regional banter
│   └── ui/                     # Thin frosted-glass React HUD overlays
├── LICENSE                     # MIT License
└── package.json
```

---

## Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/ironrdt001-tech/utti-uriyadi.git
cd utti-uriyadi

# 2. Install dependencies
npm install

# 3. Start development server
npm run dev

# 4. Type-check and build for production
npm run build
```

---

## Credits & Attribution

- **Game Engine, Physics, Renderers & Hybrid Audio Architecture:** Custom TypeScript + HTML5 Canvas 2D + Web Audio API built for the hackathon.
- **UI Libraries & Typography:** [`lucide-react`](https://lucide.dev/) for crisp HUD iconography, [Google Fonts](https://fonts.google.com/) (`Outfit` & `Space Grotesk`) for display and UI typography, and [Tailwind CSS](https://tailwindcss.com/) for frosted-glass overlay styling.
- **Courtyard Artwork & Animated Banner:** Custom generated South Indian festival courtyard illustration (`courtyard-bg.jpg` & `courtyard-title.gif`).
- **Real-World Festival Audio (`public/assets/sfx/`):** Trimmed, high-pass filtered, and LUFS-normalized South Indian festival street drum, terracotta pot shatter, and live crowd cheering recordings.
- **Regional Crowd Voice Cast (`public/assets/voices/`):** 12-actor, 66-clip Telugu, Tamil, and Malayalam festival callout & reaction pack synthesized via **Sarvam AI (`bulbul:v3`)**, processed offline and bundled statically as MP3s (zero runtime API calls or keys required).

---

<div align="center">
  <sub>Licensed under the <a href="./LICENSE">MIT License</a> · Made with craft for South Indian festival culture.</sub>
</div>
