import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import type { GameMode } from './types';
import { DuckHuntScene } from './scenes/DuckHuntScene';
import { SCREEN } from './screen';

interface PhaserGameProps {
  mode: GameMode;
  onExit: () => void;
  onNewHighScore: (mode: GameMode, score: number) => void;
}

export function PhaserGame({ mode, onExit, onNewHighScore }: PhaserGameProps) {
  const [introComplete, setIntroComplete] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setIntroComplete(true), 850);
    return () => window.clearTimeout(timer);
  }, []);

  if (!introComplete) {
    return <div className="phaser-host intro-frame"><img src="/assets/sprites/title-logo.png" alt="Duck Hunt" /></div>;
  }

  return <PhaserCanvas mode={mode} onExit={onExit} onNewHighScore={onNewHighScore} />;
}

function PhaserCanvas({ mode, onExit, onNewHighScore }: PhaserGameProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const callbacksRef = useRef({ onExit, onNewHighScore });
  callbacksRef.current = { onExit, onNewHighScore };

  useEffect(() => {
    if (!hostRef.current) return;
    class ActiveDuckHuntScene extends DuckHuntScene {
      constructor() {
        super(mode, {
          exit: () => callbacksRef.current.onExit(),
          newHighScore: (gameMode, score) => callbacksRef.current.onNewHighScore(gameMode, score),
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

  return <div className="phaser-host" ref={hostRef} aria-label="Game field. Tap or click to shoot; press Escape to pause." />;
}
