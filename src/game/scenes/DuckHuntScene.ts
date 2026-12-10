import Phaser from 'phaser';
import { advanceAfterReaction, beginIntroduction, beginNextRound, beginPresentation, createRun, escapeTarget, finishIntroduction, fireShot, pauseRun, resolvePresentation, resumeRun, updateTargetPositions } from '../run';
import { MODE_RULES, passLineForRound } from '../rules';
import { advanceEscapeMotion, advanceFlight, beginEscapeMotion, clayFlightPattern, clayScaleAtAge, duckFallStep, flightPattern, type EscapeStep } from '../flight';
import { escapeSkyColor } from '../sky';
import { PALETTE } from '../palette';
import type { DuckPalette, GameMode, GamePhase, RunState, Target, TargetPosition } from '../types';
import { clientToReferencePoint, SCREEN, toReferencePoint } from '../screen';
import { paintPixelText } from '../../ui/pixelFont';
import { PhaserAudioPort } from '../audio/PhaserAudioPort';
import type { AudioPort } from '../audio/AudioPort';
import { DogEntity } from './DogEntity';
import { DuckEntity } from './DuckEntity';
import { ClayEntity } from './ClayEntity';
import { SPRITE_ASSETS, duckAssetPath } from '../assetManifest';
import { AUDIO_MANIFEST } from '../audio/audioManifest';

const WIDTH = SCREEN.referenceWidth;
const HEIGHT = SCREEN.referenceHeight;
const WORLD_SCALE_X = SCREEN.designScaleX;
const WORLD_SCALE_Y = SCREEN.designScaleY;
const HUD = { groundTop: 393, panelTop: 440, panelHeight: 46, ammo: { x: 54, width: 72 }, hits: { x: 153, width: 286 }, score: { x: 466, width: 133 } };
const TARGET_BOUNDS = { minX: 42, maxX: WIDTH - 42, minY: 78, maxY: 365 } as const;
const FALL_DURATION_MS = 850;
const CLAY_ESCAPE_END_SCALE = 0.36;

interface SceneCallbacks {
  exit: () => void;
  newHighScore: (mode: GameMode, score: number) => void;
  phaseChange: (phase: GamePhase) => void;
}

interface TargetView {
  id: string;
  body: Phaser.GameObjects.Container;
  vx: number;
  vy: number;
  elapsedMs: number;
  scale: number;
  palette: DuckPalette;
  duck?: DuckEntity;
  visual: 'FLY' | 'FALL' | 'ESCAPE' | 'DONE';
  fallElapsedMs: number;
  fallStartY: number;
  escapeMotion?: EscapeStep;
  escapeStartScale?: number;
  clay?: ClayEntity;
}

export class DuckHuntScene extends Phaser.Scene {
  private run!: RunState;
  private readonly callbacks: SceneCallbacks;
  private readonly mode: GameMode;
  private targets: TargetView[] = [];
  private hud!: Phaser.GameObjects.Graphics;
  private dogEntity!: DogEntity;
  private dogCaption?: Phaser.GameObjects.Graphics;
  private overlay?: Phaser.GameObjects.Container;
  private presentationTimer?: Phaser.Time.TimerEvent;
  private nextTargetId = 0;
  private audio!: AudioPort;
  private reticle!: Phaser.GameObjects.Image;
  private worldRoot!: Phaser.GameObjects.Container;
  private skyTint!: Phaser.GameObjects.Graphics;
  private skyChanged = false;

  constructor(mode: GameMode, callbacks: SceneCallbacks) {
    super('DuckHuntScene');
    this.mode = mode;
    this.callbacks = callbacks;
  }

  preload() {
    this.load.image(SPRITE_ASSETS.reticle.key, `/assets/sprites/${SPRITE_ASSETS.reticle.file}`);
    for (const sprite of SPRITE_ASSETS.dogFrames) this.load.image(sprite.key, `/assets/sprites/${sprite.file}`);
    for (const palette of SPRITE_ASSETS.duckPalettes) {
      for (let frame = 0; frame < SPRITE_ASSETS.duckFrameCount; frame += 1) this.load.image(`duck-${palette}-${frame}`, duckAssetPath(palette, frame));
    }
    this.load.image('clay-target', '/assets/sprites/clay-target.svg');
    for (const sound of Object.values(AUDIO_MANIFEST)) this.load.audio(sound.assetKey, `/assets/bgm/${sound.file}`);
  }

