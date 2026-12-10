import Phaser from 'phaser';
import type { AudioCue, AudioLoop, AudioPort } from './AudioPort';
import { AUDIO_MANIFEST, type AudioAssetManifestEntry } from './audioManifest';

const MANIFEST = AUDIO_MANIFEST as Record<AudioCue | AudioLoop, AudioAssetManifestEntry>;

export class PhaserAudioPort implements AudioPort {
  private readonly loops = new Map<AudioLoop, Phaser.Sound.BaseSound>();
  private readonly oneShots = new Map<AudioCue, Phaser.Sound.BaseSound>();

  constructor(private readonly scene: Phaser.Scene) {
    for (const cue of Object.keys(AUDIO_MANIFEST).filter((key) => key !== 'duckFlapLoop' && key !== 'clayFlyLoop') as AudioCue[]) {
      const asset = MANIFEST[cue];
      this.oneShots.set(cue, scene.sound.add(asset.assetKey, { volume: asset.volume }));
    }
    for (const loop of ['duckFlapLoop', 'clayFlyLoop'] as const) {
      const asset = MANIFEST[loop];
      this.loops.set(loop, scene.sound.add(asset.assetKey, { volume: asset.volume, loop: true }));
    }
  }

  play(cue: AudioCue) {
    const sound = this.oneShots.get(cue);
    if (!sound) return;
    if (sound.isPlaying) sound.stop();
    sound.play();
  }

  startLoop(loop: AudioLoop) {
    const sound = this.loops.get(loop);
    if (sound && !sound.isPlaying) sound.play();
  }

  stopLoop(loop: AudioLoop) {
    this.loops.get(loop)?.stop();
  }

  pauseAll() {
    this.scene.sound.pauseAll();
  }

  resumeAll() {
    this.scene.sound.resumeAll();
  }

  stopAll() {
    this.scene.sound.stopAll();
    this.oneShots.clear();
    this.loops.clear();
  }
}
