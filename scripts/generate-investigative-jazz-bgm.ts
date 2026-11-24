import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const SAMPLE_RATE = 48000;
const DURATION_SEC = 60.0;
const TOTAL_SAMPLES = Math.floor(SAMPLE_RATE * DURATION_SEC);
const BPM = 76; // Smooth, relaxed investigative tempo
const BEAT_SEC = 60 / BPM;
const SAMPLES_PER_BEAT = Math.floor(SAMPLE_RATE * BEAT_SEC);

console.log(`🎷 Synthesizing Smooth Investigative Jazz BGM (${DURATION_SEC}s, 48kHz Stereo, ${BPM} BPM)...`);

const left = new Float32Array(TOTAL_SAMPLES);
const right = new Float32Array(TOTAL_SAMPLES);

// Note frequencies
const N: Record<string, number> = {
  D1: 36.71, E1: 41.20, F1: 43.65, G1: 49.00, A1: 55.00, Bb1: 58.27, C2: 65.41,
  D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.00, A2: 110.00, Bb2: 116.54, C3: 130.81,
  D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, Bb3: 233.08, C4: 261.63,
  D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, Bb4: 466.16, C5: 523.25,
  D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00,
};

// 1. Double Bass Pluck Synthesizer
function addBassNote(note: string, startSec: number, durSec: number, velocity: number = 0.7) {
  const freq = N[note] || 55.0;
  const startSample = Math.floor(startSec * SAMPLE_RATE);
  const endSample = Math.min(TOTAL_SAMPLES, startSample + Math.floor(durSec * SAMPLE_RATE));

  for (let s = startSample; s < endSample; s++) {
    const t = (s - startSample) / SAMPLE_RATE;
    // Envelope: quick attack 5ms, warm sustain, natural decay
    const env = Math.exp(-t * 2.8) * Math.sin(Math.min(1.0, t / 0.006) * Math.PI * 0.5);
    // Double bass timbre: fundamental sine + 2nd harmonic + subtle woody thump
    const fund = Math.sin(2 * Math.PI * freq * t);
    const harm2 = 0.45 * Math.sin(2 * Math.PI * freq * 2.0 * t);
    const harm3 = 0.18 * Math.sin(2 * Math.PI * freq * 3.0 * t);
    const body = 0.3 * Math.sin(2 * Math.PI * 85.0 * t) * Math.exp(-t * 12.0); // wood resonance

    const val = (fund + harm2 + harm3 + body) * env * velocity * 0.45;
    left[s] += val * 0.95;
    right[s] += val * 0.95;
  }
}

// 2. Rhodes Electric Piano Chord Synthesizer
function addRhodesNote(note: string, startSec: number, durSec: number, pan: number = 0.0, vel: number = 0.5) {
  const freq = N[note] || 220.0;
  const startSample = Math.floor(startSec * SAMPLE_RATE);
  const endSample = Math.min(TOTAL_SAMPLES, startSample + Math.floor(durSec * SAMPLE_RATE));

  for (let s = startSample; s < endSample; s++) {
    const t = (s - startSample) / SAMPLE_RATE;
    // Rhodes envelope: instant attack, pleasant ringing decay
    const env = Math.exp(-t * 1.5) * Math.sin(Math.min(1.0, t / 0.004) * Math.PI * 0.5);
    // FM Bell synthesis: carrier freq modulated by modulator
    const modFreq = freq * 1.0;
    const modIndex = 1.2 * Math.exp(-t * 3.5); // decay of metallic tine strike
    const mod = Math.sin(2 * Math.PI * modFreq * t) * modIndex;
    const carrier = Math.sin(2 * Math.PI * freq * t + mod);
    // Tremolo (vibrato amplitude modulation 4.5Hz)
    const trem = 1.0 + 0.18 * Math.sin(2 * Math.PI * 4.5 * t);

    const val = carrier * env * trem * vel * 0.18;
    const leftGain = Math.cos((pan + 1) * Math.PI * 0.25);
    const rightGain = Math.sin((pan + 1) * Math.PI * 0.25);

    left[s] += val * leftGain;
    right[s] += val * rightGain;
  }
}

// 3. Brushed Jazz Hi-Hat / Ride Cymbal
function addJazzRide(startSec: number, vel: number = 0.3) {
  const startSample = Math.floor(startSec * SAMPLE_RATE);
  const durSec = 0.35;
  const endSample = Math.min(TOTAL_SAMPLES, startSample + Math.floor(durSec * SAMPLE_RATE));

  let prevNoise = 0;
  for (let s = startSample; s < endSample; s++) {
    const t = (s - startSample) / SAMPLE_RATE;
    const env = Math.exp(-t * 9.0);
    // Filtered high-frequency noise
    const white = Math.random() * 2 - 1;
    // Simple highpass filter approximation
    const hp = white - prevNoise;
    prevNoise = white;
    // Metallic chime resonance at 7.5 kHz and 10.2 kHz
    const chime = 0.25 * Math.sin(2 * Math.PI * 7500 * t) + 0.15 * Math.sin(2 * Math.PI * 10200 * t);
    const val = (hp * 0.6 + chime * 0.4) * env * vel * 0.16;

    left[s] += val * 0.7; // slight left pan for ride
    right[s] += val * 0.4;
  }
}

