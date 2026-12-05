import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import dotenv from 'dotenv';
import { flowClient } from '../lib/flowMcp/client';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PROJECT_ID = 'juragan-gerobakan-viral';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes');
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');
const SFX_DIR = path.join(AUDIO_DIR, 'sfx');

function resolveFfmpegBin() {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  return {
    ffmpeg: fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg',
    ffprobe: fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe',
  };
}
const { ffmpeg, ffprobe } = resolveFfmpegBin();

const CHAR = 'Raka, a relatable 28-year-old Indonesian man with messy black hair, round glasses, wearing a dark casual t-shirt and unbuttoned flannel overshirt';
const STYLE = 'Vibrant 16:9 widescreen illustrated editorial slice-of-life, graphic novel urban realism, warm amber and charcoal lighting';

interface SplitDef {
  voA: string;
  voB: string;
  imageB: string;
  promptB: string;
  sfxB: 'whoosh' | 'pop' | 'cash';
  motionB: 'zoom_in' | 'zoom_out' | 'pan_left' | 'pan_right';
}

const SPLITS: Record<number, SplitDef> = {
  1: {
    voA: 'Dulu gue gengsi. Lo pasti juga. Lihat tukang nasi goreng.',
    voB: 'Tapi dia bisa beli mobil. Lo? Masih cicil motor. Ini bukan mitos. Ini nyata.',
    imageB: 'scene-01b.jpg',
    promptB: `${STYLE}. ${CHAR} standing in shock beside his old commuter scooter on an Indonesian street at dusk, watching a smiling street food vendor holding modern car keys next to a shiny family car.`,
    sfxB: 'pop',
    motionB: 'zoom_in',
  },
  2: {
    voA: 'Lo pulang kerja, badan lelah, dompet tipis.',
    voB: 'Tapi lihat gerobak martabak itu. Antriannya panjang. Sampai jam 9 malam.',
    imageB: 'scene-02b.jpg',
    promptB: `${STYLE}. ${CHAR} looking amazed at a brightly lit Indonesian street martabak cart at 9 PM surrounded by a dense queue of hungry customers waiting under warm hanging bulbs.`,
    sfxB: 'whoosh',
    motionB: 'pan_left',
  },
  3: {
    voA: 'Gue pernah mikir, ah paling untungnya receh.',
    voB: 'Ternyata gue salah besar. Angkanya bikin mata lo melek.',
    imageB: 'scene-03b.jpg',
    promptB: `${STYLE}. Close-up of ${CHAR} with wide eyes and raised eyebrows illuminated by glowing golden profit numbers floating above his notebook in a cozy room.`,
    sfxB: 'pop',
    motionB: 'zoom_in',
  },
  4: {
    voA: 'Ini bukan cerita bohong. Ini fakta di lapangan.',
    voB: 'Tukang kaki lima bisa lebih kaya dari lo yang kerja kantoran.',
    imageB: 'scene-04b.jpg',
    promptB: `${STYLE}. Split comparison illustration: on the left ${CHAR} looking exhausted in a fluorescent office cubicle, on the right a thriving Indonesian street cart vendor counting crisp banknotes happily.`,
    sfxB: 'whoosh',
    motionB: 'zoom_out',
  },
  6: {
    voA: 'Tapi coba hitung. Satu gerobak nasi goreng bisa jual 50 porsi per malam.',
    voB: 'Harga Rp 15.000. Itu Rp 750.000 per hari.',
    imageB: 'scene-06b.jpg',
    promptB: `${STYLE}. Over-the-shoulder shot of ${CHAR} writing bold numbers "50 x Rp 15.000 = Rp 750.000/hari" in a notebook next to a hot steaming nasi goreng cart.`,
    sfxB: 'cash',
    motionB: 'zoom_in',
  },
  7: {
    voA: 'Dalam sebulan, 25 hari kerja, omzetnya bisa Rp 18.750.000.',
    voB: 'Itu belum dipotong modal. Masih kaget?',
    imageB: 'scene-07b.jpg',
    promptB: `${STYLE}. ${CHAR} pointing at a wall calendar circled 25 days and a stack of Indonesian Rupiah cash on a wooden table, looking directly toward the camera with a sharp expression.`,
    sfxB: 'pop',
    motionB: 'pan_right',
  },
  9: {
    voA: 'Sekarang kita bedah. Modal awal gerobak nasi goreng? Sekitar Rp 8 juta.',
    voB: 'Itu sudah termasuk gerobak, peralatan masak, dan stok awal.',
    imageB: 'scene-09b.jpg',
    promptB: `${STYLE}. ${CHAR} inspecting a clean wooden Indonesian street food cart equipped with a wok, high-pressure gas stove, 3kg green LPG cylinder, and fresh rice sacks.`,
    sfxB: 'whoosh',
    motionB: 'zoom_out',
  },
  10: {
    voA: 'HPP per porsi? Nasi, telur, bumbu, minyak, gas. Total sekitar Rp 7.000.',
    voB: 'Jual Rp 15.000. Margin Rp 8.000 per porsi.',
    imageB: 'scene-10b.jpg',
    promptB: `${STYLE}. Macro food close-up of a steaming hot plate of Indonesian nasi goreng with fried egg held by ${CHAR}, with glowing golden tag "MARGIN Rp 8.000/PORSI".`,
    sfxB: 'cash',
    motionB: 'zoom_in',
  },
  11: {
    voA: '50 porsi per hari, margin Rp 8.000. Profit kotor Rp 400.000 per hari.',
    voB: 'Sebulan 25 hari, Rp 10 juta.',
    imageB: 'scene-11b.jpg',
    promptB: `${STYLE}. ${CHAR} sitting at a wooden desk counting neat bundles of red Rp 100.000 Indonesian banknotes totaling Rp 10 million under a warm amber lamp.`,
    sfxB: 'cash',
    motionB: 'zoom_in',
  },
  12: {
    voA: 'Itu profit kotor. Kurangi sewa tempat jika ada, listrik, dan lain-lain.',
    voB: 'Anggap saja Rp 2 juta per bulan. Masih Rp 8 juta bersih.',
    imageB: 'scene-12b.jpg',
    promptB: `${STYLE}. ${CHAR} smiling confidently while holding a clean calculator displaying "Rp 8.000.000" net monthly profit on an evening Indonesian street.`,
    sfxB: 'pop',
    motionB: 'zoom_out',
  },
  14: {
    voA: 'Belum lagi kalau jualan di lokasi strategis. Bisa lebih dari 50 porsi.',
    voB: 'Atau buka cabang. Itu namanya scale up.',
    imageB: 'scene-14b.jpg',
    promptB: `${STYLE}. ${CHAR} standing proudly overlooking three bustling nasi goreng carts operating simultaneously at busy Indonesian street corners at night.`,
    sfxB: 'whoosh',
    motionB: 'pan_left',
  },
  15: {
    voA: 'Jadi, masih gengsi lihat tukang nasi goreng?',
    voB: 'Atau lo mau mulai hitung ulang masa depan lo?',
    imageB: 'scene-15b.jpg',
    promptB: `${STYLE}. Dramatic twilight portrait of ${CHAR} standing at an urban crossroads looking thoughtfully at the viewer, warm amber streetlamp glow behind him.`,
    sfxB: 'pop',
    motionB: 'zoom_in',
  },
};

