import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import dotenv from 'dotenv';
import dns from 'node:dns';

dns.setDefaultResultOrder('ipv4first');
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PROJECT_ID = 'juragan-gerobakan-viral';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');
const SFX_DIR = path.join(AUDIO_DIR, 'sfx');

fs.mkdirSync(AUDIO_DIR, { recursive: true });
fs.mkdirSync(SFX_DIR, { recursive: true });

function resolveFfmpegBin(): { ffmpeg: string; ffprobe: string } {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  return {
    ffmpeg: fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg',
    ffprobe: fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe',
  };
}

const { ffmpeg, ffprobe } = resolveFfmpegBin();

function ensureCleanSfxAssets() {
  const whooshPath = path.join(SFX_DIR, 'soft-whoosh.wav');
  const popPath = path.join(SFX_DIR, 'pop-chime.wav');
  const cashPath = path.join(SFX_DIR, 'cash-ping.wav');

  // 1. Clean Soft Whoosh (filtered pink noise sweep, 0.25s, zero digital click)
  if (!fs.existsSync(whooshPath)) {
    execFileSync(ffmpeg, [
      '-y',
      '-f', 'lavfi',
      '-i', 'anoisesrc=d=0.28:c=pink:r=48000:a=0.18',
      '-af', 'bandpass=f=700:w=500,afade=t=in:st=0:d=0.08,afade=t=out:st=0.12:d=0.16,volume=0.55',
      '-ar', '48000',
      '-ac', '2',
      whooshPath,
    ]);
  }

  // 2. Clean Pop Chime (gentle warm sine pop 0.14s)
  if (!fs.existsSync(popPath)) {
    execFileSync(ffmpeg, [
      '-y',
      '-f', 'lavfi',
      '-i', 'sine=frequency=520:duration=0.14:sample_rate=48000',
      '-af', 'afade=t=in:st=0:d=0.015,afade=t=out:st=0.04:d=0.10,volume=0.22',
      '-ar', '48000',
      '-ac', '2',
      popPath,
    ]);
  }

  // 3. Clean Cash Ping (bright dual-tone bell 0.22s for revenue numbers)
  if (!fs.existsSync(cashPath)) {
    execFileSync(ffmpeg, [
      '-y',
      '-f', 'lavfi',
      '-i', 'sine=frequency=1046:duration=0.22:sample_rate=48000',
      '-af', 'afade=t=in:st=0:d=0.01,afade=t=out:st=0.06:d=0.16,volume=0.18',
      '-ar', '48000',
      '-ac', '2',
      cashPath,
    ]);
  }

  return { whooshPath, popPath, cashPath };
}

async function synthesizeSceneVo(sceneIdx: number, text: string): Promise<{ wavPath: string; durationSec: number }> {
  const wavPath = path.join(AUDIO_DIR, `puck-scene-${sceneIdx}.wav`);
  if (fs.existsSync(wavPath) && fs.statSync(wavPath).size > 8000) {
    const dur = execFileSync(ffprobe, [
      '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', wavPath,
    ]).toString().trim();
    console.log(`   [Puck VO ${sceneIdx}/30] ✅ Cache (${dur}s)`);
    return { wavPath, durationSec: parseFloat(dur) || 5.0 };
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY belum diset di .env.local');

  console.log(`   [Puck VO ${sceneIdx}/30] 🎙️ "${text.slice(0, 48)}..."`);
  const models = [
    'gemini-2.5-flash-preview-tts',
    'gemini-3.1-flash-tts-preview',
  ];

  let rawPcm: Buffer | undefined;
  for (let attempt = 0; attempt < 5; attempt++) {
    for (const model of models) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text }] }],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } },
              },
            }),
          }
        );
        if (!res.ok) {
          if (res.status === 429) {
            console.log(`   ⏳ Rate limit ${model}, tunggu 15s...`);
            await new Promise((r) => setTimeout(r, 15000));
          }
          continue;
        }
        const data = await res.json();
        const part = data.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData?.mimeType?.includes('audio'));
        if (part) {
          rawPcm = Buffer.from(part.inlineData.data, 'base64');
          break;
        }
      } catch {}
    }
    if (rawPcm) break;
    await new Promise((r) => setTimeout(r, 1500));
  }
  if (!rawPcm) throw new Error(`Gagal sintesis VO scene ${sceneIdx}`);

  const rawPcmPath = path.join(AUDIO_DIR, `raw-${sceneIdx}.pcm`);
  fs.writeFileSync(rawPcmPath, rawPcm);
  execFileSync(ffmpeg, [
    '-y', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', rawPcmPath,
    '-af', 'equalizer=f=110:t=q:w=1.2:g=3.5,equalizer=f=3200:t=q:w=1.5:g=1.8,lowpass=f=7500,loudnorm=I=-16:TP=-1.0:LRA=10',
    '-ar', '48000', '-ac', '2', wavPath,
  ]);
  fs.unlinkSync(rawPcmPath);

  const dur = execFileSync(ffprobe, [
    '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', wavPath,
  ]).toString().trim();
  return { wavPath, durationSec: parseFloat(dur) || 5.0 };
}

function formatAssTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec % 1) * 100);
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export async function generateViralAudioAndSfx() {
  console.log('========================================================================');
  console.log('🎙️ [AUDIO + CLEAN SFX] Sintesis 30 Scene Puck 1.0x + Whoosh/Pop + .ASS');
  console.log('========================================================================\n');

  const storyboardPath = path.join(PUBLIC_DIR, 'storyboard.json');
  const storyboard = JSON.parse(fs.readFileSync(storyboardPath, 'utf-8'));
  const scenes = storyboard.scenes;

  const { whooshPath, popPath, cashPath } = ensureCleanSfxAssets();
  const sfxMap: Record<string, string> = { whoosh: whooshPath, pop: popPath, cash: cashPath };

  const results: Array<{ wavPath: string; durationSec: number }> = [];
  for (const sc of scenes) {
    results.push(await synthesizeSceneVo(sc.scene, sc.voText));
    await new Promise((r) => setTimeout(r, 2500));
  }

  // Build tight 180ms gap timeline for snappy SarjanaFinansial pacing
  const sceneTimings: any[] = [];
  let cursor = 0.15;
  results.forEach((r, idx) => {
    const sc = scenes[idx];
    const startSec = Number(cursor.toFixed(2));
    const endSec = Number((cursor + r.durationSec).toFixed(2));
    sceneTimings.push({
      ...sc,
      startSec,
      endSec,
      durationSec: r.durationSec,
      wavPath: r.wavPath,
      imageFile: `scene-${String(sc.scene).padStart(2, '0')}.jpg`,
    });
    cursor = endSec + 0.18;
  });
  const totalDuration = Number(cursor.toFixed(2));

  // Concat VO
  const introWav = path.join(AUDIO_DIR, 'intro-150.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.15', introWav]);
  const gapWav = path.join(AUDIO_DIR, 'gap-180.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.18', gapWav]);

  const concatList: string[] = [`file '${introWav}'`];
  sceneTimings.forEach((st, idx) => {
    concatList.push(`file '${st.wavPath}'`);
    if (idx < sceneTimings.length - 1) concatList.push(`file '${gapWav}'`);
  });
  const concatTxt = path.join(AUDIO_DIR, 'concat.txt');
  fs.writeFileSync(concatTxt, concatList.join('\n'));

  const cleanVo = path.join(AUDIO_DIR, 'clean-vo.mp3');
  execFileSync(ffmpeg, ['-y', '-f', 'concat', '-safe', '0', '-i', concatTxt, '-c:a', 'libmp3lame', '-q:a', '2', cleanVo]);

  // Mix VO + Clean SFX hits + Lo-Fi BGM (-22 dB)
  const bgmSource = path.join(ROOT_DIR, 'public', 'renders', 'minimarket-vs-warung-kelontong', 'audio-14shots', 'bgm-chillhop-lofi.mp3');
  const masterAudio = path.join(PUBLIC_DIR, 'master-audio.mp3');

  const sfxEvents = sceneTimings.filter((st) => st.sfx && st.sfx !== 'none' && sfxMap[st.sfx]);
  const inputs: string[] = ['-i', cleanVo];
  let filterComplex = `[0:a]volume=1.0[vo];`;
  let mixStreams = '[vo]';
  let inputIdx = 1;

  if (fs.existsSync(bgmSource)) {
    inputs.push('-stream_loop', '-1', '-i', bgmSource);
    filterComplex += `[${inputIdx}:a]volume=0.08,atrim=0:${totalDuration}[bgm];`;
    mixStreams += '[bgm]';
    inputIdx++;
  }

  sfxEvents.forEach((ev, i) => {
    inputs.push('-i', sfxMap[ev.sfx]);
    const delayMs = Math.max(0, Math.round(ev.startSec * 1000));
    filterComplex += `[${inputIdx}:a]adelay=${delayMs}|${delayMs},volume=0.28[sfx${i}];`;
    mixStreams += `[sfx${i}]`;
    inputIdx++;
  });

  const totalInputs = 1 + (fs.existsSync(bgmSource) ? 1 : 0) + sfxEvents.length;
  filterComplex += `${mixStreams}amix=inputs=${totalInputs}:duration=first:dropout_transition=0,volume=${totalInputs * 0.45},loudnorm=I=-14:TP=-1.0[out]`;

  console.log(`🎵 Mixing VO + Lo-Fi BGM (-22 dB) + ${sfxEvents.length} Clean SFX hits...`);
  execFileSync(ffmpeg, ['-y', ...inputs, '-filter_complex', filterComplex, '-map', '[out]', '-c:a', 'libmp3lame', '-b:a', '192k', masterAudio]);

  // Generate 3-word phrases + .ASS Karaoke Subtitle (Opaque Dark Pill Box + #FFB800 Active Gold)
  const allWords: any[] = [];
  sceneTimings.forEach((st) => {
    const words = st.voText.trim().split(/\s+/);
    const weights = words.map((w: string) => Math.max(2, w.length) + (/[.,;!?]/.test(w) ? 3 : 0));
    const totalW = weights.reduce((a: number, b: number) => a + b, 0);
    let wCursor = st.startSec;
    words.forEach((w: string, i: number) => {
      const wDur = (weights[i] / totalW) * st.durationSec;
      allWords.push({ word: w, start: wCursor, end: wCursor + wDur });
      wCursor += wDur;
    });
  });

  const phrases: any[] = [];
  for (let i = 0; i < allWords.length; i += 3) {
    const chunk = allWords.slice(i, i + 3);
    phrases.push({
      id: Math.floor(i / 3),
      start: chunk[0].start,
      end: chunk[chunk.length - 1].end,
      words: chunk,
    });
  }

  // Build ASS file with clean rounded dark box & gold karaoke highlight
  const assHeader = `[Script Info]
Title: Juragan POV Viral Rapid
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Plus Jakarta Sans,46,&H0000B8FF,&H00FCFAF8,&H8014120E,&HC014120E,-1,0,0,0,100,100,0,0,3,14,0,2,40,40,48,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const assLines = phrases.map((p) => {
    const kText = p.words
      .map((w: any) => {
        const cs = Math.max(5, Math.round((w.end - w.start) * 100));
        return `{\\kf${cs}}${w.word}`;
      })
      .join(' ');
    return `Dialogue: 0,${formatAssTime(p.start)},${formatAssTime(p.end)},Default,,0,0,0,,${kText}`;
  });

  const assPath = path.join(AUDIO_DIR, 'captions.ass');
  fs.writeFileSync(assPath, assHeader + assLines.join('\n') + '\n');

  const timingsPath = path.join(AUDIO_DIR, 'timings.json');
  fs.writeFileSync(timingsPath, JSON.stringify({ projectId: PROJECT_ID, totalDuration, sceneTimings, phrases }, null, 2));

  console.log(`\n✅ Audio + SFX + .ASS Karaoke siap! Durasi: ${totalDuration}s (~${(totalDuration / 60).toFixed(1)} menit)`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateViralAudioAndSfx().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
