import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import dotenv from 'dotenv';
import dns from 'node:dns';
import { groupWordsIntoPhrases, CaptionWord } from '../lib/templates/juraganPovConfig';

dns.setDefaultResultOrder('ipv4first');
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PROJECT_ID = 'reels-gerobakan-viral';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');
const SFX_DIR = path.join(ROOT_DIR, 'public', 'renders', 'juragan-gerobakan-viral', 'audio', 'sfx');

fs.mkdirSync(AUDIO_DIR, { recursive: true });

function resolveFfmpegBin() {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  return {
    ffmpeg: fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg',
    ffprobe: fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe',
  };
}
const { ffmpeg, ffprobe } = resolveFfmpegBin();

async function synthPuck(shot: number, text: string): Promise<{ wavPath: string; durationSec: number }> {
  const wavPath = path.join(AUDIO_DIR, `puck-shot-${shot}.wav`);
  if (fs.existsSync(wavPath) && fs.statSync(wavPath).size > 8000) {
    const dur = execFileSync(ffprobe, [
      '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', wavPath,
    ]).toString().trim();
    return { wavPath, durationSec: parseFloat(dur) || 3.5 };
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY belum diset di .env.local');

  console.log(`   [Puck ${shot}/14] 🎙️ "${text}"`);
  let rawPcm: Buffer | undefined;
  const models = ['gemini-2.5-flash-preview-tts', 'gemini-3.1-flash-tts-preview'];
  for (let attempt = 0; attempt < 6; attempt++) {
    const model = models[attempt % models.length];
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
      if (res.status === 429) {
        console.log(`   ⏳ Rate limit (${model}), tunggu 15s...`);
        await new Promise((r) => setTimeout(r, 15000));
        continue;
      }
      if (res.ok) {
        const data = await res.json();
        const part = data.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData?.mimeType?.includes('audio'));
        if (part) {
          rawPcm = Buffer.from(part.inlineData.data, 'base64');
          break;
        }
      } else {
        const errText = await res.text().catch(() => '');
        console.log(`   ⚠️ ${model} HTTP ${res.status}: ${errText.slice(0, 120)}`);
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 1500));
  }

  if (!rawPcm) throw new Error(`Gagal sintesis Puck shot ${shot}`);

  const pcm = path.join(AUDIO_DIR, `raw-${shot}.pcm`);
  fs.writeFileSync(pcm, rawPcm);
  execFileSync(ffmpeg, [
    '-y', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', pcm,
    '-af', 'equalizer=f=110:t=q:w=1.2:g=3.5,equalizer=f=3200:t=q:w=1.5:g=1.8,lowpass=f=7500,loudnorm=I=-16:TP=-1.0:LRA=10',
    '-ar', '48000', '-ac', '2', wavPath,
  ]);
  fs.unlinkSync(pcm);

  const dur = execFileSync(ffprobe, [
    '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', wavPath,
  ]).toString().trim();
  return { wavPath, durationSec: parseFloat(dur) || 3.5 };
}

