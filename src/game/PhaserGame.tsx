import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import type { GameMode, GamePhase } from './types';
import { DuckHuntScene } from './scenes/DuckHuntScene';
import { SCREEN } from './screen';
import { PixelText } from '../ui/PixelText';

interface PhaserGameProps {
  mode: GameMode;
  onExit: () => void;
  onNewHighScore: (mode: GameMode, score: number) => void;
}

export function PhaserGame({ mode, onExit, onNewHighScore }: PhaserGameProps) {
  const [introComplete, setIntroComplete] = useState(false);
  const [phase, setPhase] = useState<GamePhase>('READY');

  useEffect(() => {
    const timer = window.setTimeout(() => setIntroComplete(true), 850);
    return () => window.clearTimeout(timer);
  }, []);

  if (!introComplete) {
    return <div className="phaser-host intro-frame"><img src="/assets/sprites/title-logo.png" alt="Duck Hunt" /></div>;
  }

  return <PhaserCanvas mode={mode} onExit={onExit} onNewHighScore={onNewHighScore} onPhaseChange={setPhase} phase={phase} />;
}

function PhaserCanvas({ mode, onExit, onNewHighScore, onPhaseChange, phase }: PhaserGameProps & { phase: GamePhase; onPhaseChange: (phase: GamePhase) => void }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const callbacksRef = useRef({ onExit, onNewHighScore, onPhaseChange });
  callbacksRef.current = { onExit, onNewHighScore, onPhaseChange };

  useEffect(() => {
    if (!hostRef.current) return;
    class ActiveDuckHuntScene extends DuckHuntScene {
      constructor() {
        super(mode, {
          exit: () => callbacksRef.current.onExit(),
          newHighScore: (gameMode, score) => callbacksRef.current.onNewHighScore(gameMode, score),
          phaseChange: (nextPhase) => callbacksRef.current.onPhaseChange(nextPhase),
        });
      }
    }

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: hostRef.current,
      backgroundColor: '#91c8d6',
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: SCREEN.logicalWidth,
        height: SCREEN.logicalHeight,
      },
      render: { antialias: false, pixelArt: true, roundPixels: true },
      scene: [ActiveDuckHuntScene],
      input: { activePointers: 2 },
    });

    return () => game.destroy(true);
  }, [mode]);

  const action = (name: 'pause' | 'continue' | 'menu') => window.dispatchEvent(new CustomEvent('duckhunt:touch-action', { detail: name }));
  return (
    <div className="phaser-stage">
      <div className="phaser-host" ref={hostRef} aria-label="Game field. Tap or click to shoot." />
      <div className="game-touch-controls">
        {['PLAYING', 'RESOLVING', 'REACTION'].includes(phase) && <button className="touch-button touch-pause" onClick={() => action('pause')} aria-label="Pause game"><span className="touch-pause-icon" aria-hidden="true">Ⅱ</span><PixelText text="PAUSE" color="#f3f1dc" scale={1} decorative /></button>}
        {phase === 'PAUSED' && <div className="touch-button-row"><button className="touch-button" onClick={() => action('continue')} aria-label="Resume game"><PixelText text="RESUME" color="#f3f1dc" scale={1} decorative /></button><button className="touch-button" onClick={() => action('menu')} aria-label="Return to title"><PixelText text="TITLE" color="#f3f1dc" scale={1} decorative /></button></div>}
        {phase === 'ROUND_RESULT' && <button className="touch-button touch-primary" onClick={() => action('continue')} aria-label="Continue to next round"><PixelText text="NEXT ROUND" color="#111600" scale={2} decorative /></button>}
        {phase === 'GAME_OVER' && <button className="touch-button touch-primary" onClick={() => action('continue')} aria-label="Return to title"><PixelText text="RETURN TO MENU" color="#111600" scale={1} decorative /></button>}
      </div>
    </div>
  );
}
