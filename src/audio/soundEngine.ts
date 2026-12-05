class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public unlock() {
    if (this.muted) return;
    if (!this.ctx && typeof window !== 'undefined') {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType, vol: number) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playPickHit() {
    this.tone(420 + Math.random() * 90, 170, 0.065, 'triangle', 0.09);
  }

  public playOreCrack(isRare = false) {
    if (isRare) {
      this.tone(520, 980, 0.22, 'sine', 0.14);
      setTimeout(() => this.tone(780, 1180, 0.18, 'triangle', 0.1), 80);
    } else {
      this.tone(240, 85, 0.14, 'square', 0.09);
    }
  }

  public playPickup() {
    this.tone(580, 820, 0.08, 'sine', 0.08);
  }

  public playToss() {
    this.tone(260, 440, 0.11, 'triangle', 0.09);
  }

  public playSmelt() {
    this.tone(330, 560, 0.16, 'triangle', 0.13);
    setTimeout(() => this.tone(660, 880, 0.16, 'sine', 0.11), 85);
  }

  public playCaveInHit() {
    this.tone(110, 38, 0.34, 'sawtooth', 0.2);
  }

  public playSurge() {
    this.tone(220, 620, 0.28, 'sawtooth', 0.15);
  }

  public playRelic() {
    this.tone(440, 880, 0.24, 'sine', 0.13);
  }
}

export const soundEngine = new SoundEngine();
