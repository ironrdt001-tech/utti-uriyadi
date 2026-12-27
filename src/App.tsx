import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioEngine } from './audio/AudioEngine';
import { GameLoop } from './engine/GameLoop';
import {
  PLAY_MAX_X,
  PLAY_MIN_X,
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
import { MobileControls } from './ui/MobileControls';
import { RoundBriefing } from './ui/RoundBriefing';
import { RoundSummary } from './ui/RoundSummary';
import { TitleScreen } from './ui/TitleScreen';
import { TopBar } from './ui/TopBar';
import { TunedOutChips } from './ui/TunedOutChips';

interface ViewportMode {
  isMobilePortrait: boolean;
  isMobileLandscape: boolean;
}

function detectViewportMode(): ViewportMode {
  if (typeof window === 'undefined') {
    return { isMobilePortrait: false, isMobileLandscape: false };
  }
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const narrow = window.innerWidth <= 900 || window.innerHeight <= 500;
  const isMobile = coarse || narrow;
  if (!isMobile) {
    return { isMobilePortrait: false, isMobileLandscape: false };
  }
  const portrait = window.innerHeight > window.innerWidth;
  return {
    isMobilePortrait: portrait,
    isMobileLandscape: !portrait,
  };
}

/**
 * Root thin React shell hosting the responsive 16:9 HTML5 Canvas 2D stage and
 * frosted-glass HUD overlays. Automatically adapts between:
 * - Desktop (`1280×720+`): identical full-bleed 16:9 experience.
 * - Mobile Portrait: docked Top HUD + full-width 16:9 stage + handheld Aim Rail deck.
 * - Mobile Landscape: fullscreen 16:9 stage + compact Top HUD + floating thumb buttons.
 */
export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameLoopRef = useRef<GameLoop | null>(null);
  const audioEngineRef = useRef<AudioEngine | null>(null);
  const touchStateRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  const [gameState, setGameState] = useState<GameState | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [briefingRound, setBriefingRound] = useState<1 | 2 | 3 | null>(null);
  const [viewport, setViewport] = useState<ViewportMode>(detectViewportMode);

  const showHelpRef = useRef(false);
  showHelpRef.current = showHelp;
  const briefingRoundRef = useRef<1 | 2 | 3 | null>(null);
  briefingRoundRef.current = briefingRound;

  const handleConfirmBriefing = useCallback(() => {
    const loop = gameLoopRef.current;
    const current = briefingRoundRef.current;
    if (!loop || current === null) return;
    audioEngineRef.current?.unlock();
    setBriefingRound(null);
    if (current === 1) {
      loop.startNewGame();
    } else {
      loop.nextRound();
    }
  }, []);

  // Keep viewport layout mode synced on resize and orientation changes.
  useEffect(() => {
    const syncViewport = () => setViewport(detectViewportMode());
    syncViewport();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
    };
  }, []);

  // Unlock Web Audio reliably on the very first touchstart or pointerdown on iOS/Android.
  useEffect(() => {
    const handleFirstGesture = () => {
      audioEngineRef.current?.unlock();
    };
    window.addEventListener('touchstart', handleFirstGesture, {
      once: true,
      passive: true,
    });
    window.addEventListener('pointerdown', handleFirstGesture, {
      once: true,
      passive: true,
    });
    return () => {
      window.removeEventListener('touchstart', handleFirstGesture);
      window.removeEventListener('pointerdown', handleFirstGesture);
    };
  }, []);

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
      audioEngine.update(state, dt, showHelpRef.current);

      ctx.save();
      ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      if (state.screenShake > 0.01) {
        const mag = state.screenShake * 12;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Layers 1-3: sunlit scene (courtyard + pulleys + pots + shatter FX).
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

  // Keyboard bindings for desktop play.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const loop = gameLoopRef.current;
      if (!loop) return;

      if (e.code === 'Escape') {
        if (showHelpRef.current) {
          setShowHelp(false);
        } else if (
          briefingRoundRef.current === 1 &&
          loop.getState().phase === 'TITLE'
        ) {
          setBriefingRound(null);
        }
        return;
      }

      if (showHelp) return;

      if (briefingRoundRef.current !== null) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          if (!e.repeat) {
            handleConfirmBriefing();
          }
        }
        return;
      }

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
  }, [showHelp, handleConfirmBriefing]);

  const mapClientXToWorld = useCallback((clientX: number): number => {
    const canvas = canvasRef.current;
    if (!canvas) return WORLD_WIDTH * 0.5;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return WORLD_WIDTH * 0.5;
    return ((clientX - rect.left) / rect.width) * WORLD_WIDTH;
  }, []);

  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (showHelp || briefingRoundRef.current !== null) return;
      if (e.pointerType === 'touch') {
        const active = touchStateRef.current;
        if (!active || active.id !== e.pointerId) return;
        const dx = e.clientX - active.startX;
        const dy = e.clientY - active.startY;
        if (Math.hypot(dx, dy) >= 8) {
          active.moved = true;
        }
        gameLoopRef.current?.setPointerWorldX(mapClientXToWorld(e.clientX));
        return;
      }
      gameLoopRef.current?.setPointerWorldX(mapClientXToWorld(e.clientX));
    },
    [mapClientXToWorld, showHelp]
  );

  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (showHelp || briefingRoundRef.current !== null) return;
      audioEngineRef.current?.unlock();

      // Touch never swings on pointerdown — only drags to aim or fires on crisp tap (<8px).
      if (e.pointerType === 'touch') {
        touchStateRef.current = {
          id: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          moved: false,
        };
        gameLoopRef.current?.setPointerWorldX(mapClientXToWorld(e.clientX));
        return;
      }

      if (e.button === 0) {
        gameLoopRef.current?.triggerSwing();
      } else if (e.button === 2) {
        gameLoopRef.current?.triggerEagleVision();
      }
    },
    [mapClientXToWorld, showHelp]
  );

  const handleCanvasPointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.pointerType !== 'touch') return;
      const active = touchStateRef.current;
      touchStateRef.current = null;
      if (!active || active.id !== e.pointerId || showHelp || briefingRoundRef.current !== null) return;
      // Fire a swing only on an explicit crisp tap (<8px movement), never on drag release.
      if (!active.moved) {
        gameLoopRef.current?.triggerSwing();
      }
    },
    [showHelp]
  );

  const handleCanvasPointerCancel = useCallback(() => {
    touchStateRef.current = null;
  }, []);

  const handleAimNormalized = useCallback((t: number) => {
    const worldX = PLAY_MIN_X + t * (PLAY_MAX_X - PLAY_MIN_X);
    gameLoopRef.current?.setPointerWorldX(worldX);
  }, []);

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

  const handleTriggerSwing = useCallback(() => {
    audioEngineRef.current?.unlock();
    gameLoopRef.current?.triggerSwing();
  }, []);

  const handleTriggerEagleVision = useCallback(() => {
    audioEngineRef.current?.unlock();
    gameLoopRef.current?.triggerEagleVision();
  }, []);

  const { isMobilePortrait, isMobileLandscape } = viewport;
  const bubbleLayoutMode = isMobilePortrait
    ? 'portrait'
    : isMobileLandscape
      ? 'landscape'
      : 'desktop';

  const spinProgress =
    gameState && gameState.phase === 'SPIN_INTRO'
      ? 1 - gameState.spinIntroTimer / gameState.spinIntroDuration
      : 0;
  const spinBannerOpacity = Math.max(0, Math.min(1, 1 - (spinProgress - 0.55) / 0.17));

  // Shared modal overlays (rendered inside <main> on portrait so they fill 100dvh,
  // or inside the 16:9 stage on desktop & landscape).
  const modals = gameState ? (
    <>
      {gameState.phase === 'TITLE' && briefingRound === null && (
        <TitleScreen
          bestScore={gameState.bestScore}
          onStart={() => {
            audioEngineRef.current?.unlock();
            setBriefingRound(1);
          }}
          onShowHelp={() => setShowHelp(true)}
        />
      )}

      {briefingRound !== null && (
        <RoundBriefing
          roundNumber={briefingRound}
          showBackdropImage={isMobilePortrait}
          onStartRound={handleConfirmBriefing}
        />
      )}

      {briefingRound === null && (
        <RoundSummary
          state={gameState}
          onNextRound={() => {
            audioEngineRef.current?.unlock();
            const nextNum = gameState.roundIndex + 2;
            if (nextNum === 2 || nextNum === 3) {
              setBriefingRound(nextNum);
            } else {
              gameLoopRef.current?.nextRound();
            }
          }}
          onRetryRound={() => {
            audioEngineRef.current?.unlock();
            setBriefingRound(null);
            gameLoopRef.current?.retryRound();
          }}
          onPlayAgain={() => {
            audioEngineRef.current?.unlock();
            setBriefingRound(null);
            gameLoopRef.current?.startNewGame();
          }}
          onReturnToTitle={() => {
            setBriefingRound(null);
            gameLoopRef.current?.returnToTitle();
          }}
        />
      )}

      <HowToPlayModal open={showHelp} onClose={() => setShowHelp(false)} />
    </>
  ) : null;

  return (
    <main
      className={`courtyard-backdrop relative flex h-[100dvh] w-screen select-none overflow-hidden touch-none ${
        isMobilePortrait ? 'flex-col justify-between' : 'items-center justify-center'
      }`}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Portrait Mode: Docked readable HUD above the 16:9 courtyard */}
      {isMobilePortrait && briefingRound === null && gameState && gameState.phase !== 'TITLE' && (
        <TopBar
          state={gameState}
          docked
          onToggleMute={handleToggleMute}
          onShowHelp={() => setShowHelp(true)}
          onTriggerEagleVision={handleTriggerEagleVision}
        />
      )}

      {/* Full-bleed 16:9 game stage (proportionally welded across every viewport) */}
      <div
        className={`relative aspect-video overflow-hidden bg-stone-900 ${
          isMobilePortrait
            ? 'w-full shrink-0'
            : 'w-full max-h-[100dvh] max-w-[177.78dvh]'
        }`}
      >
        <canvas
          ref={canvasRef}
          className={`block h-full w-full touch-none ${
            gameState?.phase === 'PLAYING' ? 'cursor-crosshair' : 'cursor-default'
          }`}
          onPointerMove={handleCanvasPointerMove}
          onPointerDown={handleCanvasPointerDown}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerCancel}
        />

        {/* Desktop & Landscape Mode: Floating HUD inside top edge */}
        {!isMobilePortrait && briefingRound === null && gameState && gameState.phase !== 'TITLE' && (
          <TopBar
            state={gameState}
            compact={isMobileLandscape}
            onToggleMute={handleToggleMute}
            onShowHelp={() => setShowHelp(true)}
            onTriggerEagleVision={handleTriggerEagleVision}
          />
        )}

        {/* Persistent "Tuned out" reminder chips */}
        {gameState && gameState.phase === 'PLAYING' && !isMobilePortrait && (
          <TunedOutChips factions={gameState.factions} />
        )}

        {/* Interactive crowd bubbles */}
        {gameState && gameState.phase === 'PLAYING' && (
          <CrowdBubbles
            callouts={gameState.callouts}
            layoutMode={bubbleLayoutMode}
            onTuneOut={handleTuneOut}
          />
        )}

        {/* Landscape Mode: Floating corner thumb buttons */}
        {isMobileLandscape && gameState && (
          <MobileControls
            mode="landscape"
            state={gameState}
            onAimNormalized={handleAimNormalized}
            onTriggerSwing={handleTriggerSwing}
            onTriggerEagleVision={handleTriggerEagleVision}
          />
        )}

        {/* Spin intro banner (upper band so the hanging pot stays unobstructed) */}
        {gameState && gameState.phase === 'SPIN_INTRO' && (
          <div
            className="pointer-events-none absolute inset-x-0 top-[18%] flex justify-center px-2"
            style={{ opacity: spinBannerOpacity }}
          >
            <div className="glass-panel rounded-2xl px-4 py-2 text-center sm:px-7 sm:py-3">
              <div className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-amber-300 sm:text-xs">
                Round {gameState.roundConfig.roundNumber} · {gameState.roundConfig.festivalName}
              </div>
              <div className="mt-0.5 font-display text-base font-black text-amber-50 sm:mt-1 sm:text-2xl">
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
                className={`font-display font-black tracking-tight text-amber-200 drop-shadow-[0_6px_22px_rgba(0,0,0,0.75)] ${
                  isMobilePortrait ? 'text-4xl' : 'text-6xl sm:text-7xl'
                }`}
                style={{ WebkitTextStroke: isMobilePortrait ? '2px #7c2d12' : '3px #7c2d12' }}
              >
                {gameState.celebrationText}
              </div>
              <div className="mt-1 inline-block rounded-full border border-amber-300/60 bg-stone-950/70 px-4 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300 backdrop-blur-sm sm:text-xs">
                True Pot Shattered!
              </div>
            </div>
          </div>
        )}

        {/* Desktop control hint (first 8s of Round 1) */}
        {!isMobilePortrait &&
          !isMobileLandscape &&
          gameState &&
          gameState.phase === 'PLAYING' &&
          gameState.roundIndex === 0 &&
          gameState.roundPlayTime < 8 && (
            <div className="pointer-events-none absolute left-1/2 top-14 z-20 -translate-x-1/2 rounded-full border border-amber-300/20 bg-stone-950/70 px-4 py-1 text-[11px] font-medium text-amber-100/85 backdrop-blur-sm">
              Move: <span className="text-amber-300">Mouse / A-D</span> · Swing:{' '}
              <span className="text-amber-300">Click / Space</span> · Eagle Vision:{' '}
              <span className="text-amber-300">Right-Click / Shift / E</span>
            </div>
          )}

        {/* Desktop & Landscape modals sit inside the 16:9 stage */}
        {!isMobilePortrait && modals}
      </div>

      {/* Portrait Mode: Bottom handheld arcade thumb deck */}
      {isMobilePortrait && gameState && (gameState.phase === 'SPIN_INTRO' || gameState.phase === 'PLAYING') && (
        <MobileControls
          mode="portrait"
          state={gameState}
          onAimNormalized={handleAimNormalized}
          onTriggerSwing={handleTriggerSwing}
          onTriggerEagleVision={handleTriggerEagleVision}
        />
      )}

      {/* Portrait Mode: Compact tuned-out strip / waiting footer outside the active deck */}
      {isMobilePortrait && gameState && gameState.phase === 'PLAYING' && (
        <div className="pointer-events-none flex shrink-0 flex-wrap items-center justify-center gap-1.5 bg-stone-950/90 px-3 pb-1 empty:hidden">
          {gameState.factions
            .filter((f) => f.isActive && f.tunedOut)
            .map((f) => (
              <span
                key={f.id}
                className="rounded-full border border-rose-400/40 bg-rose-950/60 px-2 py-0.5 text-[10px] font-bold text-rose-200"
              >
                Muted: {f.displayName}
              </span>
            ))}
        </div>
      )}

      {isMobilePortrait && gameState && gameState.phase === 'CELEBRATION' && (
        <div className="flex flex-1 items-center justify-center px-6 text-center">
          <div className="font-display text-lg font-bold text-amber-300">
            The courtyard erupts in cheers!
          </div>
        </div>
      )}

      {/* Portrait Mode: Modals fill the entire 100dvh viewport cleanly */}
      {isMobilePortrait && modals}
    </main>
  );
}