export async function generateReelsAudio() {
  console.log('========================================================================');
  console.log('🎙️ [REELS AUDIO] 14 Shots Puck 1.0x + Clean SFX (-18 dB) + 2-Word Pills');
  console.log('========================================================================\n');

  const storyboard = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'storyboard.json'), 'utf-8'));
  const scenes = storyboard.scenes;

  const shotTimings: any[] = [];
  let cursor = 0.12;

  for (const sc of scenes) {
    const { wavPath, durationSec } = await synthPuck(sc.shot, sc.voText);
    const start = Number(cursor.toFixed(2));
    const end = Number((cursor + durationSec).toFixed(2));
    shotTimings.push({
      shot: sc.shot,
      segment: sc.segment,
      text: sc.voText,
      sfx: sc.sfx,
      imageFile: `shot-${String(sc.shot).padStart(2, '0')}.jpg`,
      start,
      end,
      duration: durationSec,
      wavPath,
    });
    cursor = end + 0.14;
    await new Promise((r) => setTimeout(r, 600));
  }

  const totalDuration = Number(cursor.toFixed(2));

  const introWav = path.join(AUDIO_DIR, 'intro-120.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.12', introWav]);
  const gapWav = path.join(AUDIO_DIR, 'gap-140.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.14', gapWav]);

  const concatList = [`file '${introWav}'`];
  shotTimings.forEach((st, idx) => {
    concatList.push(`file '${st.wavPath}'`);
    if (idx < shotTimings.length - 1) concatList.push(`file '${gapWav}'`);
  });
  const concatTxt = path.join(AUDIO_DIR, 'concat.txt');
  fs.writeFileSync(concatTxt, concatList.join('\n'));

  const cleanVo = path.join(AUDIO_DIR, 'clean-vo.mp3');
  execFileSync(ffmpeg, ['-y', '-f', 'concat', '-safe', '0', '-i', concatTxt, '-c:a', 'libmp3lame', '-q:a', '2', cleanVo]);

  const sfxMap: Record<string, string> = {
    whoosh: path.join(SFX_DIR, 'soft-whoosh.wav'),
    pop: path.join(SFX_DIR, 'pop-chime.wav'),
    cash: path.join(SFX_DIR, 'cash-ping.wav'),
  };
  const bgmSource = path.join(ROOT_DIR, 'public', 'renders', 'minimarket-vs-warung-kelontong', 'audio-14shots', 'bgm-chillhop-lofi.mp3');
  const masterAudio = path.join(PUBLIC_DIR, 'master-audio.mp3');

  const sfxEvents = shotTimings.filter((st) => st.sfx && st.sfx !== 'none' && fs.existsSync(sfxMap[st.sfx]));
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
  sfxEvents.forEach((ev, idx) => {
    inputs.push('-i', sfxMap[ev.sfx]);
    const delayMs = Math.max(0, Math.round(ev.start * 1000));
    filterComplex += `[${inputIdx}:a]adelay=${delayMs}|${delayMs},volume=0.28[sfx${idx}];`;
    mixStreams += `[sfx${idx}]`;
    inputIdx++;
  });
  const totalInputs = 1 + (fs.existsSync(bgmSource) ? 1 : 0) + sfxEvents.length;
  filterComplex += `${mixStreams}amix=inputs=${totalInputs}:duration=first:dropout_transition=0,volume=${totalInputs * 0.45},loudnorm=I=-14:TP=-1.0[out]`;

  execFileSync(ffmpeg, ['-y', ...inputs, '-filter_complex', filterComplex, '-map', '[out]', '-c:a', 'libmp3lame', '-b:a', '192k', masterAudio]);

  // Global 2-word phrases using juraganPovConfig helper
  const allWords: CaptionWord[] = [];
  shotTimings.forEach((st) => {
    const rawWords = st.text.trim().split(/\s+/);
    const weights = rawWords.map((w: string) => Math.max(2, w.length) + (/[.,;!?]/.test(w) ? 3 : 0));
    const totalW = weights.reduce((a: number, b: number) => a + b, 0);
    let wCursor = st.start;
    rawWords.forEach((w: string, i: number) => {
      const wDur = (weights[i] / totalW) * st.duration;
      allWords.push({
        word: w,
        start: parseFloat(wCursor.toFixed(3)),
        end: parseFloat((wCursor + wDur).toFixed(3)),
      });
      wCursor += wDur;
    });
  });

  const phrases = groupWordsIntoPhrases(allWords, 2);
  fs.writeFileSync(path.join(AUDIO_DIR, 'timings.json'), JSON.stringify({ projectId: PROJECT_ID, totalDuration, shotTimings, phrases }, null, 2));

  console.log(`\n✅ Audio Reels siap! Durasi: ${totalDuration}s | 2-Word Pills: ${phrases.length}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateReelsAudio().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
