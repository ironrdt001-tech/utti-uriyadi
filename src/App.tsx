import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioEngine } from './audio/AudioEngine';
import { GameLoop } from './engine/GameLoop';
import {
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type FactionId,
  type GameState,
} from './engine/types';
import { BlindfoldRenderer } from './renderer/BlindfoldRenderer';
import { CourtyardRenderer } from './renderer/CourtyardRenderer';
import { ParticleRenderer } from './renderer/ParticleRenderer';
import { PotRenderer } from './renderer/PotRenderer';
import { getSpinPanX } from './renderer/SpinCamera';
import { StickRenderer } from './renderer/StickRenderer';
import { CrowdBubbles } from './ui/CrowdBubbles';
import { HowToPlayModal } from './ui/HowToPlayModal';
import { RoundSummary } from './ui/RoundSummary';
import { TitleScreen } from './ui/TitleScreen';
import { TopBar } from './ui/TopBar';
import { TunedOutChips } from './ui/TunedOutChips';

/**
 * Root thin React shell hosting the responsive full-bleed 16:9 HTML5 Canvas 2D
 * stage and frosted-glass HUD overlays. All simulation, physics, AI, particles,
 * and procedural Web Audio stay cleanly decoupled in `src/engine/` & `src/audio/`.
 */
