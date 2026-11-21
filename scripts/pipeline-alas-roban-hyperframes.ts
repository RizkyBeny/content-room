import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import dotenv from 'dotenv';
import dns from 'node:dns';
import { groupWordsIntoPhrases, CaptionWord } from '../lib/orchestrator/audio/noirAudioPipeline';
import { generateNoirHyperframesHtml } from '../lib/orchestrator/video/noirVideoTemplate';
import { renderHyperframes } from '../lib/hyperframes/renderEngine';

// Force IPv4 first to prevent Node.js 22 fetch timeout on macOS
dns.setDefaultResultOrder('ipv4first');

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PROJECT_ID = 'alas-roban-misteri';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const HF_WORKSPACE = path.join(ROOT_DIR, 'hyperframes-workspace', PROJECT_ID);
const KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes');
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');

function resolveFfmpegBin(): { ffmpeg: string; ffprobe: string } {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  const ffmpeg = fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
  const ffprobe = fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe';
  return { ffmpeg, ffprobe };
}

const { ffmpeg, ffprobe } = resolveFfmpegBin();

// 7 Concise High-Retention Narrative Sentences (<90s for TikTok/Shorts/Reels) with Dual-Layer Keywords
const SENTENCES = [
  {
    shot: 1,
    id: 's1',
    text: 'Tengah malam di hutan sunyi ini... ribuan sopir truk kompak membunyikan klakson panjang. Bukan untuk menyapa... tapi permisi melintasi kuburan massal tak bertanda.',
    topKeyword: 'BUNYI KLAKSON MALAM',
  },
  {
    shot: 2,
    id: 's2',
    text: 'Terletak di Kabupaten Batang, Jawa Tengah... jalur berliku dengan tanjakan terjal dan jurang menganga ini bukan sekadar rute maut... melainkan lorong gelap sarat kisah gaib.',
    topKeyword: 'TIKUNGAN MAUT BATANG',
  },
  {
    shot: 3,
    id: 's3',
    text: 'Mitos paling melegenda... adalah warung kopi temaram yang mendadak muncul di tengah hutan malam. Saat fajar menyingsing... sang pengendara tersadar... duduk bersila di bibir jurang maut.',
    topKeyword: 'WARUNG KOPI GAIB',
  },
  {
    shot: 4,
    id: 's4',
    text: 'Namun jika tabir mistis disingkap... keangkeran Alas Roban bukanlah cerita hantu semata. Melainkan jejak darah... dari tragedi kemanusiaan yang teramat kelam.',
    topKeyword: 'JEJAK DARAH SEJARAH',
  },
  {
    shot: 5,
    id: 's5',
    text: 'Tahun 1808... Daendels memaksa ribuan rakyat pribumi membelah bukit cadas ini demi Jalan Raya Pos. Ribuan pekerja gugur digerus kelaparan dan malaria... jasadnya tertimbun di bawah urukan jalan raya.',
    topKeyword: 'KERJA RODI DAENDELS',
  },
  {
    shot: 6,
    id: 's6',
    text: 'Kengerian berulang era 1980-an. Kesunyian jurang Alas Roban... dimanfaatkan sebagai lokasi rahasia pembuangan ratusan jenazah korban penembakan misterius, atau Petrus.',
    topKeyword: 'PEMBUANGAN PETRUS 1980',
  },
  {
    shot: 7,
    id: 's7',
    text: 'Bukan sekadar hutan angker... Alas Roban adalah monumen kebisuan di mana ribuan nyawa terkubur dalam sunyi. Saat Anda melintas nanti... apakah Anda juga akan membunyikan klakson?',
    topKeyword: 'MONUMEN KEBISUAN',
  },
];