function splitExistingPuckPair(origSceneNum: number, voA: string, voB: string): {
  wavA: string; durA: number;
  wavB: string; durB: number;
} {
  const origWav = path.join(AUDIO_DIR, `puck-scene-${origSceneNum}.wav`);
  const wavA = path.join(AUDIO_DIR, `puck-42-${origSceneNum}a.wav`);
  const wavB = path.join(AUDIO_DIR, `puck-42-${origSceneNum}b.wav`);

  const totalDur = parseFloat(
    execFileSync(ffprobe, [
      '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', origWav,
    ]).toString().trim()
  );

  // Target split ratio by character weight of voA vs voB
  const ratio = voA.length / (voA.length + voB.length);
  const targetTime = totalDur * ratio;

  // Find natural silence pause closest to targetTime
  const silOut = execFileSync(ffmpeg, [
    '-i', origWav, '-af', 'silencedetect=noise=-35dB:d=0.12', '-f', 'null', '-',
  ], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();

  // ffmpeg writes silencedetect to stderr; capture via combined check
  let splitTime = targetTime;
  try {
    const { spawnSync } = require('node:child_process');
    const sp = spawnSync(ffmpeg, ['-i', origWav, '-af', 'silencedetect=noise=-32dB:d=0.10', '-f', 'null', '-'], { encoding: 'utf8' });
    const matches = [...(sp.stderr || '').matchAll(/silence_end:\s*([0-9.]+)\s*\|\s*silence_duration:\s*([0-9.]+)/g)];
    if (matches.length > 0) {
      let bestDist = Infinity;
      for (const m of matches) {
        const endT = parseFloat(m[1]);
        const durT = parseFloat(m[2]);
        const midSil = endT - durT / 2;
        if (midSil > 1.2 && midSil < totalDur - 1.2) {
          const dist = Math.abs(midSil - targetTime);
          if (dist < bestDist) {
            bestDist = dist;
            splitTime = midSil;
          }
        }
      }
    }
  } catch {}

  execFileSync(ffmpeg, ['-y', '-i', origWav, '-t', splitTime.toFixed(3), '-c', 'copy', wavA]);
  execFileSync(ffmpeg, ['-y', '-i', origWav, '-ss', splitTime.toFixed(3), '-c', 'copy', wavB]);

  const durA = parseFloat(execFileSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', wavA]).toString().trim());
  const durB = parseFloat(execFileSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', wavB]).toString().trim());
  console.log(`   [Split Puck ${origSceneNum}] ✂️ ${totalDur.toFixed(2)}s -> ${durA.toFixed(2)}s (${origSceneNum}a) + ${durB.toFixed(2)}s (${origSceneNum}b)`);
  return { wavA, durA, wavB, durB };
}

function formatAssTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec % 1) * 100);
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export async function runUpgrade42Rigid() {
  console.log('========================================================================');
  console.log('🚀 [UPGRADE 42 RIGID KEYFRAMES] +12 Targeted Shots • Silky Smooth Prep');
  console.log('========================================================================\n');

  const orig = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'storyboard.json'), 'utf-8'));
  const expanded: any[] = [];

  for (const sc of orig.scenes) {
    const sp = SPLITS[sc.scene];
    if (sp) {
      expanded.push({
        id: `${sc.scene}a`,
        act: sc.act,
        voText: sp.voA,
        imageFile: `scene-${String(sc.scene).padStart(2, '0')}.jpg`,
        sfx: sc.sfx,
        motion: sc.motion,
        existingWav: path.join(AUDIO_DIR, `puck-42-${sc.scene}a.wav`),
        isNewImage: false,
      });
      expanded.push({
        id: `${sc.scene}b`,
        act: sc.act,
        voText: sp.voB,
        imageFile: sp.imageB,
        visualPrompt: sp.promptB,
        sfx: sp.sfxB,
        motion: sp.motionB,
        existingWav: path.join(AUDIO_DIR, `puck-42-${sc.scene}b.wav`),
        isNewImage: true,
      });
    } else {
      expanded.push({
        id: `${sc.scene}`,
        act: sc.act,
        voText: sc.voText,
        imageFile: `scene-${String(sc.scene).padStart(2, '0')}.jpg`,
        sfx: sc.sfx,
        motion: sc.motion,
        reuseOrigWav: path.join(AUDIO_DIR, `puck-scene-${sc.scene}.wav`),
        isNewImage: false,
      });
    }
  }

  console.log(`1. Total Rigid Scenes: ${expanded.length} (dari 30 -> ${expanded.length} keyframes)`);

  // Generate 12 new Flow 16:9 images
  const newImgScenes = expanded.filter((e) => e.isNewImage);
  console.log(`\n2. Generating ${newImgScenes.length} new Flow 16:9 keyframes...`);
  for (let i = 0; i < newImgScenes.length; i++) {
    const item = newImgScenes[i];
    const outPath = path.join(KEYFRAMES_DIR, item.imageFile);
    if (fs.existsSync(outPath) && fs.statSync(outPath).size > 20000) {
      console.log(`   [${i + 1}/${newImgScenes.length}] ✅ Cache: ${item.imageFile}`);
      continue;
    }
    console.log(`   [${i + 1}/${newImgScenes.length}] 🎨 Submitting: ${item.imageFile}...`);
    const res = await flowClient.generate({
      project: PROJECT_ID,
      prompt: item.visualPrompt,
      type: 'image',
      aspect: '16:9',
    });
    const done = await flowClient.waitForJob(res.task_id!, 180);
    if (done.finished && done.files?.[0] && fs.existsSync(done.files[0])) {
      fs.copyFileSync(done.files[0], outPath);
      console.log(`      ✅ Saved: ${item.imageFile}`);
    } else {
      throw new Error(`Failed Flow job for ${item.imageFile}`);
    }
  }

  // Split 12 existing Puck WAVs at natural silence pauses, reuse 18 unchanged WAVs
  console.log('\n3. Preparing 42 Audio Segments (100% Existing Puck 1.0x)...');
  const splitCache: Record<number, { wavA: string; durA: number; wavB: string; durB: number }> = {};
  for (const k of Object.keys(SPLITS)) {
    const num = Number(k);
    splitCache[num] = splitExistingPuckPair(num, SPLITS[num].voA, SPLITS[num].voB);
  }

  const sceneTimings: any[] = [];
  let cursor = 0.15;

  for (let i = 0; i < expanded.length; i++) {
    const item = expanded[i];
    let wavPath: string;
    let durationSec: number;

    if (item.reuseOrigWav && fs.existsSync(item.reuseOrigWav)) {
      wavPath = item.reuseOrigWav;
      const dur = execFileSync(ffprobe, [
        '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', wavPath,
      ]).toString().trim();
      durationSec = parseFloat(dur) || 5.0;
    } else if (item.id.endsWith('a')) {
      const num = parseInt(item.id, 10);
      wavPath = splitCache[num].wavA;
      durationSec = splitCache[num].durA;
    } else {
      const num = parseInt(item.id, 10);
      wavPath = splitCache[num].wavB;
      durationSec = splitCache[num].durB;
    }

    const startSec = Number(cursor.toFixed(2));
    const endSec = Number((cursor + durationSec).toFixed(2));
    sceneTimings.push({
      scene: i + 1,
      id: item.id,
      act: item.act,
      voText: item.voText,
      imageFile: item.imageFile,
      sfx: item.sfx,
      motion: item.motion,
      startSec,
      endSec,
      durationSec,
      wavPath,
    });
    cursor = endSec + (item.id.endsWith('a') ? 0.04 : 0.16);
  }
  const totalDuration = Number(cursor.toFixed(2));

  // Concat & Mix with SFX + BGM
  const introWav = path.join(AUDIO_DIR, 'intro-150.wav');
  const gapWav = path.join(AUDIO_DIR, 'gap-160.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.16', gapWav]);

  const concatList = [`file '${introWav}'`];
  sceneTimings.forEach((st, idx) => {
    concatList.push(`file '${st.wavPath}'`);
    if (idx < sceneTimings.length - 1) concatList.push(`file '${gapWav}'`);
  });
  const concatTxt = path.join(AUDIO_DIR, 'concat-42.txt');
  fs.writeFileSync(concatTxt, concatList.join('\n'));

  const cleanVo = path.join(AUDIO_DIR, 'clean-vo-42.mp3');
  execFileSync(ffmpeg, ['-y', '-f', 'concat', '-safe', '0', '-i', concatTxt, '-c:a', 'libmp3lame', '-q:a', '2', cleanVo]);

  const sfxMap: Record<string, string> = {
    whoosh: path.join(SFX_DIR, 'soft-whoosh.wav'),
    pop: path.join(SFX_DIR, 'pop-chime.wav'),
    cash: path.join(SFX_DIR, 'cash-ping.wav'),
  };
  const bgmSource = path.join(ROOT_DIR, 'public', 'renders', 'minimarket-vs-warung-kelontong', 'audio-14shots', 'bgm-chillhop-lofi.mp3');
  const masterAudio = path.join(PUBLIC_DIR, 'master-audio-42.mp3');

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
  sfxEvents.forEach((ev, idx) => {
    inputs.push('-i', sfxMap[ev.sfx]);
    const delayMs = Math.max(0, Math.round(ev.startSec * 1000));
    filterComplex += `[${inputIdx}:a]adelay=${delayMs}|${delayMs},volume=0.28[sfx${idx}];`;
    mixStreams += `[sfx${idx}]`;
    inputIdx++;
  });
  const totalInputs = 1 + (fs.existsSync(bgmSource) ? 1 : 0) + sfxEvents.length;
  filterComplex += `${mixStreams}amix=inputs=${totalInputs}:duration=first:dropout_transition=0,volume=${totalInputs * 0.45},loudnorm=I=-14:TP=-1.0[out]`;

  execFileSync(ffmpeg, ['-y', ...inputs, '-filter_complex', filterComplex, '-map', '[out]', '-c:a', 'libmp3lame', '-b:a', '192k', masterAudio]);

  // Build .ASS Karaoke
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
    phrases.push({ id: Math.floor(i / 3), start: chunk[0].start, end: chunk[chunk.length - 1].end, words: chunk });
  }

  const assHeader = `[Script Info]
Title: Juragan POV 42 Rigid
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
    const kText = p.words.map((w: any) => `{\\kf${Math.max(5, Math.round((w.end - w.start) * 100))}}${w.word}`).join(' ');
    return `Dialogue: 0,${formatAssTime(p.start)},${formatAssTime(p.end)},Default,,0,0,0,,${kText}`;
  });
  fs.writeFileSync(path.join(AUDIO_DIR, 'captions-42.ass'), assHeader + assLines.join('\n') + '\n');
  fs.writeFileSync(path.join(AUDIO_DIR, 'timings-42.json'), JSON.stringify({ projectId: PROJECT_ID, totalDuration, sceneTimings, phrases }, null, 2));

  console.log(`\n✅ Upgrade 42 Rigid Audio & Keyframes siap! Durasi: ${totalDuration}s (~${(totalDuration / 60).toFixed(1)} menit)`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runUpgrade42Rigid().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
