# UTTI // URIYADI — Master Game Specification

> **Note:** This document is the initial design specification; the final shipped build expanded on it with the hybrid real-world festival SFX and 66-clip Sarvam AI (`bulbul:v3`) regional voice bank documented in `../README.md`.

## 1. Concept & Identity
- **Title:** UTTI // URIYADI — The Blindfolded Festival Courtyard Challenge
- **Theme:** Pan-South Indian festival pot-breaking tradition (Telugu *Utti Kottadam* / Krishnashtami & Sankranti, Tamil *Uriyadi* / Pongal, Kerala *Uriyadi* / Onam).
- **Core Hook:** Instead of a generic click-the-pot game, the player is genuinely **blindfolded** after a 3× courtyard spin and must smash a swinging, pulley-yanked clay pot using **spatial audio + mute-proof rope radar**, **Assassin's Creed-style "Eagle Vision" sonar flashes**, **passive turmeric-water peeks**, and **social deduction against lying neighborhood factions** yelling conflicting directions from the crowd.

## 2. Tech Stack & Strict Architecture Rules
- **Stack:** Vite + React + TypeScript + Tailwind CSS + HTML5 Canvas 2D + Web Audio API (100% procedural audio, zero external MP3 dependencies).
- **Hosting:** Static build deployed on Vercel.
- **Separation of Concerns (Mandatory for Hackathon Rubric):**
  - `src/engine/` — Pure TypeScript game state machine, physics, crowd AI, particle system (ZERO React imports).
  - `src/audio/` — Web Audio API spatial panner (`StereoPannerNode`), procedural Parai/Dappu drum timer, rope creaks, stick whoosh, turmeric splash, clay shatter.
  - `src/renderer/` — Modular HTML5 Canvas 2D renderers (`CourtyardRenderer`, `PotRenderer`, `BlindfoldRenderer`, `StickRenderer`, `ParticleRenderer`).
  - `src/data/` — Round configs, 4 neighborhood factions with 16+ rotating local names, multi-language South Indian banter & English subtitles.
  - `src/ui/` — Thin frosted-glass React HUD overlays (`TitleScreen`, `TopBar`, `CrowdBubbles`, `RoundSummary`, `HowToPlayModal`).
