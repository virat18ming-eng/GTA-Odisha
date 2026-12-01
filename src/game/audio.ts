import type { RadioStationId, VehicleType, WeaponId } from './types';

export interface RadioStationMeta {
  id: RadioStationId;
  freq: string;
  name: string;
  vibe: string;
  bpm: number;
}

export const ODISHA_RADIO_STATIONS: RadioStationMeta[] = [
  {
    id: 'sambalpuri_fm',
    freq: '104.8 FM',
    name: 'Sambalpuri Folk Beats',
    vibe: 'Dhol · Madal · Bansuri Fusion',
    bpm: 124,
  },
  {
    id: 'janpath_synth',
    freq: '92.7 FM',
    name: 'Janpath Night Cruiser',
    vibe: 'Highway Synthwave & Bass',
    bpm: 112,
  },
  {
    id: 'puri_chill',
    freq: '98.3 FM',
    name: 'Puri Coastal Breeze',
    vibe: 'Golden Beach Sunset Lo-Fi',
    bpm: 92,
  },
  {
    id: 'off',
    freq: 'OFF',
    name: 'Radio Off',
    vibe: 'Ambient Odisha Streets',
    bpm: 0,
  },
];

// Pentatonic D-major / Sambalpuri folk melody frequencies (Hz)
const SAMBALPURI_LEAD = [
  587.33, 659.25, 739.99, 880.0, 739.99, 659.25, 587.33, 440.0,
  587.33, 739.99, 880.0, 987.77, 880.0, 739.99, 659.25, 587.33,
];
const JANPATH_BASS = [
  110.0, 110.0, 130.81, 110.0, 146.83, 146.83, 130.81, 98.0,
  110.0, 110.0, 164.81, 146.83, 130.81, 110.0, 98.0, 110.0,
];
const JANPATH_LEAD = [
  440.0, 0, 523.25, 0, 587.33, 659.25, 587.33, 0,
  523.25, 0, 659.25, 783.99, 659.25, 523.25, 493.88, 0,
];
const PURI_CHORDS = [
  [261.63, 329.63, 392.0],
  [220.0, 261.63, 329.63],
  [174.61, 220.0, 261.63],
  [196.0, 246.94, 293.66],
];

/**
 * Procedural Web Audio synthesizer for GTA ODISHA:
 * - Multi-harmonic realistic engine RPM + gear-shift overtone
 * - 3 live synthesized Odisha FM Radio Music Stations (Sambalpuri Folk, Janpath Synth, Puri Coastal)
 * - Authentic Indian double-tone horns, police siren, tire screech, nitro boost, thunder, cricket crack & chimes
 */
