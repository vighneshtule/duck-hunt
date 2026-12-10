import Phaser from 'phaser';
import type { DuckPalette } from '../types';
import { DUCK_ANIMATIONS, duckAnimationFor, duckTextureKey, type DuckFlightAnimation } from './duckAnimationManifest';

export class DuckEntity {
  readonly object: Phaser.GameObjects.Container;
  private readonly sprite: Phaser.GameObjects.Image;
  private animation: DuckFlightAnimation = 'FLY_UP';
  private desiredAnimation: DuckFlightAnimation = 'FLY_UP';
  private elapsedMs = 0;
  private currentTexture = '';
  private rotation = 0;
  private turnStartRotation = 0;
  private turnEndRotation = 0;

  constructor(scene: Phaser.Scene, readonly palette: DuckPalette, attach: (object: Phaser.GameObjects.GameObject) => void) {
    this.object = scene.add.container(0, 0).setDepth(6).setScale(0.9);
    this.sprite = scene.add.image(0, 0, duckTextureKey(palette, DUCK_ANIMATIONS.FLY_UP[0])).setScale(2.1);
    this.currentTexture = this.sprite.texture.key;
    this.object.add(this.sprite);
    attach(this.object);
  }

  fly(vx: number, vy: number, deltaMs: number) {
    const next = duckAnimationFor(vx, vy);
    const facingAngle = Math.atan2(vy, vx);
    const turnAngle = normalizeAngle(facingAngle - (vx < 0 ? Math.PI : 0));
    if (next !== this.desiredAnimation) {
      this.desiredAnimation = next;
      this.animation = 'TURN';
      this.elapsedMs = 0;
      this.turnStartRotation = this.rotation;
      this.turnEndRotation = turnAngle;
    } else if (this.animation === 'TURN' && this.elapsedMs >= 180) {
      this.animation = this.desiredAnimation;
      this.elapsedMs = 0;
      this.rotation = this.turnEndRotation;
    }
    this.elapsedMs += deltaMs;
    if (this.animation === 'TURN') {
      const t = Math.min(1, this.elapsedMs / 180);
      const eased = t * t * (3 - 2 * t);
      this.rotation = this.turnStartRotation + normalizeAngle(this.turnEndRotation - this.turnStartRotation) * eased;
    } else {
      this.rotation = turnAngle;
    }
    this.setFrame(this.frameFor(this.animation));
    this.object.setRotation(this.rotation);
    this.sprite.setFlipX(vx < 0);
    this.sprite.setFlipY(Math.abs(vx) < 30 && vy > 0);
  }

  startFall() {
    this.animation = 'FALL';
    this.elapsedMs = 0;
    this.object.setRotation(0);
  }

  fall(deltaMs: number) {
    this.elapsedMs += deltaMs;
    this.setFrame(this.frameFor('FALL'));
    this.object.setAngle(Math.min(220, this.object.angle + deltaMs * 0.24));
  }

  startEscape() {
    this.animation = 'ESCAPE';
    this.elapsedMs = 0;
  }

  escape(deltaMs: number) {
    this.elapsedMs += deltaMs;
    this.setFrame(this.frameFor('ESCAPE'));
  }

  private frameFor(animation: DuckFlightAnimation): number {
    const frames = DUCK_ANIMATIONS[animation];
    return frames[Math.floor(this.elapsedMs / (animation === 'TURN' ? 100 : 85)) % frames.length];
  }

  private setFrame(frame: number) {
    const key = duckTextureKey(this.palette, frame);
    const scene = this.sprite.scene;
    if (key === this.currentTexture || !scene || !scene.textures.exists(key)) return;
    this.currentTexture = key;
    this.sprite.setTexture(key);
  }
}

function normalizeAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}