// 4. Soft Jazz Bass Drum
function addSoftKick(startSec: number, vel: number = 0.4) {
  const startSample = Math.floor(startSec * SAMPLE_RATE);
  const durSec = 0.25;
  const endSample = Math.min(TOTAL_SAMPLES, startSample + Math.floor(durSec * SAMPLE_RATE));

  for (let s = startSample; s < endSample; s++) {
    const t = (s - startSample) / SAMPLE_RATE;
    const pitch = 85.0 * Math.exp(-t * 18.0) + 40.0;
    const env = Math.exp(-t * 12.0);
    const val = Math.sin(2 * Math.PI * pitch * t) * env * vel * 0.45;
    left[s] += val;
    right[s] += val;
  }
}

// Composition: 4-bar Jazz Loop (16 beats per progression cycle)
// Chords: Dm9 (4 beats) -> G13 (4 beats) -> Cmaj9 (4 beats) -> A7alt (4 beats)
// Cycle duration = 16 * BEAT_SEC = ~12.63 seconds. In 60 seconds, ~4.75 cycles.
const totalBars = Math.floor(DURATION_SEC / (4 * BEAT_SEC));

for (let bar = 0; bar < totalBars; bar++) {
  const barStart = bar * 4 * BEAT_SEC;

  // Determine current chord in 4-bar cycle
  const chordStep = bar % 4;
  let bassNotes: string[] = [];
  let rhodesNotes: string[] = [];

  if (chordStep === 0) {
    // Dm9
    bassNotes = ['D2', 'F2', 'A2', 'C3'];
    rhodesNotes = ['F3', 'A3', 'C4', 'E4'];
  } else if (chordStep === 1) {
    // G13
    bassNotes = ['G1', 'B1', 'D2', 'F2'];
    rhodesNotes = ['F3', 'B3', 'E4', 'A4'];
  } else if (chordStep === 2) {
    // Cmaj9
    bassNotes = ['C2', 'E2', 'G2', 'B2'];
    rhodesNotes = ['E3', 'G3', 'B3', 'D4'];
  } else {
    // A7alt
    bassNotes = ['A1', 'C#2', 'E2', 'G2'];
    rhodesNotes = ['G3', 'C4', 'Eb4', 'F4'];
  }

  // 1. Walking Bass on each beat
  for (let beat = 0; beat < 4; beat++) {
    const beatTime = barStart + beat * BEAT_SEC;
    const note = bassNotes[beat % bassNotes.length];
    addBassNote(note, beatTime, BEAT_SEC * 0.95, 0.75);
  }

  // 2. Rhodes Chords on beat 1 and syncopated beat 2.66 (swing)
  const chordTime1 = barStart + 0.05;
  const chordTime2 = barStart + BEAT_SEC * 2.35; // gentle jazz syncopation

  for (const n of rhodesNotes) {
    addRhodesNote(n, chordTime1, BEAT_SEC * 2.0, -0.2, 0.45);
    addRhodesNote(n, chordTime2, BEAT_SEC * 1.6, 0.2, 0.38);
  }

  // 3. Drums: Kick on beat 1 & 3; Ride cymbal on swing beats
  addSoftKick(barStart + 0.02, 0.35);
  addSoftKick(barStart + 2 * BEAT_SEC + 0.02, 0.25);

  for (let b = 0; b < 4; b++) {
    const bT = barStart + b * BEAT_SEC;
    addJazzRide(bT, 0.30); // straight beat
    addJazzRide(bT + BEAT_SEC * 0.62, 0.20); // swing skip beat
  }
}

// Export raw PCM & encode to MP3 via ffmpeg with gentle master compressor & warm room reverb
const rawPcmPath = path.join(process.cwd(), 'public', 'renders', 'arsitektur-psikologi-ritel-10min', 'audio', '.temp-jazz.pcm');
const outputMp3 = path.join(process.cwd(), 'public', 'renders', 'arsitektur-psikologi-ritel-10min', 'bgm-smooth-jazz.mp3');

// Interleave 16-bit stereo PCM
const int16Buffer = Buffer.alloc(TOTAL_SAMPLES * 4);
for (let i = 0; i < TOTAL_SAMPLES; i++) {
  // Master soft limiter / clamp
  const l = Math.max(-0.95, Math.min(0.95, left[i]));
  const r = Math.max(-0.95, Math.min(0.95, right[i]));
  int16Buffer.writeInt16LE(Math.floor(l * 32767), i * 4);
  int16Buffer.writeInt16LE(Math.floor(r * 32767), i * 4 + 2);
}
fs.writeFileSync(rawPcmPath, int16Buffer);

// Process via ffmpeg with warm plate reverb and subtle low-pass to achieve cozy jazz vibe
const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
const ffmpeg = fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';

execFileSync(ffmpeg, [
  '-y',
  '-f', 's16le',
  '-ar', `${SAMPLE_RATE}`,
  '-ac', '2',
  '-i', rawPcmPath,
  '-af', 'aecho=0.8:0.7:60|90:0.25|0.18,equalizer=f=80:width_type=o:width=1.5:g=2.5,lowpass=f=12000,volume=0.85',
  '-c:a', 'libmp3lame',
  '-b:a', '192k',
  outputMp3,
]);

fs.unlinkSync(rawPcmPath);
console.log(`✅ [BGM Synthesizer] Smooth Investigative Jazz BGM created: ${outputMp3}`);