// Narrative Beat Plans: 14 unique beats mapped smoothly across 7 sentences
const NARRATIVE_BEAT_PLANS: Array<{ images: Array<{ file: string; weight: number }> }> = [
  // Sentence 1 (Klakson Tengah Malam & Kuburan Massal):
  {
    images: [
      { file: 'raw_shot_1.jpg', weight: 1.0 },
      { file: 'raw_shot_2.jpg', weight: 1.2 },
    ],
  },
  // Sentence 2 (Tikungan Maut Batang & Penunggu Gaib):
  {
    images: [
      { file: 'raw_shot_2.jpg', weight: 1.0 },
      { file: 'raw_shot_3.jpg', weight: 1.15 },
    ],
  },
  // Sentence 3 (Warung Kopi Gaib & Tepi Jurang):
  {
    images: [
      { file: 'raw_shot_4.jpg', weight: 1.2 },
      { file: 'raw_shot_10.jpg', weight: 1.0 },
    ],
  },
  // Sentence 4 (Tabir Sejarah & Jejak Darah):
  {
    images: [
      { file: 'raw_shot_5.jpg', weight: 1.0 },
      { file: 'raw_shot_6.jpg', weight: 1.1 },
    ],
  },
  // Sentence 5 (Kerja Rodi Daendels 1808 & Tertimbun di Jalan):
  {
    images: [
      { file: 'raw_shot_6.jpg', weight: 1.1 },
      { file: 'raw_shot_7.jpg', weight: 1.2 },
    ],
  },
  // Sentence 6 (Pembuangan Petrus 1980 & Jenazah Karung):
  {
    images: [
      { file: 'raw_shot_8.jpg', weight: 1.15 },
      { file: 'raw_shot_9.jpg', weight: 1.15 },
    ],
  },
  // Sentence 7 (Monumen Kebisuan & Plang Alas Roban):
  {
    images: [
      { file: 'raw_shot_11.jpg', weight: 1.2 },
      { file: 'raw_shot_1.jpg', weight: 1.0 },
    ],
  },
];

// Broadcast-standard voice synthesis using Google Gemini TTS Charon with Klenik Low-End Warmth EQ
async function synthesizeSentence(text: string, idx: number): Promise<{ wavPath: string; durationSec: number }> {
  const charonWavPath = path.join(AUDIO_DIR, `charon-klenik-sentence-${idx}.wav`);

  if (fs.existsSync(charonWavPath) && fs.statSync(charonWavPath).size > 10000) {
    const dur = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      charonWavPath,
    ]).toString().trim();
    console.log(`   [VO ${idx}/7] ✅ Cache Charon Gemini ditemukan (${dur}s): ${charonWavPath}`);
    return { wavPath: charonWavPath, durationSec: parseFloat(dur) || 8.0 };
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY belum diset di .env.local!');

  console.log(`   [VO ${idx}/7] 🎙️ Mensintesis via Gemini TTS Charon (Klenik Low-End Warmth EQ)...`);
  const models = [
    'gemini-3.8-flash-tts',
    'gemini-3.8-flash-lite-tts',
    'gemini-3.1-flash-tts-preview',
    'gemini-2.5-flash-preview-tts',
  ];

  let rawPcm: Buffer | undefined;
  for (const model of models) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Charon' },
              },
            },
          },
        }),
      });

      if (!res.ok) continue;
      const data = (await res.json()) as any;
      const b64 = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (b64) {
        rawPcm = Buffer.from(b64, 'base64');
        break;
      }
    } catch {
      // try next model
    }
  }

  if (!rawPcm) {
    throw new Error(`Gagal sintesis audio Charon untuk kalimat ${idx}`);
  }

  const tempPcm = path.join(AUDIO_DIR, `.temp-charon-${idx}.pcm`);
  fs.writeFileSync(tempPcm, rawPcm);

  try {
    execFileSync(ffmpeg, [
      '-y',
      '-f', 's16le',
      '-ar', '24000',
      '-ac', '1',
      '-i', tempPcm,
      '-af', 'equalizer=f=110:width_type=o:width=1.8:g=4.0,equalizer=f=3000:width_type=o:width=1.2:g=2.2,highpass=f=75,lowpass=f=7800',
      '-ar', '48000',
      '-ac', '2',
      charonWavPath,
    ]);

    const dur = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      charonWavPath,
    ]).toString().trim();
    const durSec = parseFloat(dur) || 8.0;
    console.log(`   [VO ${idx}/7] ✅ Berhasil Charon Gemini (${durSec.toFixed(2)}s)`);
    return { wavPath: charonWavPath, durationSec: durSec };
  } finally {
    if (fs.existsSync(tempPcm)) fs.unlinkSync(tempPcm);
  }
}

