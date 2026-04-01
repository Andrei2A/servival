/**
 * SoundManager - Procedural audio generation for a 3D zombie survival game.
 * Uses the Web Audio API exclusively; no audio files are needed.
 */
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this._masterVolume = 0.5;
    this._footstepSide = 0; // alternates 0/1 for left/right
    this._ambienceRunning = false;
  }

  // ---------------------------------------------------------------
  // Initialization
  // ---------------------------------------------------------------

  /**
   * Must be called inside a user-gesture handler (click / keydown) so the
   * browser allows audio playback.
   */
  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this._masterVolume;
    this.masterGain.connect(this.ctx.destination);
  }

  get masterVolume() {
    return this._masterVolume;
  }

  set masterVolume(v) {
    this._masterVolume = Math.max(0, Math.min(1, v));
    if (this.masterGain) {
      this.masterGain.gain.value = this._masterVolume;
    }
  }

  // ---------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------

  /** Return current audio-context time (shorthand). */
  _now() {
    return this.ctx.currentTime;
  }

  /** Create a mono AudioBuffer filled with white noise of the given duration. */
  _noiseBuffer(duration) {
    const length = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  /** Create a BufferSourceNode from a noise buffer. */
  _noiseSrc(duration) {
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(duration);
    return src;
  }

  /** Random float in [lo, hi). */
  _rand(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }

  /** Ensure AudioContext is ready; warn if not. */
  _ensure() {
    if (!this.ctx) {
      console.warn('SoundManager: call init() after a user gesture first.');
      return false;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return true;
  }

  // ---------------------------------------------------------------
  // 1. Gunshot
  // ---------------------------------------------------------------

  gunshot() {
    if (!this._ensure()) return;
    const t = this._now();

    // --- noise burst (the "crack") ---
    const noise = this._noiseSrc(0.08);
    const noiseFilt = this.ctx.createBiquadFilter();
    noiseFilt.type = 'lowpass';
    noiseFilt.frequency.setValueAtTime(3500, t);
    noiseFilt.frequency.exponentialRampToValueAtTime(300, t + 0.06);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.8, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

    noise.connect(noiseFilt);
    noiseFilt.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(t);
    noise.stop(t + 0.08);

    // --- low "thump" ---
    const bass = this.ctx.createOscillator();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(this._rand(75, 90), t);
    bass.frequency.exponentialRampToValueAtTime(30, t + 0.1);

    const bassGain = this.ctx.createGain();
    bassGain.gain.setValueAtTime(0.6, t);
    bassGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    bass.connect(bassGain);
    bassGain.connect(this.masterGain);
    bass.start(t);
    bass.stop(t + 0.15);

    // --- mid snap layer ---
    const snap = this.ctx.createOscillator();
    snap.type = 'square';
    snap.frequency.setValueAtTime(800, t);
    snap.frequency.exponentialRampToValueAtTime(200, t + 0.03);

    const snapGain = this.ctx.createGain();
    snapGain.gain.setValueAtTime(0.15, t);
    snapGain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

    snap.connect(snapGain);
    snapGain.connect(this.masterGain);
    snap.start(t);
    snap.stop(t + 0.06);
  }

  // ---------------------------------------------------------------
  // 1b. Pistol Shot (quieter gunshot)
  // ---------------------------------------------------------------

  pistolShot() {
    if (!this._ensure()) return;
    const t = this._now();

    // Shorter, quieter noise burst
    const noise = this._noiseSrc(0.05);
    const noiseFilt = this.ctx.createBiquadFilter();
    noiseFilt.type = 'lowpass';
    noiseFilt.frequency.setValueAtTime(2500, t);
    noiseFilt.frequency.exponentialRampToValueAtTime(300, t + 0.04);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.4, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

    noise.connect(noiseFilt);
    noiseFilt.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(t);
    noise.stop(t + 0.05);

    // Smaller thump
    const bass = this.ctx.createOscillator();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(this._rand(90, 110), t);
    bass.frequency.exponentialRampToValueAtTime(40, t + 0.06);

    const bassGain = this.ctx.createGain();
    bassGain.gain.setValueAtTime(0.3, t);
    bassGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

    bass.connect(bassGain);
    bassGain.connect(this.masterGain);
    bass.start(t);
    bass.stop(t + 0.1);
  }

  // ---------------------------------------------------------------
  // 1c. Shotgun Blast (louder, boomier gunshot)
  // ---------------------------------------------------------------

  shotgunBlast() {
    if (!this._ensure()) return;
    const t = this._now();

    // Heavy noise burst
    const noise = this._noiseSrc(0.12);
    const noiseFilt = this.ctx.createBiquadFilter();
    noiseFilt.type = 'lowpass';
    noiseFilt.frequency.setValueAtTime(4000, t);
    noiseFilt.frequency.exponentialRampToValueAtTime(200, t + 0.1);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(1.0, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

    noise.connect(noiseFilt);
    noiseFilt.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(t);
    noise.stop(t + 0.12);

    // Heavy bass boom
    const bass = this.ctx.createOscillator();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(this._rand(50, 70), t);
    bass.frequency.exponentialRampToValueAtTime(20, t + 0.2);

    const bassGain = this.ctx.createGain();
    bassGain.gain.setValueAtTime(0.9, t);
    bassGain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

    bass.connect(bassGain);
    bassGain.connect(this.masterGain);
    bass.start(t);
    bass.stop(t + 0.3);

    // Mid-range snap
    const snap = this.ctx.createOscillator();
    snap.type = 'square';
    snap.frequency.setValueAtTime(600, t);
    snap.frequency.exponentialRampToValueAtTime(150, t + 0.05);

    const snapGain = this.ctx.createGain();
    snapGain.gain.setValueAtTime(0.25, t);
    snapGain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

    snap.connect(snapGain);
    snapGain.connect(this.masterGain);
    snap.start(t);
    snap.stop(t + 0.08);
  }

  // ---------------------------------------------------------------
  // 1d. Bat Hit (melee thwack)
  // ---------------------------------------------------------------

  batHit() {
    if (!this._ensure()) return;
    const t = this._now();

    // Woody thump
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this._rand(150, 200), t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.1);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.5, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.2);

    // Short noise for impact
    const noise = this._noiseSrc(0.04);
    const noiseFilt = this.ctx.createBiquadFilter();
    noiseFilt.type = 'bandpass';
    noiseFilt.frequency.value = 1200;
    noiseFilt.Q.value = 1;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.3, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

    noise.connect(noiseFilt);
    noiseFilt.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(t);
    noise.stop(t + 0.05);
  }

  // ---------------------------------------------------------------
  // 2. Zombie Grunt
  // ---------------------------------------------------------------

  zombieGrunt() {
    if (!this._ensure()) return;
    const t = this._now();
    const baseFreq = this._rand(80, 120);
    const duration = this._rand(0.4, 0.6);

    // --- growl oscillator ---
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(baseFreq, t);

    // slow wobble via LFO
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = this._rand(4, 8);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = this._rand(10, 25);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    // lowpass filter
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(400, t);
    filt.Q.value = 2;

    // volume envelope
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.35, t + 0.05);
    gain.gain.setValueAtTime(0.35, t + duration * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.masterGain);

    lfo.start(t);
    osc.start(t);
    osc.stop(t + duration + 0.01);
    lfo.stop(t + duration + 0.01);
  }

  // ---------------------------------------------------------------
  // 3. Zombie Scream (red-eyed)
  // ---------------------------------------------------------------

  zombieScream() {
    if (!this._ensure()) return;
    const t = this._now();
    const baseFreq = this._rand(150, 300);
    const duration = this._rand(0.25, 0.4);

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.linearRampToValueAtTime(baseFreq * 1.3, t + duration * 0.3);
    osc.frequency.linearRampToValueAtTime(baseFreq * 0.7, t + duration);

    // rapid vibrato
    const vib = this.ctx.createOscillator();
    vib.type = 'sine';
    vib.frequency.value = this._rand(18, 30);
    const vibGain = this.ctx.createGain();
    vibGain.gain.value = this._rand(25, 50);
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    // bandpass
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = baseFreq * 2;
    bp.Q.value = 1.5;

    // second harmonic layer
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(baseFreq * 1.5, t);
    osc2.frequency.linearRampToValueAtTime(baseFreq * 0.8, t + duration);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.08, t);
    osc2Gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc2.connect(osc2Gain);
    osc2Gain.connect(this.masterGain);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.4, t + 0.02);
    gain.gain.setValueAtTime(0.4, t + duration * 0.5);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);

    vib.start(t);
    osc.start(t);
    osc2.start(t);
    osc.stop(t + duration + 0.01);
    osc2.stop(t + duration + 0.01);
    vib.stop(t + duration + 0.01);
  }

  // ---------------------------------------------------------------
  // 4. Player Hurt ("ugh")
  // ---------------------------------------------------------------

  playerHurt() {
    if (!this._ensure()) return;
    const t = this._now();
    const duration = 0.2;

    // filtered noise component (vocal quality)
    const noise = this._noiseSrc(duration);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(500, t);
    bp.frequency.exponentialRampToValueAtTime(200, t + duration);
    bp.Q.value = 3;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.25, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    noise.connect(bp);
    bp.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(t);
    noise.stop(t + duration + 0.01);

    // low pitched vocal body
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this._rand(115, 130), t);
    osc.frequency.exponentialRampToValueAtTime(70, t + duration);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.3, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + duration + 0.01);

    // formant-like second harmonic
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(this._rand(230, 270), t);
    osc2.frequency.exponentialRampToValueAtTime(140, t + duration);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.12, t);
    osc2Gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc2.connect(osc2Gain);
    osc2Gain.connect(this.masterGain);
    osc2.start(t);
    osc2.stop(t + duration + 0.01);
  }

  // ---------------------------------------------------------------
  // 5. Player Scream (grabbed)
  // ---------------------------------------------------------------

  playerScream() {
    if (!this._ensure()) return;
    const t = this._now();
    const duration = 0.8;

    // main vocal tone — drops in pitch
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this._rand(290, 320), t);
    osc.frequency.setValueAtTime(this._rand(290, 320), t + 0.1);
    osc.frequency.exponentialRampToValueAtTime(150, t + duration);

    // vibrato
    const vib = this.ctx.createOscillator();
    vib.type = 'sine';
    vib.frequency.value = 6;
    const vibGain = this.ctx.createGain();
    vibGain.gain.value = 12;
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.001, t);
    oscGain.gain.linearRampToValueAtTime(0.35, t + 0.05);
    oscGain.gain.setValueAtTime(0.35, t + 0.3);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);

    // noise layer for breathiness
    const noise = this._noiseSrc(duration);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(800, t);
    bp.frequency.exponentialRampToValueAtTime(300, t + duration);
    bp.Q.value = 2;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, t);
    noiseGain.gain.linearRampToValueAtTime(0.15, t + 0.05);
    noiseGain.gain.setValueAtTime(0.15, t + 0.3);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    noise.connect(bp);
    bp.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    // second harmonic for richer timbre
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(600, t);
    osc2.frequency.exponentialRampToValueAtTime(250, t + duration);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.001, t);
    osc2Gain.gain.linearRampToValueAtTime(0.1, t + 0.05);
    osc2Gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc2.connect(osc2Gain);
    osc2Gain.connect(this.masterGain);

    vib.start(t);
    osc.start(t);
    osc2.start(t);
    noise.start(t);
    noise.stop(t + duration + 0.01);
    osc.stop(t + duration + 0.01);
    osc2.stop(t + duration + 0.01);
    vib.stop(t + duration + 0.01);
  }

  // ---------------------------------------------------------------
  // 6. Footstep
  // ---------------------------------------------------------------

  footstep() {
    if (!this._ensure()) return;
    const t = this._now();
    const side = this._footstepSide;
    this._footstepSide = 1 - this._footstepSide;

    const duration = 0.035;
    const filterFreq = side === 0 ? this._rand(800, 1000) : this._rand(600, 800);

    const noise = this._noiseSrc(duration);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = filterFreq;
    filt.Q.value = 1;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    // tiny thump for ground impact
    const thump = this.ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(side === 0 ? 90 : 75, t);
    thump.frequency.exponentialRampToValueAtTime(30, t + 0.04);

    const thumpGain = this.ctx.createGain();
    thumpGain.gain.setValueAtTime(0.06, t);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

    noise.connect(filt);
    filt.connect(gain);
    gain.connect(this.masterGain);

    thump.connect(thumpGain);
    thumpGain.connect(this.masterGain);

    noise.start(t);
    noise.stop(t + duration + 0.01);
    thump.start(t);
    thump.stop(t + 0.05);
  }

  // ---------------------------------------------------------------
  // 7. Ammo Pickup
  // ---------------------------------------------------------------

  ammoPickup() {
    if (!this._ensure()) return;
    const t = this._now();

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.setValueAtTime(1200, t + 0.1);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.setValueAtTime(0.3, t + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.26);

    // slight shimmer overtone
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1600, t);
    osc2.frequency.setValueAtTime(2400, t + 0.1);

    const gain2 = this.ctx.createGain();
    gain2.gain.setValueAtTime(0.08, t);
    gain2.gain.setValueAtTime(0.08, t + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

    osc2.connect(gain2);
    gain2.connect(this.masterGain);
    osc2.start(t);
    osc2.stop(t + 0.31);
  }

  // ---------------------------------------------------------------
  // 8. Zombie Death
  // ---------------------------------------------------------------

  zombieDeath() {
    if (!this._ensure()) return;
    const t = this._now();
    const duration = this._rand(0.45, 0.6);

    // low groan dropping in pitch
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(this._rand(90, 110), t);
    osc.frequency.exponentialRampToValueAtTime(40, t + duration);

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(600, t);
    filt.frequency.exponentialRampToValueAtTime(100, t + duration);
    filt.Q.value = 2;

    // slow LFO for wobble
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = this._rand(3, 6);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 8;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.4, t + 0.03);
    gain.gain.setValueAtTime(0.4, t + duration * 0.4);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.masterGain);

    // noise layer for grit
    const noise = this._noiseSrc(duration);
    const noiseFilt = this.ctx.createBiquadFilter();
    noiseFilt.type = 'lowpass';
    noiseFilt.frequency.value = 300;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, t);
    noiseGain.gain.linearRampToValueAtTime(0.12, t + 0.03);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    noise.connect(noiseFilt);
    noiseFilt.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    lfo.start(t);
    osc.start(t);
    noise.start(t);
    noise.stop(t + duration + 0.01);
    osc.stop(t + duration + 0.01);
    lfo.stop(t + duration + 0.01);
  }

  // ---------------------------------------------------------------
  // 9. Ambience (looping wind / horror atmosphere)
  // ---------------------------------------------------------------

  ambience() {
    if (!this._ensure()) return;
    if (this._ambienceRunning) return; // only one instance
    this._ambienceRunning = true;

    // We use a long noise buffer looped, with a very low bandpass to create
    // a wind-like drone, plus periodic random tonal "creaks".

    const bufferDuration = 4; // seconds of noise, looped
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._noiseBuffer(bufferDuration);
    noise.loop = true;

    // very low bandpass — creates a rumbling wind
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 150;
    bp.Q.value = 0.8;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.09;

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    noise.start();

    // secondary higher wind layer
    const noise2 = this.ctx.createBufferSource();
    noise2.buffer = this._noiseBuffer(bufferDuration);
    noise2.loop = true;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 800;
    hp.Q.value = 0.5;

    const gain2 = this.ctx.createGain();
    gain2.gain.value = 0.02;

    noise2.connect(hp);
    hp.connect(gain2);
    gain2.connect(this.masterGain);
    noise2.start();

    // --- periodic random creepy tones ---
    const scheduleCreak = () => {
      if (!this._ambienceRunning) return;

      const t = this._now();
      const freq = this._rand(60, 250);
      const dur = this._rand(0.8, 2.5);

      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * this._rand(0.85, 1.15), t + dur);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(this._rand(0.02, 0.05), t + dur * 0.3);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);

      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 400;

      osc.connect(f);
      f.connect(g);
      g.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + dur + 0.01);

      // schedule next creak at a random interval
      const next = this._rand(3, 8) * 1000;
      this._ambienceTimer = setTimeout(scheduleCreak, next);
    };

    // kick off the first creak after a short delay
    this._ambienceTimer = setTimeout(scheduleCreak, 2000);

    // store references so we could stop later if needed
    this._ambienceNodes = [noise, noise2];
  }

  // ---------------------------------------------------------------
  // 10. Explosion (mine detonation)
  // ---------------------------------------------------------------

  explosion() {
    if (!this._ensure()) return;
    const t = this._now();

    // Heavy noise burst
    const noise = this._noiseSrc(0.3);
    const noiseFilt = this.ctx.createBiquadFilter();
    noiseFilt.type = 'lowpass';
    noiseFilt.frequency.setValueAtTime(5000, t);
    noiseFilt.frequency.exponentialRampToValueAtTime(100, t + 0.25);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(1.0, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

    noise.connect(noiseFilt);
    noiseFilt.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(t);
    noise.stop(t + 0.35);

    // Deep bass boom
    const bass = this.ctx.createOscillator();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(this._rand(40, 60), t);
    bass.frequency.exponentialRampToValueAtTime(15, t + 0.4);

    const bassGain = this.ctx.createGain();
    bassGain.gain.setValueAtTime(1.0, t);
    bassGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

    bass.connect(bassGain);
    bassGain.connect(this.masterGain);
    bass.start(t);
    bass.stop(t + 0.55);

    // Mid crackle
    const noise2 = this._noiseSrc(0.15);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2000;
    bp.Q.value = 0.5;

    const crackleGain = this.ctx.createGain();
    crackleGain.gain.setValueAtTime(0.5, t + 0.02);
    crackleGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

    noise2.connect(bp);
    bp.connect(crackleGain);
    crackleGain.connect(this.masterGain);
    noise2.start(t + 0.02);
    noise2.stop(t + 0.2);
  }

  // ---------------------------------------------------------------
  // 11. Thunder (low rumble with noise)
  // ---------------------------------------------------------------

  thunder() {
    if (!this._ensure()) return;
    const t = this._now();
    const duration = this._rand(1.5, 2.5);

    // Low rumble oscillator
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this._rand(35, 50), t);
    osc.frequency.exponentialRampToValueAtTime(20, t + duration);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.001, t);
    oscGain.gain.linearRampToValueAtTime(0.5, t + 0.05);
    oscGain.gain.setValueAtTime(0.5, t + 0.2);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + duration + 0.01);

    // Noise layer for the rumble texture
    const noise = this._noiseSrc(duration);
    const noiseFilt = this.ctx.createBiquadFilter();
    noiseFilt.type = 'lowpass';
    noiseFilt.frequency.setValueAtTime(200, t);
    noiseFilt.frequency.exponentialRampToValueAtTime(60, t + duration);
    noiseFilt.Q.value = 1;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, t);
    noiseGain.gain.linearRampToValueAtTime(0.3, t + 0.05);
    noiseGain.gain.setValueAtTime(0.3, t + 0.3);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    noise.connect(noiseFilt);
    noiseFilt.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(t);
    noise.stop(t + duration + 0.01);

    // Crackling mid layer
    const noise2 = this._noiseSrc(duration * 0.6);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 400;
    bp.Q.value = 0.8;

    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(0.001, t);
    crackGain.gain.linearRampToValueAtTime(0.15, t + 0.03);
    crackGain.gain.exponentialRampToValueAtTime(0.001, t + duration * 0.6);

    noise2.connect(bp);
    bp.connect(crackGain);
    crackGain.connect(this.masterGain);
    noise2.start(t);
    noise2.stop(t + duration * 0.6 + 0.01);
  }

  // ---------------------------------------------------------------
  // 12. Sniper Shot (heavy, echoing)
  // ---------------------------------------------------------------

  sniperShot() {
    if (!this._ensure()) return;
    const t = this._now();

    const noise = this._noiseSrc(0.1);
    const noiseFilt = this.ctx.createBiquadFilter();
    noiseFilt.type = 'lowpass';
    noiseFilt.frequency.setValueAtTime(5000, t);
    noiseFilt.frequency.exponentialRampToValueAtTime(200, t + 0.08);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(1.0, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

    noise.connect(noiseFilt);
    noiseFilt.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(t);
    noise.stop(t + 0.12);

    // Deep heavy bass
    const bass = this.ctx.createOscillator();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(this._rand(40, 55), t);
    bass.frequency.exponentialRampToValueAtTime(15, t + 0.3);
    const bassGain = this.ctx.createGain();
    bassGain.gain.setValueAtTime(0.9, t);
    bassGain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    bass.connect(bassGain);
    bassGain.connect(this.masterGain);
    bass.start(t);
    bass.stop(t + 0.45);

    // Echo tail
    const echo = this._noiseSrc(0.3);
    const echoFilt = this.ctx.createBiquadFilter();
    echoFilt.type = 'lowpass';
    echoFilt.frequency.value = 600;
    const echoGain = this.ctx.createGain();
    echoGain.gain.setValueAtTime(0.001, t + 0.15);
    echoGain.gain.linearRampToValueAtTime(0.15, t + 0.2);
    echoGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    echo.connect(echoFilt);
    echoFilt.connect(echoGain);
    echoGain.connect(this.masterGain);
    echo.start(t + 0.15);
    echo.stop(t + 0.55);
  }

  // ---------------------------------------------------------------
  // 13. Crossbow (quiet twang)
  // ---------------------------------------------------------------

  crossbowShot() {
    if (!this._ensure()) return;
    const t = this._now();

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(this._rand(400, 500), t);
    osc.frequency.exponentialRampToValueAtTime(100, t + 0.15);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.18);

    // String vibration
    const str = this.ctx.createOscillator();
    str.type = 'sine';
    str.frequency.setValueAtTime(this._rand(800, 1200), t);
    str.frequency.exponentialRampToValueAtTime(200, t + 0.2);
    const strGain = this.ctx.createGain();
    strGain.gain.setValueAtTime(0.08, t);
    strGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    str.connect(strGain);
    strGain.connect(this.masterGain);
    str.start(t);
    str.stop(t + 0.22);
  }

  // ---------------------------------------------------------------
  // 14. Chainsaw (continuous buzz)
  // ---------------------------------------------------------------

  chainsawHit() {
    if (!this._ensure()) return;
    const t = this._now();

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(this._rand(120, 150), t);
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = this._rand(20, 40);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 30;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 800;
    filt.Q.value = 2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.setValueAtTime(0.3, t + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.masterGain);
    lfo.start(t);
    osc.start(t);
    osc.stop(t + 0.22);
    lfo.stop(t + 0.22);
  }

  // ---------------------------------------------------------------
  // 15. Grenade bounce + explosion handled by explosion()
  // ---------------------------------------------------------------

  grenadeBounce() {
    if (!this._ensure()) return;
    const t = this._now();

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this._rand(300, 400), t);
    osc.frequency.exponentialRampToValueAtTime(100, t + 0.05);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  // ---------------------------------------------------------------
  // 16. Acid Spit
  // ---------------------------------------------------------------

  acidSpit() {
    if (!this._ensure()) return;
    const t = this._now();

    const noise = this._noiseSrc(0.2);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1500, t);
    bp.frequency.exponentialRampToValueAtTime(400, t + 0.2);
    bp.Q.value = 2;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    noise.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    noise.start(t);
    noise.stop(t + 0.22);

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this._rand(200, 300), t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.15);
    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.15, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  // ---------------------------------------------------------------
  // 17. Screamer howl
  // ---------------------------------------------------------------

  screamerHowl() {
    if (!this._ensure()) return;
    const t = this._now();
    const duration = 1.2;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(this._rand(400, 600), t);
    osc.frequency.linearRampToValueAtTime(this._rand(800, 1000), t + duration * 0.4);
    osc.frequency.linearRampToValueAtTime(this._rand(300, 400), t + duration);

    const vib = this.ctx.createOscillator();
    vib.type = 'sine';
    vib.frequency.value = this._rand(20, 35);
    const vibGain = this.ctx.createGain();
    vibGain.gain.value = 40;
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 600;
    bp.Q.value = 1.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.5, t + 0.05);
    gain.gain.setValueAtTime(0.5, t + duration * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    vib.start(t);
    osc.start(t);
    osc.stop(t + duration + 0.01);
    vib.stop(t + duration + 0.01);
  }

  // ---------------------------------------------------------------
  // 18. Dog bark/growl
  // ---------------------------------------------------------------

  dogBark() {
    if (!this._ensure()) return;
    const t = this._now();

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(this._rand(200, 280), t);
    osc.frequency.exponentialRampToValueAtTime(120, t + 0.12);

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 600;
    filt.Q.value = 2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.3, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.18);

    // Second bark
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(this._rand(220, 300), t + 0.15);
    osc2.frequency.exponentialRampToValueAtTime(130, t + 0.28);
    const gain2 = this.ctx.createGain();
    gain2.gain.setValueAtTime(0.001, t + 0.15);
    gain2.gain.linearRampToValueAtTime(0.25, t + 0.17);
    gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc2.connect(filt);
    filt.connect(gain2);
    gain2.connect(this.masterGain);
    osc2.start(t + 0.15);
    osc2.stop(t + 0.32);
  }

  // ---------------------------------------------------------------
  // 19. Eat/drink sound
  // ---------------------------------------------------------------

  eat() {
    if (!this._ensure()) return;
    const t = this._now();
    for (let i = 0; i < 3; i++) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(this._rand(300, 500), t + i * 0.1);
      osc.frequency.exponentialRampToValueAtTime(100, t + i * 0.1 + 0.08);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.1, t + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.08);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t + i * 0.1);
      osc.stop(t + i * 0.1 + 0.1);
    }
  }

  // ---------------------------------------------------------------
  // 20. Build / place barricade
  // ---------------------------------------------------------------

  build() {
    if (!this._ensure()) return;
    const t = this._now();

    const noise = this._noiseSrc(0.15);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 1500;
    filt.Q.value = 1;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    noise.connect(filt);
    filt.connect(gain);
    gain.connect(this.masterGain);
    noise.start(t);
    noise.stop(t + 0.18);

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this._rand(200, 300), t);
    osc.frequency.setValueAtTime(this._rand(400, 500), t + 0.1);
    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.15, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  /**
   * Stop the ambient loop if it is running.
   */
  stopAmbience() {
    if (!this._ambienceRunning) return;
    this._ambienceRunning = false;
    clearTimeout(this._ambienceTimer);
    if (this._ambienceNodes) {
      this._ambienceNodes.forEach((n) => {
        try { n.stop(); } catch (_) { /* already stopped */ }
      });
      this._ambienceNodes = null;
    }
  }
}
