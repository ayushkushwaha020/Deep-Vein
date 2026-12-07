class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private ambientGain: GainNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;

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
    if (this.ctx && !this.ambientSource) {
      this.startAmbientLoop(this.ctx);
    }
  }

  private startAmbientLoop(ctx: AudioContext) {
    try {
      const dur = 3.0;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.015 * w) / 1.015;
        data[i] = last * 1.9;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 210;

      const gain = ctx.createGain();
      gain.gain.value = this.muted ? 0 : 0.025;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.ambientSource = src;
      this.ambientGain = gain;
    } catch {
      // Ignore Web Audio ambient restrictions
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(this.muted ? 0 : 0.025, this.ctx.currentTime, 0.08);
    }
    if (!this.muted) this.unlock();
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

  public playComboChime(feverMult: number) {
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const idx = Math.min(notes.length - 1, Math.max(0, Math.round((feverMult - 1) * 2.5)));
    this.tone(notes[idx], notes[idx] * 1.03, 0.2, 'sine', 0.065);
  }
}

export const soundEngine = new SoundEngine();