export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameLoopRef = useRef<GameLoop | null>(null);
  const audioEngineRef = useRef<AudioEngine | null>(null);

  const [gameState, setGameState] = useState<GameState | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  const showHelpRef = useRef(false);
  showHelpRef.current = showHelp;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const audioEngine = new AudioEngine();
    audioEngineRef.current = audioEngine;

    const courtyardRenderer = new CourtyardRenderer('/assets/courtyard-bg.jpg');
    const potRenderer = new PotRenderer();
    const stickRenderer = new StickRenderer();
    const blindfoldRenderer = new BlindfoldRenderer();
    const particleRenderer = new ParticleRenderer();

    const syncCanvasResolution = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = WORLD_WIDTH * dpr;
      canvas.height = WORLD_HEIGHT * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncCanvasResolution();

    const renderFrame = (state: GameState, dt: number) => {
      // Drive living crowd murmur, spatialized rope-creaks & Parai drum pulse.
      audioEngine.update(state, dt, showHelpRef.current);

      ctx.save();
      ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      if (state.screenShake > 0.01) {
        const mag = state.screenShake * 12;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Layers 1-3: sunlit scene (courtyard + pulleys + pots + shatter FX).
      // The spin-intro pan moves the whole scene together so everything stays welded.
      ctx.save();
      const panX = getSpinPanX(state);
      if (panX !== 0) ctx.translate(panX, 0);
      courtyardRenderer.renderBackground(ctx, state);
      potRenderer.renderPots(ctx, state);
      particleRenderer.renderParticles(ctx, state);
      ctx.restore();

      // 4. Woven blindfold, turmeric peek, Eagle Vision veil, radar, crowd FX.
      blindfoldRenderer.renderOverlay(ctx, state);

      // 5. Eagle Vision blazing gold True Pot vs cold grey Decoy (above veil).
      potRenderer.renderEagleVisionPots(ctx, state);

      // 6. Straw/dust puff when the Decoy is struck while blindfolded.
      particleRenderer.renderDecoyForeground(ctx, state);

      // 7. Bamboo stick ABOVE the blindfold so stance & swing arc are always visible.
      stickRenderer.renderStick(ctx, state);

      // 8. Miss Ghost chalk outline + directional hint toast + "HOLLOW DECOY!" flash.
      potRenderer.renderMissGhost(ctx, state);

      ctx.restore();
    };

    const loop = new GameLoop({
      onRender: renderFrame,
      onStateChange: setGameState,
      onSpinIntro: () => audioEngine.playSpinIntro(),
      onSwing: () => audioEngine.playStickSwing(),
      onHitTrue: () => audioEngine.playPotShatter(),
      onHitDecoy: (willFail) => audioEngine.playDecoyHit(willFail),
      onWhiff: (willFail) => audioEngine.playWhiff(willFail),
      onRoundFail: () => audioEngine.playRoundFail(),
      onEagleVision: () => audioEngine.playEagleVision(),
      onTurmericSplash: () => audioEngine.playTurmericSplash(),
      onCrowdShout: (payload) => audioEngine.playCrowdShout(payload),
      onTuneOut: (factionId) => audioEngine.playTuneOut(factionId),
      onStopVoices: () => audioEngine.stopVoices(),
    });
    gameLoopRef.current = loop;
    loop.start();

    window.addEventListener('resize', syncCanvasResolution);

    return () => {
      window.removeEventListener('resize', syncCanvasResolution);
      loop.stop();
      audioEngine.dispose();
      gameLoopRef.current = null;
      audioEngineRef.current = null;
    };
  }, []);

  // Stop active crowd voices cleanly whenever the How to Play modal pauses play.
  useEffect(() => {
    if (showHelp) {
      audioEngineRef.current?.stopVoices();
    }
  }, [showHelp]);

  // Keyboard bindings for stance movement, stick swing, Eagle Vision, and modal close.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const loop = gameLoopRef.current;
      if (!loop) return;

      if (e.code === 'Escape') {
        setShowHelp(false);
        return;
      }

      if (showHelp) return;

      if (
        e.code === 'KeyA' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        audioEngineRef.current?.unlock();
        loop.setKeyDown(e.code, true);
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) {
          audioEngineRef.current?.unlock();
          loop.triggerSwing();
        }
      } else if (
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight' ||
        e.code === 'KeyE'
      ) {
        if (!e.repeat) {
          audioEngineRef.current?.unlock();
          loop.triggerEagleVision();
        }
      } else if (e.code === 'KeyM') {
        if (!e.repeat) {
          const audio = audioEngineRef.current;
          if (audio) {
            audio.unlock();
            loop.setMuted(audio.toggleMute());
          }
        }
      } else if (e.code === 'KeyR') {
        if (!e.repeat) {
          const phase = loop.getState().phase;
          if (phase === 'ROUND_FAIL' || phase === 'PLAYING') {
            audioEngineRef.current?.unlock();
            loop.retryRound();
          }
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      gameLoopRef.current?.setKeyDown(e.code, false);
    };

    const handleWindowBlur = () => {
      gameLoopRef.current?.clearKeys();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [showHelp]);

  const mapClientXToWorld = useCallback((clientX: number): number => {
    const canvas = canvasRef.current;
    if (!canvas) return WORLD_WIDTH * 0.5;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return WORLD_WIDTH * 0.5;
    return ((clientX - rect.left) / rect.width) * WORLD_WIDTH;
  }, []);

  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (showHelp) return;
      gameLoopRef.current?.setPointerWorldX(mapClientXToWorld(e.clientX));
    },
    [mapClientXToWorld, showHelp]
  );

  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (showHelp) return;
      audioEngineRef.current?.unlock();
      if (e.button === 0) {
        gameLoopRef.current?.triggerSwing();
      } else if (e.button === 2) {
        gameLoopRef.current?.triggerEagleVision();
      }
    },
    [showHelp]
  );

  const handleToggleMute = useCallback(() => {
    const audio = audioEngineRef.current;
    if (!audio) return;
    audio.unlock();
    const nextMuted = audio.toggleMute();
    gameLoopRef.current?.setMuted(nextMuted);
  }, []);

  const handleTuneOut = useCallback((factionId: FactionId) => {
    audioEngineRef.current?.unlock();
    gameLoopRef.current?.tuneOutFaction(factionId);
  }, []);

  // Spin-intro banner fades out as the woven cloth snaps down.
  const spinProgress =
    gameState && gameState.phase === 'SPIN_INTRO'
      ? 1 - gameState.spinIntroTimer / gameState.spinIntroDuration
      : 0;
  const spinBannerOpacity = Math.max(0, Math.min(1, 1 - (spinProgress - 0.55) / 0.17));

  return (
    <main className="flex h-screen w-screen items-center justify-center bg-stone-950">
      {/* Full-bleed 16:9 game stage (letterboxes only on non-16:9 screens) */}
      <div
        className="relative aspect-video w-full max-h-screen max-w-[177.78vh] overflow-hidden bg-stone-900"
        onContextMenu={(e) => e.preventDefault()}
      >
        <canvas
          ref={canvasRef}
          className={`block h-full w-full ${
            gameState?.phase === 'PLAYING' ? 'cursor-crosshair' : 'cursor-default'
          }`}
          onPointerMove={handleCanvasPointerMove}
          onPointerDown={handleCanvasPointerDown}
        />

        {/* Thin HUD overlays */}
        {gameState && gameState.phase !== 'TITLE' && (
          <TopBar
            state={gameState}
            onToggleMute={handleToggleMute}
            onShowHelp={() => setShowHelp(true)}
            onTriggerEagleVision={() => {
              audioEngineRef.current?.unlock();
              gameLoopRef.current?.triggerEagleVision();
            }}
          />
        )}

        {/* Persistent "Tuned out" reminder chips */}
        {gameState && gameState.phase === 'PLAYING' && (
          <TunedOutChips factions={gameState.factions} />
        )}

        {/* Interactive crowd bubbles */}
        {gameState && gameState.phase === 'PLAYING' && (
          <CrowdBubbles
            callouts={gameState.callouts}
            onTuneOut={handleTuneOut}
          />
        )}

        {/* Spin intro banner (upper band so the hanging pot stays unobstructed) */}
        {gameState && gameState.phase === 'SPIN_INTRO' && (
          <div
            className="pointer-events-none absolute inset-x-0 top-[18%] flex justify-center"
            style={{ opacity: spinBannerOpacity }}
          >
            <div className="glass-panel rounded-2xl px-7 py-3 text-center">
              <div className="font-display text-xs font-bold uppercase tracking-[0.25em] text-amber-300">
                Round {gameState.roundConfig.roundNumber} · {gameState.roundConfig.festivalName}
              </div>
              <div className="mt-1 font-display text-2xl font-black text-amber-50">
                3× SPIN — BLINDFOLD ON!
              </div>
            </div>
          </div>
        )}

        {/* Festive pan-South Indian slow-mo shatter celebration callout */}
        {gameState && gameState.phase === 'CELEBRATION' && gameState.celebrationText && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <div className="animate-celebrate-pop text-center">
              <div
                className="font-display text-6xl font-black tracking-tight text-amber-200 drop-shadow-[0_6px_22px_rgba(0,0,0,0.75)] sm:text-7xl"
                style={{ WebkitTextStroke: '3px #7c2d12' }}
              >
                {gameState.celebrationText}
              </div>
              <div className="mt-1 inline-block rounded-full border border-amber-300/60 bg-stone-950/70 px-4 py-1 text-xs font-bold uppercase tracking-[0.2em] text-amber-300 backdrop-blur-sm">
                True Pot Shattered!
              </div>
            </div>
          </div>
        )}

        {/* Concise control hint (first 8s of Round 1) — top band so it never covers the stick */}
        {gameState &&
          gameState.phase === 'PLAYING' &&
          gameState.roundIndex === 0 &&
          gameState.roundPlayTime < 8 && (
            <div className="pointer-events-none absolute left-1/2 top-14 z-20 -translate-x-1/2 rounded-full border border-amber-300/20 bg-stone-950/70 px-4 py-1 text-[11px] font-medium text-amber-100/85 backdrop-blur-sm">
              Move: <span className="text-amber-300">Mouse / A-D</span> · Swing:{' '}
              <span className="text-amber-300">Click / Space</span> · Eagle Vision:{' '}
              <span className="text-amber-300">Right-Click / Shift / E</span>
            </div>
          )}

        {/* Title overlay */}
        {gameState && gameState.phase === 'TITLE' && (
          <TitleScreen
            bestScore={gameState.bestScore}
            onStart={() => {
              audioEngineRef.current?.unlock();
              gameLoopRef.current?.startNewGame();
            }}
            onShowHelp={() => setShowHelp(true)}
          />
        )}

        {/* Round Clear / Fail / Victory summary */}
        {gameState && (
          <RoundSummary
            state={gameState}
            onNextRound={() => {
              audioEngineRef.current?.unlock();
              gameLoopRef.current?.nextRound();
            }}
            onRetryRound={() => {
              audioEngineRef.current?.unlock();
              gameLoopRef.current?.retryRound();
            }}
            onPlayAgain={() => {
              audioEngineRef.current?.unlock();
              gameLoopRef.current?.startNewGame();
            }}
            onReturnToTitle={() => gameLoopRef.current?.returnToTitle()}
          />
        )}

        {/* How to Play modal */}
        <HowToPlayModal open={showHelp} onClose={() => setShowHelp(false)} />
      </div>
    </main>
  );
}