  create() {
    this.run = createRun(this.mode);
    this.callbacks.phaseChange(this.run.phase);
    this.worldRoot = this.add.container(0, 0).setScale(WORLD_SCALE_X, WORLD_SCALE_Y).setDepth(0);
    this.audio = new PhaserAudioPort(this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.audio.stopAll());
    const onTouchAction = (event: Event) => {
      const action = (event as CustomEvent<'pause' | 'continue' | 'menu'>).detail;
      if (action === 'pause') this.togglePause();
      else if (action === 'continue') this.performContinueAction();
      else if (action === 'menu' && (this.run.phase === 'PAUSED' || this.run.phase === 'GAME_OVER')) this.callbacks.exit();
    };
    window.addEventListener('duckhunt:touch-action', onTouchAction);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('duckhunt:touch-action', onTouchAction));
    this.createInput();
    this.drawField();
    this.createHud();
    this.dogEntity = new DogEntity(this, (object) => this.worldRoot.add(object));
    this.reticle = this.addToWorld(this.add.image(0, 0, 'aim-reticle').setDepth(30).setVisible(false));
    this.worldRoot.bringToTop(this.reticle);
    if (this.mode === 'C_CLAY') {
      this.startPresentation();
    } else {
      this.audio.play('dogBark');
      this.startIntroduction();
    }
  }

  update(_time: number, delta: number) {
    if (this.run.phase === 'PAUSED') return;
    this.dogEntity.update(delta);
    const stepDelta = Math.min(Math.max(delta, 0), 50);
    for (const view of this.targets) {
      if (view.visual === 'FALL') {
        view.fallElapsedMs += stepDelta;
        const fall = duckFallStep(view.fallStartY, view.fallElapsedMs, HUD.groundTop, FALL_DURATION_MS);
        view.body.y = fall.y;
        view.duck?.fall(stepDelta);
        if (fall.complete) {
          view.visual = 'DONE';
          view.body.destroy();
        }
      } else if (view.visual === 'ESCAPE' && view.escapeMotion) {
        view.escapeMotion = advanceEscapeMotion(view.escapeMotion, stepDelta, TARGET_BOUNDS, MODE_RULES[this.mode].escapeDurationMs);
        view.body.setPosition(view.escapeMotion.x, view.escapeMotion.y);
        view.duck?.escape(stepDelta);
        if (view.clay) {
          const t = Math.min(1, view.escapeMotion.elapsedMs / MODE_RULES[this.mode].escapeDurationMs);
          view.scale = (view.escapeStartScale ?? view.scale) + (CLAY_ESCAPE_END_SCALE - (view.escapeStartScale ?? view.scale)) * t;
          view.body.setScale(view.scale);
        }
        if (view.escapeMotion.complete) {
          view.visual = 'DONE';
          view.body.destroy();
        }
      }
    }
    if (this.run.phase === 'PLAYING') {
      const moved: TargetPosition[] = [];
      const expired: TargetView[] = [];
      for (const view of this.targets) {
        if (view.visual !== 'FLY' || !view.body.active) continue;
        const current = this.run.currentGroup?.targets.find((target) => target.id === view.id);
        if (!current || current.resolved) continue;
        const position = advanceFlight(current, delta, TARGET_BOUNDS, MODE_RULES[this.mode].flightDurationMs);
        view.elapsedMs = position.ageMs ?? (view.elapsedMs + delta);
        view.vx = position.vx ?? view.vx;
        view.vy = position.vy ?? view.vy;
        view.body.setPosition(position.x, position.y);
        if (view.clay) {
          view.scale = clayScaleAtAge(view.elapsedMs, MODE_RULES[this.mode].flightDurationMs);
          view.clay.updatePerspective(view.elapsedMs, MODE_RULES[this.mode].flightDurationMs);
        }
        view.duck?.fly(view.vx, view.vy, delta);
        const hitRadius = view.clay?.getCollisionRadius(view.scale) ?? current.hitRadius;
        moved.push({ ...position, hitRadius });
        if (position.escaped) expired.push(view);
      }
      this.run = updateTargetPositions(this.run, moved);
      for (const view of expired) this.beginEscape(view);
    }
    this.tryFinishPresentation();
  }

  private createInput() {
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const point = this.pointerToReference(pointer);
      this.reticle.setPosition(Math.round(point.x), Math.round(point.y)).setVisible(true);
      this.worldRoot.bringToTop(this.reticle);
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.event instanceof MouseEvent && pointer.event.button !== 0) return;
      if (this.run.phase === 'PAUSED') return;
      const point = this.pointerToReference(pointer);
      this.shoot(point.x, point.y);
    });
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        this.togglePause();
      } else if (event.code === 'Space' || event.key === ' ') {
        this.performContinueAction();
      }
    });
  }

  private pointerToReference(pointer: Phaser.Input.Pointer) {
    const event = pointer.event as MouseEvent | PointerEvent;
    const rect = this.game.canvas.getBoundingClientRect();
    if (Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) {
      return clientToReferencePoint(event.clientX, event.clientY, rect);
    }
    return toReferencePoint(pointer.x, pointer.y);
  }

  private drawField() {
    const sky = this.add.graphics().setDepth(0);
    sky.fillStyle(PALETTE.sky, 1).fillRect(0, 0, WIDTH, HUD.groundTop);
    this.addToWorld(sky);

    this.skyTint = this.add.graphics().setDepth(0.5).setAlpha(0);
    this.skyTint.fillStyle(PALETTE.skyEscape, 1).fillRect(0, 0, WIDTH, HUD.groundTop);
    this.addToWorld(this.skyTint);

    const trees = this.add.graphics().setDepth(1);
    this.drawTree(trees);
    this.addToWorld(trees);

    const distant = this.add.graphics().setDepth(2);
    this.drawFoliageCluster(distant, 520, 284, 31, 25, 5);
    this.addToWorld(distant);

    const backGrass = this.add.graphics().setDepth(3);
    backGrass.fillStyle(PALETTE.grassBack, 1).fillRect(0, 320, WIDTH, HUD.groundTop - 320);
    backGrass.fillStyle(PALETTE.foliageShadow, 1);
    for (let x = 0; x < WIDTH; x += 7) {
      const height = 5 + ((x * 13 + 7) % 15);
      backGrass.fillRect(x, 320 - height, 3, height + 12);
      if (x % 3 === 0) backGrass.fillRect(x + 3, 317 - ((x * 5) % 8), 2, 16 + ((x * 3) % 12));
    }
    backGrass.fillStyle(PALETTE.foliageLight, 1);
    for (let x = 3; x < WIDTH; x += 13) backGrass.fillRect(x, 316 + ((x * 7) % 18), 2, 3);
    this.addToWorld(backGrass);

    const grass = this.add.graphics().setDepth(4);
    grass.fillStyle(PALETTE.grassMid, 1).fillRect(0, 327, WIDTH, HUD.groundTop - 327);
    grass.fillStyle(PALETTE.grassBack, 1).fillRect(0, 339, WIDTH, 12);
    for (let x = 0; x < WIDTH; x += 11) {
      const y = 325 + ((x * 17 + 9) % 23);
      grass.fillStyle(x % 4 ? PALETTE.grassMid : PALETTE.foliageDeep, 1);
      grass.fillRect(x, y, 3, 4 + ((x * 7) % 11));
    }
    this.addToWorld(grass);

    const soil = this.add.graphics().setDepth(5);
    soil.fillStyle(PALETTE.soil, 1).fillRect(0, HUD.groundTop, WIDTH, HEIGHT - HUD.groundTop);
    soil.fillStyle(PALETTE.soilShadow, 1).fillRect(0, HUD.groundTop, WIDTH, 3);
    for (let x = 12; x < WIDTH; x += 23) {
      soil.fillStyle(x % 5 ? PALETTE.soilShadow : PALETTE.bark, 1);
      soil.fillRect(x, 391 + ((x * 11) % 37), 3 + (x % 4), 2);
      if (x % 3 === 0) soil.fillRect(x + 8, 414 + ((x * 3) % 48), 2, 2);
    }
    this.addToWorld(soil);

    const foreground = this.add.graphics().setDepth(9);
    for (let x = 1; x < WIDTH; x += 5) {
      const height = 7 + ((x * 19 + 3) % 23);
      foreground.fillStyle(x % 4 ? PALETTE.grassBack : PALETTE.foliageLight, 1);
      foreground.fillRect(x, HUD.groundTop - height, 2, height);
      if (x % 3 === 0) {
        foreground.fillStyle(PALETTE.foliageShadow, 1);
        foreground.fillRect(x + 2, HUD.groundTop - 6 - ((x * 7) % 19), 1, 8 + ((x * 11) % 17));
      }
    }
    this.addToWorld(foreground);
  }

  private drawTree(g: Phaser.GameObjects.Graphics) {
    g.fillStyle(PALETTE.foliageShadow, 1);
    const trunk = [
      [76, 182, 15, 140], [72, 231, 12, 17], [61, 216, 16, 13], [49, 201, 17, 12],
      [38, 188, 16, 12], [29, 176, 15, 12], [77, 186, 11, 27], [70, 156, 12, 22],
      [66, 129, 12, 25], [65, 101, 11, 25], [78, 147, 18, 15], [95, 158, 17, 12],
      [108, 167, 15, 12], [121, 177, 15, 12], [91, 202, 17, 13], [105, 214, 16, 12],
    ];
    for (const [x, y, w, h] of trunk) g.fillRect(x, y, w, h);
    g.fillStyle(PALETTE.bark, 1);
    const branch = [
      [79, 190, 9, 142], [70, 225, 11, 14], [58, 210, 15, 12], [46, 196, 15, 11],
      [35, 184, 15, 10], [26, 172, 15, 10], [73, 156, 8, 35], [69, 128, 8, 30],
      [68, 99, 8, 30], [81, 151, 15, 11], [97, 162, 14, 10], [111, 171, 14, 10],
      [124, 181, 14, 10], [91, 198, 16, 10], [105, 210, 15, 10],
    ];
    for (const [x, y, w, h] of branch) g.fillRect(x, y, w, h);
    g.fillStyle(PALETTE.barkLight, 1);
      g.fillRect(82, 198, 2, 128); g.fillRect(72, 138, 3, 25); g.fillRect(53, 205, 11, 2);

    this.drawFoliageCluster(g, 70, 78, 36, 26, 1);
    this.drawFoliageCluster(g, 129, 124, 34, 23, 2);
    this.drawFoliageCluster(g, 47, 177, 29, 24, 3);
    this.drawFoliageCluster(g, 101, 150, 30, 23, 4);
    this.drawFoliageCluster(g, 149, 197, 37, 27, 5);
  }

  private drawFoliageCluster(g: Phaser.GameObjects.Graphics, cx: number, cy: number, rx: number, ry: number, seed: number) {
    const tile = 5;
    for (let y = -ry; y <= ry; y += tile) {
      for (let x = -rx; x <= rx; x += tile) {
        const noise = ((x * 7 + y * 11 + seed * 13) % 9) * 0.012;
        const inside = (x / rx) ** 2 + (y / ry) ** 2 <= 1 + noise;
        if (!inside) continue;
        g.fillStyle(Math.abs(x) > rx - tile * 2 || Math.abs(y) > ry - tile ? PALETTE.foliageShadow : PALETTE.foliageDeep, 1);
        g.fillRect(cx + x, cy + y, tile, tile);
      }
    }
    for (let y = -ry + 4; y < ry - 3; y += 7) {
      for (let x = -rx + 4; x < rx - 3; x += 7) {
        const sample = Math.abs((x * 17 + y * 29 + seed * 43) % 13);
        if (sample < 8 || (x / rx) ** 2 + (y / ry) ** 2 > 0.74) continue;
        const shade = sample % 2 === 0 ? PALETTE.foliageBase : PALETTE.foliageLight;
        g.fillStyle(shade, 1);
        g.fillRect(cx + x, cy + y, 3 + (sample % 3), 2 + (sample % 2));
      }
    }
  }

  private createHud() {
    this.hud = this.addToWorld(this.add.graphics().setDepth(14));
    this.refreshHud();
  }

  private refreshHud() {
    if (!this.hud) return;
    const g = this.hud;
    g.clear();
    g.fillStyle(PALETTE.soil, 1).fillRect(0, HUD.groundTop, WIDTH, HEIGHT - HUD.groundTop);
    g.fillStyle(PALETTE.hudDark, 1);
    g.fillRect(HUD.ammo.x, HUD.panelTop, HUD.ammo.width, HUD.panelHeight);
    g.fillRect(HUD.hits.x, HUD.panelTop, HUD.hits.width, HUD.panelHeight);
    g.fillRect(HUD.score.x, HUD.panelTop, HUD.score.width, HUD.panelHeight);
    g.lineStyle(3, PALETTE.hudGreen, 1);
    g.strokeRect(HUD.ammo.x, HUD.panelTop, HUD.ammo.width, HUD.panelHeight);
    g.strokeRect(HUD.hits.x, HUD.panelTop, HUD.hits.width, HUD.panelHeight);
    g.strokeRect(HUD.score.x, HUD.panelTop, HUD.score.width, HUD.panelHeight);

    paintPixelText(g, 62, 410, `R=${this.run.round}`, PALETTE.hudGreen, 2, 1);
    const ammo = this.run.currentGroup?.shotsRemaining ?? MODE_RULES[this.mode].shotsPerPresentation;
    for (let i = 0; i < 3; i += 1) {
      g.fillStyle(i < ammo ? PALETTE.ammoLit : PALETTE.ammoSpent, 1);
      g.fillRect(67 + i * 17, 449, 10, 9);
      g.fillRect(69 + i * 17, 458, 6, 3);
    }
    paintPixelText(g, 63, 469, 'SHOT', PALETTE.hudBlue, 2, 1);

    paintPixelText(g, 159, 448, 'HIT', PALETTE.hudGreen, 2, 1);
    const count = MODE_RULES[this.mode].targetsPerRound;
    for (let i = 0; i < count; i += 1) this.drawHitBird(g, 218 + i * 20, 448, i < this.run.hitsThisRound ? PALETTE.hitRed : PALETTE.white);
    const passLine = passLineForRound(this.mode, this.run.round);
    for (let i = 0; i < count; i += 1) {
      g.fillStyle(i < passLine ? PALETTE.hudBlue : PALETTE.passLineDim, 1);
      g.fillRect(219 + i * 18, 470, 10, 7);
    }

    paintPixelText(g, 480, 447, String(this.run.score).padStart(6, '0').slice(-6), PALETTE.white, 2, 1);
    paintPixelText(g, 501, 468, 'SCORE', PALETTE.white, 2, 1);
  }

  private drawHitBird(g: Phaser.GameObjects.Graphics, x: number, y: number, color: number) {
    g.fillStyle(color, 1);
    g.fillRect(x, y + 4, 9, 4);
    g.fillRect(x + 6, y + 1, 4, 4);
    g.fillRect(x + 1, y + 1, 3, 3);
    g.fillRect(x - 2, y + 5, 3, 2);
    g.fillRect(x + 2, y + 8, 2, 2);
    g.fillRect(x + 7, y + 8, 2, 2);
    g.fillStyle(PALETTE.shotOrange, 1);
    g.fillRect(x + 10, y + 3, 3, 2);
  }

  private startIntroduction() {
    this.run = beginIntroduction(this.run);
    this.callbacks.phaseChange(this.run.phase);
    this.dogEntity.beginIntroduction(-45, 230, 350, () => {
      this.run = finishIntroduction(this.run);
      this.callbacks.phaseChange(this.run.phase);
      this.startPresentation();
    });
  }

  private completeReaction() {
    const advance = () => {
      this.skyChanged = false;
      const result = advanceAfterReaction(this.run);
      this.run = result.run;
      this.callbacks.phaseChange(this.run.phase);
      if (result.roundComplete) {
        if (result.bonusAwarded > 0) this.callbacks.newHighScore(this.mode, this.run.score);
        this.showRoundResult(result.passed, result.perfect, result.bonusAwarded);
      } else {
        this.startPresentation();
      }
    };
    if (this.skyChanged) {
      this.tweens.add({ targets: this.skyTint, alpha: 0, duration: 220, ease: 'Quad.InOut', onComplete: advance });
    } else advance();
  }

  private startPresentation() {
    if (this.run.phase !== 'READY') return;
    this.skyTint?.setAlpha(0);
    this.skyChanged = false;
    this.removeOverlay();
    this.dogEntity.hide();
    this.dogCaption?.destroy();
    this.dogCaption = undefined;
    const count = MODE_RULES[this.mode].targetsPerPresentation;
    const views: TargetView[] = [];
    const presentationIndex = this.run.presentationsCompleted;
    for (let index = 0; index < count; index += 1) {
      const spawnIndex = presentationIndex * count + index;
      const x = 168 + ((spawnIndex * 83 + index * 109) % 300);
      const y = this.mode === 'C_CLAY' ? 365 : 342 - index * 4;
      const palette: DuckPalette = spawnIndex > 0 && spawnIndex % 9 === 7 ? 'RED' : spawnIndex > 0 && spawnIndex % 5 === 3 ? 'BLUE' : 'STANDARD';
      const { vx, vy } = this.mode === 'C_CLAY'
        ? clayFlightPattern(spawnIndex, this.run.round)
        : flightPattern(spawnIndex, this.run.round, palette);
      const clay = this.mode === 'C_CLAY'
        ? new ClayEntity(this, (object) => this.worldRoot.add(object))
        : undefined;
      const target: Target = {
        id: `target-${++this.nextTargetId}`,
        kind: this.mode === 'C_CLAY' ? 'CLAY' : 'DUCK',
        x,
        y,
        hitRadius: clay?.getCollisionRadius(0.22) ?? 35,
        resolved: false,
        vx,
        vy,
        ageMs: 0,
        palette,
      };
      const duck = target.kind === 'DUCK' ? new DuckEntity(this, palette, (object) => this.worldRoot.add(object)) : undefined;
      const body = duck?.object ?? clay!.display;
      const scale = this.mode === 'C_CLAY' ? 0.22 : 0.84;
      body.setPosition(x, y);
      views.push({
        id: target.id,
        body,
        vx,
        vy,
        elapsedMs: 0,
        scale,
        palette,
        duck,
        clay,
        visual: 'FLY',
        fallElapsedMs: 0,
        fallStartY: y,
      });
    }
    this.targets = views;
    this.run = beginPresentation(this.run, views.map((view) => ({
      id: view.id,
      kind: this.mode === 'C_CLAY' ? 'CLAY' : 'DUCK',
      x: view.body.x,
      y: view.body.y,
      hitRadius: view.clay?.getCollisionRadius(view.scale) ?? 35,
      resolved: false,
      vx: view.vx,
      vy: view.vy,
      ageMs: 0,
      palette: view.palette,
    })));
    this.callbacks.phaseChange(this.run.phase);
    if (this.mode === 'C_CLAY') {
      this.audio.play('clayShoot');
      this.audio.startLoop('clayFlyLoop');
    } else {
      this.audio.play('duckFlap');
      this.audio.play('duckQuack');
      this.audio.startLoop('duckFlapLoop');
    }
    this.presentationTimer = this.time.delayedCall(MODE_RULES[this.mode].presentationDurationMs, () => {
      this.expirePresentation();
    });
    this.refreshHud();
  }

  private shoot(x: number, y: number) {
    if (this.run.phase !== 'PLAYING') return;
    this.run = updateTargetPositions(this.run, this.targets.filter((view) => view.body.active).map((view) => ({
      id: view.id,
      x: view.body.x,
      y: view.body.y,
      hitRadius: view.clay?.getCollisionRadius(view.scale) ?? 35,
      vx: view.vx,
      vy: view.vy,
      ageMs: view.elapsedMs,
    })));
    const scoreBefore = this.run.score;
    const result = fireShot(this.run, x, y);
    if (!result.accepted) return;
    this.run = result.run;
    this.callbacks.phaseChange(this.run.phase);
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
    if (!reduceMotion) {
      this.cameras.main.shake(100, 0.018, true);
    }
    this.audio.play('zapper');
    this.refreshHud();
    this.drawShotMarker(x, y);

    const targetView = this.targets.find((view) => view.id === result.hitTargetId);
    if (targetView) {
      targetView.body.setActive(false);
      this.callbacks.newHighScore(this.mode, this.run.score);
      this.audio.play('score');
      if (this.mode === 'C_CLAY') {
        this.audio.play('clayBreak');
        this.drawClayBreak(targetView.body.x, targetView.body.y);
        targetView.visual = 'DONE';
        targetView.body.destroy();
      } else {
        this.audio.play('fall');
        this.audio.play('duckDrop');
        targetView.visual = 'FALL';
        targetView.fallElapsedMs = 0;
        targetView.fallStartY = targetView.body.y;
        targetView.duck?.startFall();
      }
      this.drawScorePop(targetView.body.x, targetView.body.y, this.run.score - scoreBefore);
    }

    const group = this.run.currentGroup;
    if (group && group.shotsRemaining === 0) {
      for (const view of this.targets) if (view.visual === 'FLY' && view.body.active) this.beginEscape(view);
    }
    this.tryFinishPresentation();
  }

  private beginEscape(view: TargetView) {
    if (view.visual !== 'FLY' || !view.body.active) return;
    const target = this.run.currentGroup?.targets.find((candidate) => candidate.id === view.id);
    if (!target || target.resolved) return;
    this.run = escapeTarget(this.run, view.id);
    view.body.setActive(false);
    view.visual = 'ESCAPE';
    view.escapeMotion = beginEscapeMotion({ x: view.body.x, y: view.body.y, vx: view.vx, vy: view.vy });
    view.escapeStartScale = view.scale;
    view.duck?.startEscape();
    if (this.mode === 'A_ONE_DUCK') this.changeSkyForMiss();
  }

  private expirePresentation() {
    for (const view of this.targets) if (view.visual === 'FLY' && view.body.active) this.beginEscape(view);
    this.tryFinishPresentation();
  }

  private tryFinishPresentation() {
    if (this.run.phase !== 'PLAYING' && this.run.phase !== 'RESOLVING') return;
    const group = this.run.currentGroup;
    if (!group || !group.targets.every((target) => target.resolved)) return;
    if (this.targets.some((view) => view.visual === 'FALL' || view.visual === 'ESCAPE')) return;
    this.finishPresentation();
  }

  private changeSkyForMiss() {
    const missSky = escapeSkyColor(this.mode);
    if (missSky === null || this.skyChanged) return;
    this.skyChanged = true;
    this.skyTint.clear();
    this.skyTint.fillStyle(missSky, 1).fillRect(0, 0, WIDTH, HUD.groundTop);
    this.tweens.killTweensOf(this.skyTint);
    this.tweens.add({ targets: this.skyTint, alpha: 0.82, duration: 180, ease: 'Quad.Out' });
  }

  private finishPresentation() {
    if (this.run.phase !== 'PLAYING' && this.run.phase !== 'RESOLVING') return;
    this.presentationTimer?.remove(false);
    const group = this.run.currentGroup;
    if (!group) return;
    this.audio.stopLoop(this.mode === 'C_CLAY' ? 'clayFlyLoop' : 'duckFlapLoop');
    this.run = resolvePresentation(this.run);
    this.callbacks.phaseChange(this.run.phase);
    this.targets.filter((view) => view.body.active).forEach((view) => view.body.destroy());
    const success = group.hits === group.targets.length;
    if (this.mode === 'C_CLAY') {
      this.time.delayedCall(420, () => this.completeReaction());
      this.refreshHud();
      return;
    }
    if (success) {
      this.audio.play('dogBark');
    } else {
      this.audio.play('dogMiss');
    }
    this.dogEntity.emerge(success, 320, 360, () => this.completeReaction(), group.targets.length);
    if (!success) {
      this.dogCaption = this.addToWorld(this.add.graphics().setDepth(10));
      paintPixelText(this.dogCaption, 303, 351, 'HA HA', PALETTE.white, 2, 1);
      this.time.delayedCall(1_100, () => { this.dogCaption?.destroy(); this.dogCaption = undefined; });
    }
    this.refreshHud();
  }

  private showRoundResult(passed: boolean, perfect: boolean, bonus: number) {
    const copy = passed
      ? `ROUND ${this.run.round} CLEAR\n${this.run.hitsThisRound} HITS\n${perfect ? `PERFECT +${bonus}` : ''}\nTAP NEXT ROUND`
      : `ROUND ${this.run.round} OVER\n${this.run.hitsThisRound} HITS\nTAP TO RETURN`;
    this.drawPanel(copy, passed ? (perfect ? 'PERFECT' : 'ROUND COMPLETE') : 'GAME OVER');
    if (passed) this.audio.play(perfect ? 'scorePerfect' : 'score');
    else {
      this.audio.play('gameOver');
      this.callbacks.newHighScore(this.mode, this.run.score);
    }
  }

  private startNextRound() {
    this.removeOverlay();
    this.run = beginNextRound(this.run);
    this.callbacks.phaseChange(this.run.phase);
    this.startPresentation();
  }

  private togglePause() {
    if (this.run.phase === 'PAUSED') {
      this.run = resumeRun(this.run);
      this.callbacks.phaseChange(this.run.phase);
      this.removeOverlay();
      this.time.paused = false;
      this.tweens.resumeAll();
      this.audio.resumeAll();
      return;
    }
    if (this.run.phase !== 'PLAYING' && this.run.phase !== 'RESOLVING' && this.run.phase !== 'REACTION') return;
    this.run = pauseRun(this.run);
    this.callbacks.phaseChange(this.run.phase);
    this.time.paused = true;
    this.tweens.pauseAll();
    this.audio.pauseAll();
    this.audio.play('pause');
    this.drawPanel('TAP RESUME OR TITLE', 'PAUSE');
    const leave = this.add.graphics().setDepth(28).setInteractive(
      new Phaser.Geom.Rectangle(247, 353, 146, 34),
      Phaser.Geom.Rectangle.Contains,
    );
    this.paintPixelLine(leave, 266, 364, 'TITLE', PALETTE.hudBlue, 2);
    leave.once('pointerdown', () => this.callbacks.exit());
    this.overlay?.add(leave);
  }

  private performContinueAction() {
    if (this.run.phase === 'PAUSED') this.togglePause();
    else if (this.run.phase === 'ROUND_RESULT') this.startNextRound();
    else if (this.run.phase === 'GAME_OVER') this.callbacks.exit();
  }

  private drawShotMarker(x: number, y: number) {
    this.reticle.setPosition(Math.round(x), Math.round(y)).setVisible(true);
    this.worldRoot.bringToTop(this.reticle);
    this.tweens.add({ targets: this.reticle, scale: 1.18, duration: 55, yoyo: true });
  }

  private drawScorePop(x: number, y: number, points: number) {
    const score = this.addToWorld(this.add.graphics().setDepth(12));
    paintPixelText(score, x - 14, y - 30, String(points), PALETTE.white, 2, 1);
    this.tweens.add({
      targets: score,
      y: score.y - 34,
      alpha: 0,
      duration: 560,
      onComplete: () => score.destroy(),
    });
  }

  private drawClayBreak(x: number, y: number) {
    const colors = [PALETTE.clay, PALETTE.clayHighlight, PALETTE.barkLight, PALETTE.white, PALETTE.clay];
    for (let i = 0; i < colors.length; i += 1) {
      const angle = (Math.PI * 2 * i) / colors.length;
      const size = 5 + (i % 2) * 2;
      const shard = this.add.graphics().setDepth(12);
      shard.fillStyle(colors[i], 1).fillPoints([
        new Phaser.Math.Vector2(0, -size),
        new Phaser.Math.Vector2(size, Math.floor(size / 2)),
        new Phaser.Math.Vector2(-Math.floor(size / 2), size),
      ], true);
      shard.setPosition(x, y);
      this.addToWorld(shard);
      this.tweens.add({
        targets: shard,
        x: x + Math.cos(angle) * 50,
        y: y + Math.sin(angle) * 50,
        alpha: 0,
        duration: 260,
        onComplete: () => shard.destroy(),
      });
    }
  }

  private drawPanel(copy: string, heading: string) {
    this.removeOverlay();
    const plate = this.add.graphics();
    plate.fillStyle(PALETTE.overlayBlack, 1);
    plate.fillRect(112, 154, 416, 230);
    plate.lineStyle(4, PALETTE.overlayBorder, 1);
    plate.strokeRect(112, 154, 416, 230);
    const title = this.add.graphics();
    this.paintPixelLine(title, 0, 0, heading, PALETTE.titleCyan, 3);
    title.x = WIDTH / 2 - (heading.length * 18) / 2;
    title.y = 188;
    const content = this.add.graphics();
    const lines = copy.split('\n');
    lines.forEach((line, index) => this.paintPixelLine(content, 0, index * 27, line, index === lines.length - 1 ? PALETTE.hudBlue : PALETTE.resultOrange, 2));
    content.x = WIDTH / 2 - 135;
    content.y = 241;
    this.overlay = this.addToWorld(this.add.container(0, 0, [plate, title, content]).setDepth(25));
    if (heading === 'GAME OVER') {
      const returnHit = this.add.graphics().setDepth(28).setInteractive(
        new Phaser.Geom.Rectangle(214, 337, 212, 38),
        Phaser.Geom.Rectangle.Contains,
      );
      returnHit.once('pointerdown', () => this.callbacks.exit());
      this.overlay.add(returnHit);
    }
  }

  private paintPixelLine(graphics: Phaser.GameObjects.Graphics, x: number, y: number, text: string, color: number, scale: number) {
    paintPixelText(graphics, x, y, text, color, scale, 1);
  }

  private removeOverlay() {
    this.overlay?.destroy(true);
    this.overlay = undefined;
  }

  private addToWorld<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.worldRoot.add(object);
    return object;
  }

}
