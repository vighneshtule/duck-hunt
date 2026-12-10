import { lazy, Suspense, useEffect, useState } from 'react';
import { loadHighScores, saveHighScore } from '../game/highScores';
import type { GameMode } from '../game/types';
import { PixelText } from './PixelText';
import { GitHubRepositoryButton } from './GitHubRepositoryButton';

const PhaserGame = lazy(async () => ({ default: (await import('../game/PhaserGame')).PhaserGame }));

const MODES: { id: GameMode; name: string; accessible: string }[] = [
  { id: 'A_ONE_DUCK', name: 'GAME A     1 DUCK', accessible: 'Game A: One Duck' },
  { id: 'B_TWO_DUCKS', name: 'GAME B     2 DUCKS', accessible: 'Game B: Two Ducks' },
  { id: 'C_CLAY', name: 'GAME C     CLAY SHOOTING', accessible: 'Game C: Clay Shooting' },
];

export function App() {
  const [mode, setMode] = useState<GameMode | null>(null);
  const [selected, setSelected] = useState(0);
  const [scores, setScores] = useState(loadHighScores);
  const [crtEnabled, setCrtEnabled] = useState(() => {
    try {
      return window.localStorage.getItem('duck-hunt-crt') !== 'off';
    } catch {
      return true;
    }
  });

  const setCrtPreference = (enabled: boolean) => {
    setCrtEnabled(enabled);
    try {
      window.localStorage.setItem('duck-hunt-crt', enabled ? 'on' : 'off');
    } catch {
      // Keep the setting usable for this session if storage is unavailable.
    }
  };

  useEffect(() => {
    if (mode) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        event.preventDefault();
        setSelected((current) => (current + 1) % MODES.length);
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        event.preventDefault();
        setSelected((current) => (current + MODES.length - 1) % MODES.length);
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setMode(MODES[selected].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, selected]);

  return (
    <div className={`site-shell ${crtEnabled ? 'crt-on' : 'crt-off'}`}>
      <header className="site-header">
        <div className="site-brand" aria-label="Duck Hunt, nostalgic 8-bit arcade">
          <span className="brand-title">DUCK HUNT</span>
          <span className="brand-subtitle">A NOSTALGIC 8-BIT ARCADE</span>
        </div>
        <div className="site-actions">
          <button
            className="crt-toggle"
            type="button"
            aria-pressed={crtEnabled}
            onClick={() => setCrtPreference(!crtEnabled)}
          >
            <span className={`crt-indicator ${crtEnabled ? 'is-on' : ''}`} aria-hidden="true" />
            CRT <span className="crt-toggle-state">{crtEnabled ? 'ON' : 'OFF'}</span>
          </button>
          <GitHubRepositoryButton />
        </div>
      </header>
      {mode ? (
        <main className="arcade-page game-page" aria-label="Duck Hunt game">
          <section className="arcade-screen" aria-label={`${MODES.find((item) => item.id === mode)?.accessible} playfield`}>
            <Suspense fallback={<div className="arcade-loading">LOADING</div>}>
              <PhaserGame
                mode={mode}
                onExit={() => setMode(null)}
                onNewHighScore={(gameMode, score) => setScores(saveHighScore(gameMode, score))}
              />
            </Suspense>
          </section>
        </main>
      ) : (
        <main className="arcade-page menu-page">
          <section className="arcade-screen menu-screen" aria-label="Duck Hunt mode select">
        <img className="menu-logo" src="/assets/sprites/title-logo.png" alt="Duck Hunt" />
        <div className="mode-cursor" style={{ top: `${52.5 + selected * 7.2}%` }} aria-hidden="true">
          <svg viewBox="0 0 12 12" shapeRendering="crispEdges"><path fill="#fff" d="M0 0h3v2h2v2h2v2h2v2h3v2H8v2H6v-2H4V8H2V6H0z" /></svg>
        </div>
        {MODES.map((item, index) => (
        <div className="mode-row" key={item.id} style={{ top: `${52.4 + index * 7.2}%` }}>
            <button
              className={`mode-hitbox ${index === selected ? 'selected' : ''}`}
              aria-label={item.accessible}
              onMouseEnter={() => setSelected(index)}
              onFocus={() => setSelected(index)}
              onClick={() => setMode(item.id)}
            />
            <PixelText className="mode-label" text={item.name} color="#ffa23c" scale={2} />
          </div>
        ))}
        <div className="score-eraser" aria-hidden="true" />
        <PixelText
          className="top-score"
          text={`TOP SCORE = ${String(Math.max(12000, scores[MODES[selected].id])).padStart(5, '0')}`}
          color="#42ed42"
          scale={3}
        />
        <PixelText className="menu-footer" text="©1984 NINTENDO CO.,LTD." color="#fff" scale={2} />
          </section>
        </main>
      )}
    </div>
  );
}