export class OdishaAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private sirenPhase = 0;
  private radioStation: RadioStationId = 'sambalpuri_fm';
  private stepAccum = 0;
  private stepIndex = 0;
  private screechCooldown = 0;
  private thunderCooldown = 6;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.44, this.ctx.currentTime, 0.04);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public getRadioStation(): RadioStationId {
    return this.radioStation;
  }

  public getRadioMeta(): RadioStationMeta {
    return ODISHA_RADIO_STATIONS.find((s) => s.id === this.radioStation) ?? ODISHA_RADIO_STATIONS[0];
  }

  public setRadioStation(station: RadioStationId): RadioStationMeta {
    this.radioStation = station;
    this.stepIndex = 0;
    this.stepAccum = 0;
    return this.getRadioMeta();
  }

  public cycleRadioStation(): RadioStationMeta {
    const idx = ODISHA_RADIO_STATIONS.findIndex((s) => s.id === this.radioStation);
    const next = ODISHA_RADIO_STATIONS[(idx + 1) % ODISHA_RADIO_STATIONS.length];
    return this.setRadioStation(next.id);
  }

  public unlock(fromUserGesture = true): void {
    if (typeof window === 'undefined') return;
    const userActivation = (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }).userActivation;
    if (!fromUserGesture || (userActivation && !userActivation.hasBeenActive)) {
      return;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.44;
        this.masterGain.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.28;
        this.musicGain.connect(this.masterGain);

        // Pre-bake 1.5s white noise buffer for tire screech, nitro whoosh & monsoon thunder
        const sampleRate = this.ctx.sampleRate;
        const len = Math.floor(sampleRate * 1.5);
        this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        // Dual-oscillator realistic engine rumble
        this.engineOsc = this.ctx.createOscillator();
        this.engineOsc.type = 'sawtooth';
        this.engineOsc.frequency.value = 58;

        this.engineSubOsc = this.ctx.createOscillator();
        this.engineSubOsc.type = 'triangle';
        this.engineSubOsc.frequency.value = 29;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 280;

        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.value = 0;
        this.engineOsc.connect(filter);
        this.engineSubOsc.connect(filter);
        filter.connect(this.engineGain);
        this.engineGain.connect(this.masterGain);
        this.engineOsc.start();
        this.engineSubOsc.start();

        // Police siren oscillator
        this.sirenOsc = this.ctx.createOscillator();
        this.sirenOsc.type = 'triangle';
        this.sirenOsc.frequency.value = 660;
        this.sirenGain = this.ctx.createGain();
        this.sirenGain.gain.value = 0;
        this.sirenOsc.connect(this.sirenGain);
        this.sirenGain.connect(this.masterGain);
        this.sirenOsc.start();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public updateLoops(
    inVehicle: boolean,
    speedRatio: number,
    vehicleType: VehicleType | null,
    policeActive: boolean,
    paused: boolean,
    dt: number,
    isMonsoon = false,
    isNitro = false,
    allowAmbientRadio = false
  ): void {
    if (!this.ctx || !this.engineGain || !this.engineOsc || !this.engineSubOsc || !this.sirenGain || !this.sirenOsc) {
      return;
    }
    const now = this.ctx.currentTime;
    if (paused || this.muted) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.05);
      this.sirenGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    if (this.screechCooldown > 0) this.screechCooldown -= dt;

    // Realistic gear-stepped engine RPM
    if (inVehicle && vehicleType) {
      const absSpd = Math.min(1.35, Math.abs(speedRatio));
      const gearStep = (absSpd * 4) % 1;
      const gearBase = Math.floor(absSpd * 3.5) * 14;
      const baseFreq =
        vehicleType === 'bike'
          ? 76
          : vehicleType === 'auto'
            ? 88
            : vehicleType === 'bus' || vehicleType === 'truck'
              ? 40
              : 56;
      const nitroBoostHz = isNitro ? 42 : 0;
      const targetFreq = baseFreq + gearBase + gearStep * (vehicleType === 'bike' ? 115 : 68) + nitroBoostHz;
      this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.045);
      this.engineSubOsc.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.045);
      this.engineGain.gain.setTargetAtTime(0.1 + Math.min(0.12, absSpd * 0.095), now, 0.07);
    } else {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
    }

    // Police wail siren
    if (policeActive) {
      this.sirenPhase += dt * 3.5;
      const wail = 650 + Math.sin(this.sirenPhase) * 255;
      this.sirenOsc.frequency.setTargetAtTime(wail, now, 0.04);
      this.sirenGain.gain.setTargetAtTime(0.082, now, 0.1);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.12);
    }

    // Monsoon distant thunder ambience
    if (isMonsoon) {
      this.thunderCooldown -= dt;
      if (this.thunderCooldown <= 0) {
        this.thunderCooldown = 14 + Math.random() * 14;
        this.playThunder();
      }
    }

    // Live Procedural Odisha Radio Sequencer (plays in vehicles, intro, or when toggled)
    if (this.radioStation !== 'off' && (inVehicle || allowAmbientRadio)) {
      const meta = this.getRadioMeta();
      if (meta.bpm > 0) {
        const stepDur = 60 / meta.bpm / 2; // eighth notes
        this.stepAccum += dt;
        if (this.stepAccum >= stepDur) {
          this.stepAccum -= stepDur;
          this.triggerRadioStep(this.radioStation, this.stepIndex, inVehicle ? 1.0 : 0.65);
          this.stepIndex = (this.stepIndex + 1) % 16;
        }
      }
    }
  }

  private triggerRadioStep(station: RadioStationId, step: number, volScale: number): void {
    if (!this.ctx || !this.musicGain || this.muted) return;
    const now = this.ctx.currentTime;

    if (station === 'sambalpuri_fm') {
      // Traditional Odia dhol/madal 16-step groove: Dha - Tin - Dha Dha - Tin
      if (step % 4 === 0 || step === 10 || step === 14) {
        this.playPercDrum(118, 48, 0.13, 0.22 * volScale, now);
      }
      if (step % 4 === 2 || step === 7 || step === 15) {
        this.playPercDrum(290, 175, 0.075, 0.14 * volScale, now);
      }
      // Bansuri / sitar folk lead note
      const note = SAMBALPURI_LEAD[step];
      if (note && (step % 2 === 0 || step === 5 || step === 13)) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.11 * volScale, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.26);
      }
    } else if (station === 'janpath_synth') {
      // Driving highway synthwave kick + pulsing saw bass + neon arpeggio
      if (step % 4 === 0) this.playPercDrum(110, 42, 0.14, 0.22 * volScale, now);
      if (step % 4 === 2) this.playPercDrum(240, 130, 0.06, 0.1 * volScale, now);

      const bassF = JANPATH_BASS[step];
      const bOsc = this.ctx.createOscillator();
      const bFilt = this.ctx.createBiquadFilter();
      const bG = this.ctx.createGain();
      bOsc.type = 'sawtooth';
      bOsc.frequency.setValueAtTime(bassF, now);
      bFilt.type = 'lowpass';
      bFilt.frequency.setValueAtTime(520, now);
      bG.gain.setValueAtTime(0.09 * volScale, now);
      bG.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      bOsc.connect(bFilt);
      bFilt.connect(bG);
      bG.connect(this.musicGain);
      bOsc.start(now);
      bOsc.stop(now + 0.21);

      const leadF = JANPATH_LEAD[step];
      if (leadF > 0) {
        const lOsc = this.ctx.createOscillator();
        const lG = this.ctx.createGain();
        lOsc.type = 'square';
        lOsc.frequency.setValueAtTime(leadF, now);
        lG.gain.setValueAtTime(0.045 * volScale, now);
        lG.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        lOsc.connect(lG);
        lG.connect(this.musicGain);
        lOsc.start(now);
        lOsc.stop(now + 0.24);
      }
    } else if (station === 'puri_chill') {
      // Warm Puri beach sunset chords on beats 0, 4, 8, 12 + gentle kalimba pluck
      if (step % 4 === 0) {
        const chord = PURI_CHORDS[Math.floor(step / 4) % PURI_CHORDS.length];
        chord.forEach((f) => {
          if (!this.ctx || !this.musicGain) return;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, now);
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.065 * volScale, now + 0.08);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
          osc.connect(g);
          g.connect(this.musicGain);
          osc.start(now);
          osc.stop(now + 0.98);
        });
      }
      if (step % 2 === 1) {
        const chord = PURI_CHORDS[Math.floor(step / 4) % PURI_CHORDS.length];
        const pluck = chord[step % chord.length] * 2;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(pluck, now);
        g.gain.setValueAtTime(0.055 * volScale, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.3);
      }
    }
  }

  private playPercDrum(startHz: number, endHz: number, dur: number, vol: number, now: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playTireScreech(intensity = 0.6): void {
    if (this.muted || this.screechCooldown > 0 || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    this.screechCooldown = 0.22;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1650 + Math.random() * 400, now);
    filter.Q.value = 9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11 * Math.min(1, intensity), now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.26);
  }

  public playNitroBoost(): void {
    if (this.muted || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1450, now + 0.28);
    filter.Q.value = 2.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.36);
  }

  public playThunder(): void {
    if (this.muted || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(165, now);
    filter.frequency.exponentialRampToValueAtTime(48, now + 1.3);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 1.48);
  }

  public playCricketCrack(runs: number): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(runs >= 4 ? 720 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.08);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
    if (runs >= 4) {
      this.playChime('mission');
    } else if (runs > 0) {
      this.playChime('cash');
    }
  }

  public playHorn(vehicleType: VehicleType): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const freqs =
      vehicleType === 'truck' || vehicleType === 'bus'
        ? [245, 310, 390]
        : vehicleType === 'bike'
          ? [520, 650]
          : [410, 515];

    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = vehicleType === 'truck' ? 'sawtooth' : 'square';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1400;

      osc.frequency.setValueAtTime(f, now + idx * 0.02);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14 / freqs.length, now + 0.025);
      gain.gain.setValueAtTime(0.14 / freqs.length, now + 0.24);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.38);
    });
  }

  public playImpact(strength = 0.6): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0.2, Math.min(1, strength));

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140 * clamped + 50, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.22);

    gain.gain.setValueAtTime(0.32 * clamped, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playJump(isWater = false): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isWater ? 'sine' : 'triangle';
    const jitter = 0.92 + Math.random() * 0.16;
    osc.frequency.setValueAtTime((isWater ? 240 : 180) * jitter, now);
    osc.frequency.exponentialRampToValueAtTime((isWater ? 110 : 340) * jitter, now + 0.14);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playFootstep(inWater = false): void {
    if (this.muted) return;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const pitch = (inWater ? 260 : 95) * (0.9 + Math.random() * 0.2);
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.45, now + 0.07);
    gain.gain.setValueAtTime(inWater ? 0.08 : 0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playChime(kind: 'discover' | 'mission' | 'cash' | 'wanted' | 'stunt'): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const notes =
      kind === 'mission'
        ? [523.25, 659.25, 783.99, 1046.5]
        : kind === 'stunt'
          ? [587.33, 739.99, 880.0, 1174.66]
          : kind === 'discover'
            ? [440, 554.37, 659.25]
            : kind === 'wanted'
              ? [320, 240]
              : [660, 880];

    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = kind === 'wanted' ? 'sawtooth' : 'sine';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  public playGunshot(weaponId: WeaponId): void {
    if (this.muted || weaponId === 'unarmed') return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // Punchy low-end body thump
    const body = this.ctx.createOscillator();
    const bodyG = this.ctx.createGain();
    body.type = weaponId === 'shotgun' ? 'sawtooth' : 'triangle';
    const startHz = weaponId === 'shotgun' ? 155 : weaponId === 'rifle' ? 210 : weaponId === 'smg' ? 280 : 230;
    const dur = weaponId === 'shotgun' ? 0.24 : weaponId === 'rifle' ? 0.17 : 0.12;
    body.frequency.setValueAtTime(startHz, now);
    body.frequency.exponentialRampToValueAtTime(36, now + dur);
    bodyG.gain.setValueAtTime(weaponId === 'shotgun' ? 0.42 : 0.28, now);
    bodyG.gain.exponentialRampToValueAtTime(0.001, now + dur);
    body.connect(bodyG);
    bodyG.connect(this.masterGain);
    body.start(now);
    body.stop(now + dur + 0.02);

    // Crisp muzzle crack noise burst
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(weaponId === 'shotgun' ? 920 : weaponId === 'smg' ? 1950 : 1450, now);
      filt.Q.value = 0.85;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(weaponId === 'shotgun' ? 0.48 : 0.32, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + dur * 1.15);
      src.connect(filt);
      filt.connect(ng);
      ng.connect(this.masterGain);
      src.start(now);
      src.stop(now + dur * 1.2);
    }
  }

  public playReloadClick(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [0, 0.14].forEach((offset, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(i === 0 ? 780 : 1120, now + offset);
      osc.frequency.exponentialRampToValueAtTime(320, now + offset + 0.045);
      g.gain.setValueAtTime(0.11, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.05);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.06);
    });
  }

  public playTargetDing(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1320, now);
    osc.frequency.exponentialRampToValueAtTime(1760, now + 0.09);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  public playPhoneBeep(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1174.66, now + 0.06);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public dispose(): void {
    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      this.sirenOsc?.stop();
      this.ctx?.close();
    } catch {
      // ignore cleanup errors
    }
    this.ctx = null;
  }
}
