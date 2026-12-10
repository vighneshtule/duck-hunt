import Phaser from 'phaser';
import { DOG_ANIMATIONS, type DogSpriteKey } from './dogAnimationManifest';

export type DogAnimation = 'DOG_IDLE' | 'DOG_SNIFF' | 'DOG_WALK' | 'DOG_RUN' | 'DOG_JUMP' | 'DOG_HIDE' | 'DOG_LAUGH' | 'DOG_EMERGE' | 'DOG_CATCH';

const DOG_TIMING = { walkMs: DOG_ANIMATIONS.DOG_WALK.frameDurationMs, runMs: 1_050, sniffMs: DOG_ANIMATIONS.DOG_SNIFF.frameDurationMs, jumpMs: DOG_ANIMATIONS.DOG_JUMP.frameDurationMs, emergeMs: 420, reactionMs: DOG_ANIMATIONS.DOG_CATCH_SINGLE.frameDurationMs, scale: 2.35 } as const;

export class DogEntity {
  readonly object: Phaser.GameObjects.Container;
  private readonly sprite: Phaser.GameObjects.Image;
  private state: DogAnimation = 'DOG_HIDE';
  private elapsedMs = 0;
  private introStartX = -45;
  private introEndX = 320;
  private baseY = 378;
  private onIntroComplete?: () => void;
  private onReactionComplete?: () => void;
  private walkStartX = -45;
  private reactionSuccess = false;
  private catchTexture: DogSpriteKey = 'dog-catch-0';

  constructor(scene: Phaser.Scene, attach: (object: Phaser.GameObjects.GameObject) => void) {
    this.object = scene.add.container(0, 0).setDepth(8).setVisible(false);
    this.sprite = scene.add.image(0, 0, DOG_ANIMATIONS.DOG_RUN.frames[0]).setScale(DOG_TIMING.scale);
    this.object.add(this.sprite);
    attach(this.object);
  }

  get animation(): DogAnimation { return this.state; }

  beginIntroduction(startX: number, endX: number, y: number, complete: () => void) {
    this.introStartX = startX;
    this.introEndX = endX;
    this.baseY = y;
    this.onIntroComplete = complete;
    this.object.setPosition(startX, y).setVisible(true);
    this.walkStartX = startX;
    this.transition('DOG_WALK');
  }

  emerge(success: boolean, x: number, y: number, complete: () => void, caughtTargetCount = 1) {
    this.baseY = y;
    this.object.setPosition(x, y + 36).setVisible(true);
    this.onReactionComplete = complete;
    this.transition('DOG_EMERGE');
    this.reactionSuccess = success;
    this.catchTexture = caughtTargetCount > 1 ? 'dog-catch-1' : 'dog-catch-0';
  }

  hide() {
    this.object.setVisible(false);
    this.transition('DOG_HIDE');
    this.onReactionComplete = undefined;
  }

  update(deltaMs: number) {
    if (this.state === 'DOG_HIDE' || !this.object.visible) return;
    this.elapsedMs += Math.min(Math.max(deltaMs, 0), 50);
    switch (this.state) {
      case 'DOG_RUN': {
        const t = Math.min(this.elapsedMs / DOG_TIMING.runMs, 1);
        this.object.x = Phaser.Math.Linear(this.introStartX, this.introEndX, t);
        this.sprite.setTexture(DOG_ANIMATIONS.DOG_RUN.frames[Math.floor(this.elapsedMs / DOG_ANIMATIONS.DOG_RUN.frameDurationMs) % DOG_ANIMATIONS.DOG_RUN.frames.length]);
        if (t >= 1) this.transition('DOG_SNIFF');
        break;
      }
      case 'DOG_WALK': {
        const t = Math.min(this.elapsedMs / DOG_TIMING.walkMs, 1);
        const walkEndX = this.walkStartX + 64;
        this.object.x = Phaser.Math.Linear(this.walkStartX, walkEndX, t);
        this.sprite.setTexture(DOG_ANIMATIONS.DOG_WALK.frames[0]);
        this.object.y = this.baseY + Math.sin(this.elapsedMs * 0.025) * 1.5;
        if (t >= 1) { this.introStartX = walkEndX; this.transition('DOG_RUN'); }
        break;
      }
      case 'DOG_SNIFF':
        this.sprite.setTexture(DOG_ANIMATIONS.DOG_SNIFF.frames[0]);
        this.object.y = this.baseY + Math.sin(this.elapsedMs * 0.018) * 2.5;
        if (this.elapsedMs >= DOG_TIMING.sniffMs) this.transition('DOG_JUMP');
        break;
      case 'DOG_JUMP': {
        const t = Math.min(this.elapsedMs / DOG_TIMING.jumpMs, 1);
        this.object.y = this.baseY - Math.sin(t * Math.PI) * 46 + t * t * 72;
        this.sprite.setTexture(DOG_ANIMATIONS.DOG_JUMP.frames[0]);
        if (t >= 1) {
          this.object.setVisible(false);
          this.transition('DOG_HIDE');
          const complete = this.onIntroComplete;
          this.onIntroComplete = undefined;
          complete?.();
        }
        break;
      }
      case 'DOG_EMERGE': {
        const t = Math.min(this.elapsedMs / DOG_TIMING.emergeMs, 1);
        this.object.y = this.baseY + 36 * (1 - t);
        this.sprite.setTexture(this.reactionSuccess ? this.catchTexture : DOG_ANIMATIONS.DOG_LAUGH.frames[0]);
        if (t >= 1) this.transition(this.reactionSuccess ? 'DOG_CATCH' : 'DOG_LAUGH');
        break;
      }
      case 'DOG_CATCH':
        this.sprite.setTexture(this.catchTexture);
        this.object.y = this.baseY + Math.sin(this.elapsedMs * 0.012) * 1.5;
        if (this.elapsedMs >= DOG_TIMING.reactionMs) this.finishReaction();
        break;
      case 'DOG_IDLE':
        this.sprite.setTexture(DOG_ANIMATIONS.DOG_RUN.frames[0]);
        break;
      case 'DOG_LAUGH':
        this.sprite.setTexture(DOG_ANIMATIONS.DOG_LAUGH.frames[Math.floor(this.elapsedMs / DOG_ANIMATIONS.DOG_LAUGH.frameDurationMs) % DOG_ANIMATIONS.DOG_LAUGH.frames.length]);
        if (this.elapsedMs >= DOG_TIMING.reactionMs) this.finishReaction();
        break;
      default:
        break;
    }
  }

  private finishReaction() {
    this.object.setVisible(false);
    this.transition('DOG_HIDE');
    const complete = this.onReactionComplete;
    this.onReactionComplete = undefined;
    complete?.();
  }

  private transition(state: DogAnimation) {
    this.state = state;
    this.elapsedMs = 0;
  }
}