- **Assets:** Single static background image `public/assets/courtyard-bg.jpg` (graceful procedural painted courtyard fallback if image hasn't loaded yet). All foreground motion (pulley wheels, taut rope, decorated clay pots, bamboo stick, blindfold cloth weave, lighting, particles) rendered cleanly on Canvas 2D.

## 3. Core Gameplay Loop
1. **3× Spin Intro (1.2s):** Sunlit courtyard + hanging pot visible briefly with a disorienting horizontal swirl before the dark woven blindfold snaps down.
2. **Stance & Stick Swing (Anti-Clicker Mechanic):**
   - Move stance horizontally (`Mouse X` or `A`/`D` / `ArrowLeft`/`ArrowRight`).
   - Swing bamboo stick upward (`Left-Click` or `Space`) in a snappy 120ms arc (350ms cooldown).
   - **Strike Zone Rule:** The stick ONLY hits pots inside the **Lower Strike Zone** (`y >= strikeZoneMinY`). If the unseen rope-puller has yanked the pot into the **High Zone**, even perfect horizontal alignment whiffs underneath (`"Too high — wait for the drop!"`).
   - **Limited Swings:** 3 swings per round (no spam clicking).
3. **Pulley & Pendulum Physics:**
   - The clay pot swings on a realistic horizontal pendulum while an unseen pulley operator periodically yanks the rope up (into the safe High Zone) and lowers it back into the Strike Zone.
   - Top wooden pulley wheels rotate and rope tension vibrates dynamically.
4. **"Eagle Vision" Sonar Focus (`Right-Click` or `Shift` / `E`):**
   - 3 charges per round, 3.5s cooldown.
   - Emits a golden expanding sonar ring across the blindfold; shifts the canvas into desaturated **Assassin's Creed indigo-dark vision for 0.65s**.
   - During the flash, the **True Clay Pot glows blazing Gold** (and in Round 3, the Hollow Decoy Pot glows dull Grey). Darkness snaps back while the pot keeps moving—forcing mental rhythm tracking AND exposing which crowd faction just lied.
5. **Passive Turmeric Water Splash Peek:**
   - Every ~7 seconds (Rounds 2–3), rivals splash cold turmeric water (`Chhapp!`) -> brief camera shake + yellow droplets streak down the cloth, turning a small circular wet patch translucent for 0.45s.
6. **Community Crowd & 4 Neighborhood Factions (Click-to-Tune-Out):**
   - 4 Factions with 4 rotating character names each (16 voices total):
     - **Backbench Cousins:** Chintu, Bunty, Sai, Vicky
     - **Colony Elders:** Thatha, Nannamma, Rao Garu, Ammamma
     - **Akka Squad:** Divya Akka, Kavya, Priya, Sneha
     - **Street Boys:** Kiran, Manoj, Karthik, Arjun
   - Every round secretly designates whole factions as **HONEST** or **TROLLS**.
   - **Honest voices** give accurate relative direction to the True Pot (`⬅️ Left`, `➡️ Right`, `🎯 Center—Strike!`, `⬆️ Too high—Wait!`).
   - **Troll voices** consistently invert Left/Right OR yell `🎯 Strike Now!` while the pot is yanked High.
   - Every bubble pairs an emoji arrow + authentic regional slang + tiny clear English subtitle (`⬅️ "Leftu raa!" [LEFT]`).
   - **Click-to-Tune-Out:** Clicking any speech bubble tunes out that entire faction for the round—shrinking and dimming their future bubbles into crossed-out background whispers.
7. **Mute-Proof Top-Rope Visual Radar:**
   - Subtle golden sound-wave arcs pulse along the top rope above the pot's approximate X position. Tight bright gold pulses = pot is low/hittable; faint wide pulses = pot is yanked high. 100% playable on mute.
8. **0.5s Miss Ghost Flash (Fairness Guarantee):**
   - On any missed swing, briefly flash a 0.5s chalk outline of where the pot actually was + a short directional hint (`"Whiffed slightly left!"` / `"Too high—wait for the drop!"`).
9. **Slow-Mo Shatter Payoff:**
   - Clean hit -> 80ms hitstop freeze -> blindfold tears away to the sunlit courtyard -> terracotta shards, bright yellow turmeric splash, white curd blobs, and spinning gold coins explode outward -> pan-South Indian celebration callout (`"KEKA HIT!"`, `"PODI GETHU!"`, `"PWOLI!"`, `"BHESH!"`).

## 4. Three Curated Rounds
- **Round 1 — Sankranti / Krishnashtami Courtyard (Telugu Flavor):** 1 Pot, moderate pendulum swing, slow gentle pulley dips, 1 Troll faction + 2 Honest factions, 30s timer, 3 swings, 3 Eagle Vision pulses.
- **Round 2 — Pongal Street Chaos (Tamil Flavor):** 1 Pot, faster swing + active pulley yanking, 2 Troll factions + 2 Honest factions, turmeric splash peeks active, 28s timer, 3 swings, 3 Eagle Vision pulses.
- **Round 3 — Onam Grand Finale (Malayalam + Pan-South Flavor):** **2 Pots** (1 True Pot glowing Gold in Eagle Vision with deep bass rope creak + 1 **Hollow Decoy Pot** glowing Grey with tinny clink—breaking the decoy bursts dry straw and wastes a swing!), wind-gust speed shifts, 2 Troll factions + 2 Honest factions, turmeric peeks, 30s timer, 3 swings, 3 Eagle Vision pulses.

## 5. Scoring & Persistence
- Per round: `Base (500)` + `Time Remaining × 25` + `Unused Swings × 150` + `Unused Eagle Vision × 100` + `Correctly Tuned-Out Troll Factions × 100` (penalty `-50` if tuning out an honest faction).
- Final Grade after Round 3 (`S` / `A` / `B` / `C`), high score persisted in `localStorage` under `utti_uriyadi_best_v1`, plus a Cultural Heritage end-card.
