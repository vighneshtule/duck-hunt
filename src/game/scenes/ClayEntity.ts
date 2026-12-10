import Phaser from 'phaser';
import { CLAY_INITIAL_SCALE, CLAY_LAUNCH_MS, CLAY_LAUNCH_SCALE, clayCollisionRadiusAtScale, clayScaleAtAge } from '../flight';

export const CLAY_PERSPECTIVE = {
  launchScale: CLAY_LAUNCH_SCALE,
  initialScale: CLAY_INITIAL_SCALE,
  minimumScale: 0.48,
  launchMs: CLAY_LAUNCH_MS,
  collisionDiameterAtUnitScale: 48,
} as const;

export class ClayEntity {
  readonly object: Phaser.GameObjects.Container;
  private readonly disc: Phaser.GameObjects.Image;
  private readonly launchFlash: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, attach: (object: Phaser.GameObjects.GameObject) => void) {
    this.object = scene.add.container(0, 0).setDepth(6).setScale(CLAY_PERSPECTIVE.launchScale);
    this.launchFlash = scene.add.graphics();
    this.launchFlash.fillStyle(0xffd46b, 0.8);
    this.launchFlash.fillPoints([
      new Phaser.Math.Vector2(-3, 8), new Phaser.Math.Vector2(0, -9),
      new Phaser.Math.Vector2(3, 8), new Phaser.Math.Vector2(0, 2),
    ], true);
    this.launchFlash.setAlpha(0.9);
    this.disc = scene.add.image(0, 0, 'clay-target').setDisplaySize(48, 32);
    this.object.add([this.launchFlash, this.disc]);
    attach(this.object);
    scene.tweens.add({ targets: this.launchFlash, alpha: 0, duration: CLAY_PERSPECTIVE.launchMs, ease: 'Quad.Out' });
  }

  get display(): Phaser.GameObjects.Container { return this.object; }

  updatePerspective(ageMs: number, flightDurationMs: number) {
    this.object.setScale(clayScaleAtAge(ageMs, flightDurationMs));
  }

  getCollisionRadius(scale: number): number {
    return clayCollisionRadiusAtScale(scale);
  }
}