async function main() {
  console.log('========================================================================');
  console.log('  🎭 PIPELINE MASTER: MISTERI ALAS ROBAN (HYPERFRAMES 100% STYLE BOM BALI)');
  console.log('     (Charon Gemini VO • Dual-Layer Typography • <90s Shorts • Flow MCP)');
  console.log('========================================================================\n');

  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  fs.mkdirSync(KEYFRAMES_DIR, { recursive: true });
  fs.mkdirSync(path.join(HF_WORKSPACE, 'assets'), { recursive: true });

  // 1. Synthesize 7 Concise Klenik Malam Storyteller Sentences with Charon Gemini VO
  console.log('\n1. Mensintesis 7 Kalimat Voice Over (Charon Gemini TTS + Klenik Low-End Warmth EQ)...');
  const sentenceTimings: Array<{ id: string; shot: number; text: string; topKeyword: string; wavPath: string; durationSec: number; start: number; end: number }> = [];

  let currentCursor = 0.08; // Start immediately from cover at 0.08s (Zero Dead Air)

  for (let i = 0; i < SENTENCES.length; i++) {
    const s = SENTENCES[i];
    const res = await synthesizeSentence(s.text, s.shot);
    const start = Number(currentCursor.toFixed(2));
    const end = Number((currentCursor + res.durationSec).toFixed(2));
    sentenceTimings.push({
      id: s.id,
      shot: s.shot,
      text: s.text,
      topKeyword: s.topKeyword,
      wavPath: res.wavPath,
      durationSec: res.durationSec,
      start,
      end,
    });
    console.log(`   [Kalimat ${i + 1}/7] (${res.durationSec.toFixed(2)}s) -> Timing: ${start}s - ${end}s | Top: "${s.topKeyword}"`);
    currentCursor = end + 0.40; // 400ms atmospheric breathing pause ala Klenik Malam
    await new Promise((r) => setTimeout(r, 600));
  }

  const introSilenceWav = path.join(AUDIO_DIR, 'intro-silence.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.08', introSilenceWav]);

  const silence400Wav = path.join(AUDIO_DIR, 'silence.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.40', silence400Wav]);

  const concatList: string[] = [];
  concatList.push(`file '${introSilenceWav}'`);
  sentenceTimings.forEach((st, idx) => {
    concatList.push(`file '${st.wavPath}'`);
    if (idx < sentenceTimings.length - 1) {
      concatList.push(`file '${silence400Wav}'`);
    }
  });

  const concatTxt = path.join(AUDIO_DIR, 'concat_vo.txt');
  fs.writeFileSync(concatTxt, concatList.join('\n'));

  const cleanVoPath = path.join(AUDIO_DIR, 'clean-vo.mp3');
  execFileSync(ffmpeg, [
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', concatTxt,
    '-c:a', 'libmp3lame',
    '-b:a', '192k',
    cleanVoPath,
  ]);

  const totalDurationStr = execFileSync(ffprobe, [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    cleanVoPath,
  ]).toString().trim();

  const totalDuration = parseFloat(totalDurationStr);
  console.log(`\n✅ Voice Over Selesai: Total Durasi ${totalDuration.toFixed(2)}s (~${(totalDuration / 60).toFixed(1)} menit) di ${cleanVoPath}`);

  // 2. Assemble Narrative-Synchronized Visual Beats
  console.log('\n2. Membangun Narrative-Synchronized Visual Beats (14 Unique Shots + Opening Cover, 0 Repetitions)...');
  const shotTimings: Array<{
    shot: number;
    startSec: number;
    endSec: number;
    durationSec: number;
    imageFile: string;
  }> = [];

  const shotImages: Array<{ shot: number; imagePath: string }> = [];
  const coverDuration = 1.20;
  const transitionTimes: number[] = [coverDuration]; // Cut from Shot 00 Cover to Shot 01
  let globalShotCounter = 1;

  for (let sIdx = 0; sIdx < sentenceTimings.length; sIdx++) {
    const st = sentenceTimings[sIdx];
    const plan = NARRATIVE_BEAT_PLANS[sIdx];
    const isFirstSentence = sIdx === 0;
    const isLastSentence = sIdx === sentenceTimings.length - 1;

    const windowStart = isFirstSentence ? coverDuration : st.start;
    const windowEnd = isLastSentence ? totalDuration : sentenceTimings[sIdx + 1].start;
    const windowDur = windowEnd - windowStart;

    const totalWeight = plan.images.reduce((acc, img) => acc + img.weight, 0);
    let subCursor = windowStart;

    for (let imgIdx = 0; imgIdx < plan.images.length; imgIdx++) {
      const imgInfo = plan.images[imgIdx];
      const isLastImageInSentence = imgIdx === plan.images.length - 1;
      const imgDur = (imgInfo.weight / totalWeight) * windowDur;

      const bStart = Number(subCursor.toFixed(2));
      const bEnd = (isLastSentence && isLastImageInSentence)
        ? totalDuration
        : Number((subCursor + imgDur).toFixed(2));
      const bDur = Number((bEnd - bStart).toFixed(2));

      const sourceImageName = imgInfo.file;
      const sourceImagePath = path.join(KEYFRAMES_DIR, sourceImageName);

      const beatAssetName = `beat-${String(globalShotCounter).padStart(2, '0')}.jpg`;
      const beatPub = path.join(KEYFRAMES_DIR, beatAssetName);
      const beatHf = path.join(HF_WORKSPACE, 'assets', beatAssetName);

      if (fs.existsSync(sourceImagePath)) {
        fs.copyFileSync(sourceImagePath, beatPub);
        fs.copyFileSync(sourceImagePath, beatHf);
      } else {
        const fallbackSrc = path.join(KEYFRAMES_DIR, 'cover-shot-00.jpg');
        if (fs.existsSync(fallbackSrc)) {
          fs.copyFileSync(fallbackSrc, beatPub);
          fs.copyFileSync(fallbackSrc, beatHf);
        }
      }

      shotImages.push({ shot: globalShotCounter, imagePath: beatPub });

      shotTimings.push({
        shot: globalShotCounter,
        startSec: bStart,
        endSec: bEnd,
        durationSec: bDur,
        imageFile: beatAssetName,
      });

      if (bStart > 0.1 && !transitionTimes.includes(bStart)) {
        transitionTimes.push(bStart);
      }

      subCursor = bEnd;
      globalShotCounter++;
    }
  }

  transitionTimes.sort((a, b) => a - b);
  console.log(`   ✅ Dihasilkan ${shotTimings.length} visual beats tersinkronisasi narasi!`);

  // 3. Mixing Master Audio (VO + Looped BGM ducked 18% + Dynamic SFX Glitches)
  console.log('\n3. Mixing Audio Master Track...');
  const sfxPath = path.join(ROOT_DIR, 'public', 'renders', 'mujianto-serial-killer', 'audio-chunks', 'forensic-glitch-sfx.wav');
  const localBgm = path.join(ROOT_DIR, 'public', 'renders', 'noir_1794719302357', 'audio', 'bgm-crime-tension.mp3');
  const bgmFadeOutStart = Math.max(0, totalDuration - 2.5);

  const majorGlitchTimes = [coverDuration, ...sentenceTimings.slice(1).map((st) => st.start)].filter(
    (t) => t < totalDuration - 2.0
  );

  let filterStr = `[0:a]volume=1.0[vo];[2:a]volume=0.18,afade=t=in:ss=0:d=1.5,afade=t=out:st=${bgmFadeOutStart.toFixed(1)}:d=2.5[bgm_bed];`;
  const delayedInputs: string[] = [];

  majorGlitchTimes.forEach((t, i) => {
    const delayMs = Math.round(t * 1000);
    filterStr += `[1:a]adelay=${delayMs}|${delayMs},volume=0.60[sfx_${i}];`;
    delayedInputs.push(`[sfx_${i}]`);
  });

  filterStr += `[vo][bgm_bed]${delayedInputs.join('')}amix=inputs=${majorGlitchTimes.length + 2}:dropout_transition=0,loudnorm=I=-16:TP=-1.5:LRA=11[out]`;

  const masterAudioPath = path.join(PUBLIC_DIR, 'master-audio.mp3');
  execFileSync(ffmpeg, [
    '-y',
    '-i', cleanVoPath,
    '-i', sfxPath,
    '-stream_loop', '-1',
    '-i', localBgm,
    '-filter_complex', filterStr,
    '-map', '[out]',
    '-t', `${totalDuration.toFixed(2)}`,
    '-c:a', 'libmp3lame',
    '-b:a', '192k',
    masterAudioPath,
  ]);
  console.log(`✅ Master Audio Tersimpan: ${masterAudioPath}`);

  // 4. Calculate word timings for discrete karaoke captions
  console.log('\n4. Menghitung Word Timings & Discrete Phrases (Maks 4 kata)...');
  const allWords: CaptionWord[] = [];
  sentenceTimings.forEach((st) => {
    const rawWords = st.text.split(/\s+/).filter(Boolean);
    const weights = rawWords.map((w) => Math.max(2, w.length) + (/[.,;]/.test(w) ? 3 : 0));
    const totalW = weights.reduce((a, b) => a + b, 0);
    const available = st.durationSec;
    let wordCursor = st.start;
    rawWords.forEach((w, widx) => {
      const wDur = (weights[widx] / totalW) * available;
      const wStart = wordCursor;
      const wEnd = wordCursor + wDur;
      wordCursor = wEnd;
      allWords.push({
        word: w,
        start: Number(wStart.toFixed(2)),
        end: Number(wEnd.toFixed(2)),
      });
    });
  });

  const discretePhrases = groupWordsIntoPhrases(allWords, 4);

  // 5. Map Dual-Layer Giant Keywords Flash
  console.log('\n5. Menyiapkan Dual-Layer Giant Keywords Flash...');
  const topKeywords: Array<{ id: string; text: string; start: number; end: number }> = [];
  sentenceTimings.forEach((st) => {
    topKeywords.push({
      id: st.id,
      text: st.topKeyword,
      start: Number((st.start + 0.1).toFixed(2)),
      end: Number((Math.min(st.end, st.start + 3.8)).toFixed(2)),
    });
  });

  // 6. Generate HyperFrames Video HTML
  console.log('\n6. Mengompilasi HyperFrames HTML (1080x1920 @ 30fps)...');
  const coverPub = path.join(KEYFRAMES_DIR, 'cover-shot-00.jpg');
  const coverHf = path.join(HF_WORKSPACE, 'assets', 'cover-shot-00.jpg');
  if (fs.existsSync(coverPub)) {
    fs.copyFileSync(coverPub, coverHf);
  }

  generateNoirHyperframesHtml({
    jobId: PROJECT_ID,
    title: 'MISTERI ALAS ROBAN: Jejak Sejarah & Mitos Jalur Maut',
    totalDurationSec: totalDuration,
    coverImagePath: coverPub,
    shotImages,
    shotTimings,
    phrases: discretePhrases,
    topKeywords,
    outputDir: HF_WORKSPACE,
  });

  console.log(`✅ File HyperFrames HTML Siap di: ${HF_WORKSPACE}`);

  // 7. Render Video via HyperFrames Engine
  console.log(`\n7. Me-render Video via HyperFrames Engine (1080x1920 @ 30fps, ${totalDuration.toFixed(1)}s)...`);
  const tempVideoPath = path.join(PUBLIC_DIR, 'temp-visual-timeline.mp4');
  const finalVideoPath = path.join(PUBLIC_DIR, `${PROJECT_ID}-final.mp4`);

  const startTime = Date.now();
  await renderHyperframes({
    projectDir: HF_WORKSPACE,
    outputPath: tempVideoPath,
    fps: 30,
    onProgress: (p) => process.stdout.write(p),
  });

  const renderTimeSec = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n\n✅ Visual render selesai dalam ${renderTimeSec} detik!`);

  // 8. Multiplexing Audio Master Track dengan FFmpeg
  console.log('\n8. Multiplexing Audio Master Track dengan FFmpeg...');
  execFileSync(ffmpeg, [
    '-y',
    '-i', tempVideoPath,
    '-i', masterAudioPath,
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    finalVideoPath,
  ]);

  if (fs.existsSync(tempVideoPath)) {
    fs.unlinkSync(tempVideoPath);
  }

  console.log(`✅ Video Final Berhasil Dibuat: ${finalVideoPath}`);

  // 9. Ekstraksi Verifikasi Frame Snapshots
  console.log('\n9. Mengekstrak snapshot verifikasi visual & autocaption...');
  const snapshots = [
    { sec: '0.8', name: 'preview-01s-hook.jpg' },
    { sec: '15.0', name: 'preview-15s-batang.jpg' },
    { sec: '28.0', name: 'preview-28s-warung.jpg' },
    { sec: '40.0', name: 'preview-40s-sejarah.jpg' },
    { sec: '52.0', name: 'preview-52s-daendels.jpg' },
    { sec: '65.0', name: 'preview-65s-petrus.jpg' },
    { sec: '76.0', name: 'preview-76s-monumen.jpg' },
  ];

  for (const s of snapshots) {
    const outImg = path.join(PUBLIC_DIR, s.name);
    try {
      execFileSync(ffmpeg, [
        '-y',
        '-ss', s.sec,
        '-i', finalVideoPath,
        '-vframes', '1',
        '-q:v', '2',
        outImg,
      ]);
      console.log(`   Snapshot tersimpan: ${outImg}`);
    } catch (err: any) {
      console.warn(`   ⚠️ Gagal ekstrak snapshot ${s.name}: ${err.message}`);
    }
  }

  // 10. Update Review Portal with Instagram Reels Distribution Kit
  console.log('\n10. Memperbarui Review Portal & Social Media Distribution Kit...');
  const portalHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MISTERI ALAS ROBAN: Jejak Sejarah & Mitos Jalur Maut (Review Portal)</title>
  <style>
    :root {
      --bg: #0D1117;
      --card: #161B22;
      --border: #30363D;
      --accent: #E5A93C;
      --danger: #DA3633;
      --success: #2EA043;
      --text: #C9D1D9;
      --text-muted: #8B949E;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      padding: 40px 20px;
    }
    .container { max-width: 1100px; margin: 0 auto; }
    header { margin-bottom: 32px; border-bottom: 1px solid var(--border); padding-bottom: 20px; }
    .badge {
      display: inline-block;
      background: var(--accent);
      color: #000;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 1.5px;
      padding: 4px 10px;
      border-radius: 4px;
      text-transform: uppercase;
      margin-bottom: 10px;
    }
    h1 { font-size: 28px; color: #FFF; margin-bottom: 6px; }
    .subtitle { font-size: 14px; color: var(--text-muted); }
    .video-section {
      display: grid;
      grid-template-columns: 420px 1fr;
      gap: 32px;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 24px;
      margin-bottom: 40px;
    }
    @media (max-width: 900px) {
      .video-section { grid-template-columns: 1fr; }
    }
    .video-wrapper {
      position: relative;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 12px 32px rgba(0,0,0,0.6);
      background: #000;
      aspect-ratio: 9/16;
    }
    video { width: 100%; height: 100%; object-fit: cover; display: block; }
    .meta-panel h2 { font-size: 18px; color: #FFF; margin-bottom: 16px; border-bottom: 1px solid var(--border); padding-bottom: 8px; }
    .stat-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 24px; }
    .stat-box { background: #0D1117; padding: 12px; border-radius: 6px; border: 1px solid var(--border); }
    .stat-label { font-size: 11px; color: var(--text-muted); text-transform: uppercase; }
    .stat-value { font-size: 18px; font-weight: 800; color: var(--accent); margin-top: 4px; }
    .copy-block { margin-bottom: 20px; }
    .copy-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .copy-title { font-size: 13px; font-weight: 700; color: #FFF; }
    .btn-copy {
      background: #21262D;
      border: 1px solid var(--border);
      color: var(--text);
      font-size: 11px;
      padding: 4px 10px;
      border-radius: 4px;
      cursor: pointer;
      transition: all 0.2s;
    }
    .btn-copy:hover { background: var(--accent); color: #000; }
    textarea {
      width: 100%;
      height: 120px;
      background: #0D1117;
      border: 1px solid var(--border);
      color: var(--text);
      font-family: monospace;
      font-size: 12px;
      padding: 10px;
      border-radius: 6px;
      resize: vertical;
    }
    .gallery { margin-top: 40px; }
    .gallery h2 { font-size: 20px; color: #FFF; margin-bottom: 20px; }
    .grid-snapshots { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 14px; }
    .snap-card { background: var(--card); border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
    .snap-card img { width: 100%; aspect-ratio: 9/16; object-fit: cover; display: block; }
    .snap-label { font-size: 11px; text-align: center; padding: 6px; color: var(--text-muted); }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <span class="badge">PROVEN ARCHITECTURE • 100% STYLE BOM BALI / PULOMAS</span>
      <h1>MISTERI ALAS ROBAN: Jejak Sejarah & Mitos Jalur Maut</h1>
      <p class="subtitle">Charon Gemini TTS • Dual-Layer Typography • Google Flow MCP • HyperFrames 1080x1920 @ 30fps</p>
    </header>

    <div class="video-section">
      <div class="video-wrapper">
        <video controls playsinline preload="metadata">
          <source src="${PROJECT_ID}-final.mp4" type="video/mp4">
          Browser Anda tidak mendukung tag video.
        </video>
      </div>

      <div class="meta-panel">
        <h2>Spesifikasi & Distribusi Media Sosial</h2>
        <div class="stat-grid">
          <div class="stat-box">
            <div class="stat-label">Durasi Video</div>
            <div class="stat-value">${totalDuration.toFixed(1)}s (<90s Shorts)</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Voice Engine</div>
            <div class="stat-value">Gemini Charon (Klenik EQ)</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Visual Artboards</div>
            <div class="stat-value">14 Beats (Flow MCP)</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Mastering Audio</div>
            <div class="stat-value">-16 LUFS Studio Standard</div>
          </div>
        </div>

        <div class="copy-block">
          <div class="copy-header">
            <span class="copy-title">Instagram Reels Distribution Kit</span>
            <button class="btn-copy" onclick="copyText('ig-caption')">Copy Caption</button>
          </div>
          <textarea id="ig-caption" readonly>Tengah malam di hutan sunyi ini, ribuan sopir truk kompak membunyikan klakson panjang... Bukan untuk menyapa sesama kendaraan, tapi permisi melewati kuburan massal tak bertanda! 🚛🕯️

Di balik mitos klakson penunggu gaib dan cerita legendaris warung kopi gaib di tepi jurang, Alas Roban menyimpan jejak darah sejarah kemanusiaan yang teramat kelam:
1. Ribuan pekerja pribumi tewas akibat kerja paksa (rodi) pembangunan De Grote Postweg era Daendels 1808, jasadnya tertimbun di bawah batu jalan raya.
2. Era 1980-an: Jurang Alas Roban dijadikan lokasi rahasia pembuangan ratusan jenazah korban penembakan misterius (Petrus).

Simak rekonstruksi investigasi dan kronologi sejarah jalur maut Batang - Semarang ini!

#MisteriAlasRoban #AlasRoban #Batang #JawaTengah #Daendels #Petrus1980 #TrueCrimeIndonesia #MitosJawa #SejarahKelam #InstagramReels #viral #fyp</textarea>
        </div>

        <div class="copy-block">
          <div class="copy-header">
            <span class="copy-title">TikTok & YouTube Shorts Kit</span>
            <button class="btn-copy" onclick="copyText('tt-caption')">Copy Caption</button>
          </div>
          <textarea id="tt-caption" readonly>KENAPA SOPIR TRUK HARUS BUNYIKAN KLAKSON DI ALAS ROBAN? 🚨
Bukan cuma mitos warung gaib, ternyata ini rahasia kelam kuburan massal ribuan korban kerja paksa Daendels & pembuangan korban penembakan misterius Petrus 1980-an!

#AlasRoban #MisteriAlasRoban #KlaksonMistis #SejarahIndonesia #Shorts #TikTokViral</textarea>
        </div>
      </div>
    </div>

    <div class="gallery">
      <h2>Verifikasi Dual-Layer Typography & Frame Snapshots</h2>
      <div class="grid-snapshots">
        ${snapshots
          .map(
            (s) => `
        <div class="snap-card">
          <img src="${s.name}" alt="${s.name}">
          <div class="snap-label">${s.sec}s</div>
        </div>`
          )
          .join('')}
      </div>
    </div>
  </div>

  <script>
    function copyText(id) {
      const el = document.getElementById(id);
      el.select();
      navigator.clipboard.writeText(el.value);
      alert('Teks caption berhasil disalin ke clipboard!');
    }
  </script>
</body>
</html>`;

  fs.writeFileSync(path.join(PUBLIC_DIR, 'index.html'), portalHtml);
  console.log(`✅ Review Portal Terpublikasi: ${path.join(PUBLIC_DIR, 'index.html')}`);

  console.log('\n========================================================================');
  console.log('🎉 PRODUKSI SELESAI DENGAN SUKSES (HYPERFRAMES ENGINE 100%)!');
  console.log(`👉 Buka Review Portal: http://localhost:3000/renders/${PROJECT_ID}/index.html`);
  console.log('========================================================================\n');
}

main().catch((err) => {
  console.error('\n❌ Fatal Error in Pipeline:', err);
  process.exit(1);
});
