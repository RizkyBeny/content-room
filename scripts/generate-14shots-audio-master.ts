import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import dotenv from 'dotenv';
import { groupWordsIntoPhrases, CaptionWord } from '../lib/templates/juraganPovConfig';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const PROJECT_ID = 'minimarket-vs-warung-kelontong';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio-14shots');
const RIGID_KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes-rigid-14');
const LOFI_BGM = path.join(ROOT_DIR, 'public', 'renders', 'juragan-pov-warung-madura', 'bgm-chillhop-lofi.mp3');

fs.mkdirSync(PUBLIC_DIR, { recursive: true });
fs.mkdirSync(AUDIO_DIR, { recursive: true });
fs.mkdirSync(RIGID_KEYFRAMES_DIR, { recursive: true });

function resolveFfmpegBin(): { ffmpeg: string; ffprobe: string } {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  const ffmpeg = fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
  const ffprobe = fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe';
  return { ffmpeg, ffprobe };
}

const { ffmpeg, ffprobe } = resolveFfmpegBin();

export interface ShotBeat14 {
  shot: number;
  id: string;
  topic: string;
  text: string;
  sourceImage: string;
  targetImage: string;
  hudCard?: {
    title: string;
    items: Array<{ label: string; value: string; isBold?: boolean }>;
  };
}

export const SHOTS_14: ShotBeat14[] = [
  {
    shot: 1,
    id: 'shot-01',
    topic: 'DILEMA RITEL MODERN',
    text: 'Pernah mikir nggak? Di depan minimarket modern ber-AC megah...',
    sourceImage: 'public/renders/juragan-pov-shorts/keyframes/short2-beat01-minimarket-contrast.jpg',
    targetImage: 'rigid-01-minimarket-vs-kelontong-split.jpg',
  },
  {
    shot: 2,
    id: 'shot-02',
    topic: 'WARUNG RAMAI PEMBELI',
    text: '...warung kelontong seberangnya justru tetap ramai dan nggak pernah sepi?',
    sourceImage: 'public/renders/juragan-pov-shorts/keyframes/short3-beat03-warung-glowing-beacon.jpg',
    targetImage: 'rigid-02-warung-ramai-motor-tetangga.jpg',
  },
  {
    shot: 3,
    id: 'shot-03',
    topic: 'SERBA JUMBO DI MINIMARKET',
    text: 'Di minimarket, kita dipaksa beli kemasan besar atau volume jumbo...',
    sourceImage: 'public/renders/juragan-pov-shorts/keyframes/short1-beat03-survey-kiosk.jpg',
    targetImage: 'rigid-03-minimarket-kemasan-jumbo.jpg',
  },
  {
    shot: 4,
    id: 'shot-04',
    topic: 'STRUK KASIR MEMBENGKAK',
    text: '...bikin struk belanjaan langsung membengkak padahal cuma butuh masak malam ini.',
    sourceImage: 'public/renders/juragan-pov-shorts/keyframes/short2-beat04-cigarette-pack-margin.jpg',
    targetImage: 'rigid-04-minimarket-telur-pack-kasir.jpg',
  },
  {
    shot: 5,
    id: 'shot-05',
    topic: 'KEKUATAN NGECER WARGA',
    text: 'Senjata pertama warung kelontong: kekuatan ngecer yang super fleksibel!',
    sourceImage: 'public/renders/juragan-pov-shorts/keyframes/short2-shot4-small-groceries.jpg',
    targetImage: 'rigid-05-kelontong-bisa-ngecer-telur.jpg',
  },
  {
    shot: 6,
    id: 'shot-06',
    topic: 'KETENGAN & SACHET SERIBU',
    text: 'Bisa beli telur dua butir, rokok ketengan, atau bumbu seribuan.',
    sourceImage: 'public/renders/juragan-pov-shorts/keyframes/short2-shot3-loose-cigarette.jpg',
    targetImage: 'rigid-06-kelontong-sachet-ketengan.jpg',
  },
  {
    shot: 7,
    id: 'shot-07',
    topic: 'BUKU BON KAS KULTURAL',
    text: 'Senjata kedua yang mustahil ditiru ritel modern: Buku Bon Kultural!',
    sourceImage: 'public/renders/juragan-pov-shorts/keyframes/short3-shot3-counting-cash.jpg',
    targetImage: 'rigid-07-buku-kasbon-batik-close.jpg',
  },
  {
    shot: 8,
    id: 'shot-08',
    topic: 'SISTEM SALING PERCAYA',
    text: 'Sistem utang saling percaya yang bikin belanja warga tetap muter.',
    sourceImage: 'public/renders/juragan-pov-shorts/keyframes/short3-beat04-hasan-shift-handshake.jpg',
    targetImage: 'rigid-08-kasbon-kepercayaan-warga.jpg',
    hudCard: {
      title: 'BUKU BON KAS KULTURAL',
      items: [
        { label: 'Telur 2 butir + Royco (Bu Joko)', value: 'Rp 6.000' },
        { label: 'Beras 1 Liter (Pak RT)', value: 'Rp 14.000' },
        { label: 'Rokok Ketengan 3 btg (Dimas)', value: 'Rp 9.000' },
        { label: 'TOTAL KASBON MINGGUAN', value: 'Rp 185.000', isBold: true },
      ],
    },
  },
  {
    shot: 9,
    id: 'shot-09',
    topic: 'BIAYA OVERHEAD RAKSASA',
    text: 'Belum lagi operasional. Minimarket nanggung beban AC dingin 24 jam...',
    sourceImage: 'public/renders/juragan-pov-shorts/keyframes/short3-beat01-minimarket-lights-off.jpg',
    targetImage: 'rigid-09-minimarket-ac-dingin-overhead.jpg',
  },
  {
    shot: 10,
    id: 'shot-10',
    topic: 'SEWA RUKO & GAJI KARYAWAN',
    text: '...sewa ruko ratusan juta, plus beban gaji karyawan shift berjenjang.',
    sourceImage: 'public/renders/juragan-pov-shorts/keyframes/short3-shot1-indomaret-closed.jpg',
    targetImage: 'rigid-10-minimarket-beban-karyawan-sewa.jpg',
  },
  {
    shot: 11,
    id: 'shot-11',
    topic: 'RUKO SENDIRI BEBAS SEWA',
    text: 'Warung kelontong? Ruko sendiri bebas sewa, dikelola mandiri bareng keluarga...',
    sourceImage: 'public/renders/juragan-pov-shorts/keyframes/short1-shot2-kiosk-renovation.jpg',
    targetImage: 'rigid-11-kelontong-keluarga-teras-rumah.jpg',
  },
  {
    shot: 12,
    id: 'shot-12',
    topic: '10 LANGKAH BEBAS PARKIR',
    text: '...cuma sepuluh langkah sandal jepit tanpa biaya parkir dua ribu perak!',
    sourceImage: 'public/renders/juragan-pov-shorts/keyframes/short2-shot2-cak-rasyid.jpg',
    targetImage: 'rigid-12-sandal-jepit-bebas-parkir.jpg',
  },
  {
    shot: 13,
    id: 'shot-13',
    topic: 'KENYAMANAN VS RELASI',
    text: 'Ritel modern emang jualan kenyamanan dingin dan gengsi sesaat...',
    sourceImage: 'public/renders/juragan-pov-shorts/keyframes/short1-beat07-sembako-shelves.jpg',
    targetImage: 'rigid-13-kontras-gengsi-vs-relasi.jpg',
  },
  {
    shot: 14,
    id: 'shot-14',
    topic: 'CUAN AKAR RUMPUT',
    text: '...tapi warung kelontong jualan relasi sosial dan kebutuhan nyata warga!',
    sourceImage: 'public/renders/juragan-pov-shorts/keyframes/short3-shot4-success-smile.jpg',
    targetImage: 'rigid-14-juragan-pov-senja-cuan.jpg',
  },
];

async function synthesizeSentenceGeminiPuck(
  sentence: ShotBeat14
): Promise<{ wavPath: string; durationSec: number }> {
  const wavPath = path.join(AUDIO_DIR, `shot-${String(sentence.shot).padStart(2, '0')}.wav`);
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY belum diset di .env.local!');

  console.log(`   [Shot ${String(sentence.shot).padStart(2, '0')}/14] 🎙️ Gemini TTS Puck: "${sentence.text.slice(0, 42)}..."`);

  const models = [
    'gemini-2.5-flash-preview-tts',
    'gemini-3.1-flash-tts-preview',
    'gemini-3.8-flash-tts',
  ];

  let rawPcm: Buffer | undefined;
  for (let attempt = 0; attempt < 6; attempt++) {
    for (const model of models) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: sentence.text }] }],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Puck' },
                  },
                },
              },
            }),
          }
        );

        if (!res.ok) {
          if (res.status === 429) {
            console.log(`   ⏳ Rate limit pada ${model}, menunggu 3s...`);
            await new Promise((r) => setTimeout(r, 3000));
          }
          continue;
        }

        const data = await res.json();
        const audioPart = data.candidates?.[0]?.content?.parts?.find(
          (p: any) => p.inlineData && p.inlineData.mimeType?.includes('audio')
        );
        if (audioPart) {
          rawPcm = Buffer.from(audioPart.inlineData.data, 'base64');
          break;
        }
      } catch (err: any) {
        console.warn(`   ⚠️ Model ${model} error: ${err.message}`);
      }
    }
    if (rawPcm) break;
    const waitSec = 4 * (attempt + 1);
    console.log(`   🔁 Percobaan ulang ke-${attempt + 1} untuk Shot ${sentence.shot}, menunggu ${waitSec}s...`);
    await new Promise((r) => setTimeout(r, waitSec * 1000));
  }

  if (!rawPcm) {
    throw new Error(`Gagal sintesis audio Gemini TTS Puck untuk Shot ${sentence.shot}`);
  }

  const tempPcm = path.join(AUDIO_DIR, `.temp-shot-${sentence.shot}.pcm`);
  fs.writeFileSync(tempPcm, rawPcm);

  try {
    // Warm Juragan POV Mastering Filter Chain (1.0x natural speed - Warung Madura cadence)
    execFileSync(ffmpeg, [
      '-y',
      '-f', 's16le',
      '-ar', '24000',
      '-ac', '1',
      '-i', tempPcm,
      '-af',
      'volume=0.95,equalizer=f=180:width_type=o:width=1.5:g=2.2,equalizer=f=3200:width_type=o:width=1.2:g=1.2,highpass=f=65,lowpass=f=9500,afade=t=in:ss=0:d=0.015:curve=hsin',
      '-ar', '48000',
      '-ac', '2',
      wavPath,
    ]);

    const dur = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      wavPath,
    ]).toString().trim();
    const durSec = parseFloat(dur) || 3.8;
    console.log(`   [Shot ${String(sentence.shot).padStart(2, '0')}/14] ✅ Selesai (${durSec.toFixed(2)}s)`);
    return { wavPath, durationSec: durSec };
  } finally {
    if (fs.existsSync(tempPcm)) fs.unlinkSync(tempPcm);
  }
}

export async function run14AudioPipeline(forceResynthesize: boolean = false) {
  console.log('========================================================================');
  console.log('🎙️ [AUDIO PIPELINE 14-SHOTS] Gemini TTS Puck (1.0x Warung Madura Natural Pacing)');
  console.log('========================================================================\n');

  const shotResults: Array<{ shot: number; durationSec: number; wavPath: string }> = [];
  for (const shot of SHOTS_14) {
    const wavPath = path.join(AUDIO_DIR, `shot-${String(shot.shot).padStart(2, '0')}.wav`);
    if (!forceResynthesize && fs.existsSync(wavPath)) {
      const dur = parseFloat(
        execFileSync(ffprobe, [
          '-v', 'error',
          '-show_entries', 'format=duration',
          '-of', 'default=noprint_wrappers=1:nokey=1',
          wavPath,
        ]).toString().trim()
      ) || 3.8;
      console.log(`   [Shot ${String(shot.shot).padStart(2, '0')}/14] ♻️ Memakai audio Puck yang sudah ada (${dur.toFixed(2)}s)`);
      shotResults.push({ shot: shot.shot, durationSec: dur, wavPath });
    } else {
      const res = await synthesizeSentenceGeminiPuck(shot);
      shotResults.push({ shot: shot.shot, ...res });
      await new Promise((r) => setTimeout(r, 1000));
    }
  }

  // Calculate natural total duration
  const estimatedTotal = shotResults.reduce((acc, s) => acc + s.durationSec, 0);
  console.log(`\n📊 Estimasi Durasi Natural Puck VO: ${estimatedTotal.toFixed(2)}s (Target <= 60s)`);

  // Concat all 14 shots
  const concatList = path.join(AUDIO_DIR, 'concat-list.txt');
  const lines = shotResults.map((r) => `file '${path.resolve(r.wavPath)}'`).join('\n');
  fs.writeFileSync(concatList, lines);

  const voCleanConcat = path.join(AUDIO_DIR, 'vo-clean-concat.wav');
  execFileSync(ffmpeg, [
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', concatList,
    '-c', 'copy',
    voCleanConcat,
  ]);

  const rawTotalDuration = parseFloat(
    execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      voCleanConcat,
    ]).toString().trim()
  ) || 52.5;

  console.log(`\n📊 Total Durasi Bersih Voice Over (Puck): ${rawTotalDuration.toFixed(2)}s (Strictly <= 60s)`);

  // Mix with Lo-Fi BGM ducked at -22 dB
  const masterAudio = path.join(PUBLIC_DIR, 'kelontong-14shots-master-audio.mp3');
  console.log(`\n🎵 Menyatukan dengan BGM Lo-Fi ducked -22dB: ${masterAudio}...`);
  execFileSync(ffmpeg, [
    '-y',
    '-i', voCleanConcat,
    '-i', LOFI_BGM,
    '-filter_complex',
    `[1:a]aloop=loop=-1:size=2e+09,volume=0.08,afade=t=in:ss=0:d=1.0,afade=t=out:st=${(rawTotalDuration - 1.5).toFixed(2)}:d=1.5[bgm];` +
    `[0:a]volume=1.0[vo];` +
    `[vo][bgm]amix=inputs=2:duration=first:dropout_transition=2[out]`,
    '-map', '[out]',
    '-b:a', '192k',
    '-t', rawTotalDuration.toFixed(2),
    masterAudio,
  ]);

  // Compute precise shot timings & 2-word minimalist micro-pill captions
  let currentOffset = 0;
  const shotTimings = [];
  const allWords: CaptionWord[] = [];

  for (let i = 0; i < SHOTS_14.length; i++) {
    const shot = SHOTS_14[i];
    const dur = shotResults[i].durationSec;
    const shotStart = currentOffset;
    const shotEnd = currentOffset + dur;

    shotTimings.push({
      shot: shot.shot,
      id: shot.id,
      topic: shot.topic,
      text: shot.text,
      imageFile: shot.targetImage,
      sourceImage: shot.sourceImage,
      start: shotStart,
      end: shotEnd,
      duration: dur,
      hudCard: shot.hudCard,
    });

    // Distribute words with punctuation-aware weights
    const rawWords = shot.text.split(/\s+/).filter(Boolean);
    const weights = rawWords.map((w) => Math.max(2, w.length) + (/[.,;!?]/.test(w) ? 3 : 0));
    const totalW = weights.reduce((a, b) => a + b, 0);
    let wordCursor = shotStart;
    rawWords.forEach((w, widx) => {
      const wDur = (weights[widx] / totalW) * dur;
      const wStart = wordCursor;
      const wEnd = wordCursor + wDur;
      wordCursor = wEnd;
      allWords.push({
        word: w,
        start: parseFloat(wStart.toFixed(3)),
        end: parseFloat(wEnd.toFixed(3)),
      });
    });

    currentOffset = shotEnd;
  }

  // Exactly 2 words per phrase (Minimalist Micro-Pill like Image 2)
  const phrases = groupWordsIntoPhrases(allWords, 2);

  // Copy target keyframe images
  console.log('\n🖼️ Menyiapkan 14 Keyframes 1080x1920 Native Portrait...');
  for (const st of shotTimings) {
    const src = path.join(ROOT_DIR, st.sourceImage);
    const dest = path.join(RIGID_KEYFRAMES_DIR, st.imageFile);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
      console.log(`   ✅ Ready [Shot ${st.shot}]: ${st.imageFile}`);
    } else {
      console.warn(`   ⚠️ File source tidak ditemukan: ${src}`);
    }
  }

  const timingsJson = path.join(AUDIO_DIR, 'kelontong-14shots-timings.json');
  fs.writeFileSync(
    timingsJson,
    JSON.stringify(
      {
        projectId: PROJECT_ID,
        totalDuration: parseFloat(rawTotalDuration.toFixed(2)),
        shotTimings,
        phrases,
        audioFile: 'kelontong-14shots-master-audio.mp3',
      },
      null,
      2
    )
  );

  console.log(`\n✅ Metadata timing disimpan ke: ${timingsJson}`);
  console.log(`🎉 Audio & Keyframe Metadata Selesai! (Durasi Total: ${rawTotalDuration.toFixed(2)}s)`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  run14AudioPipeline().catch((err) => {
    console.error('Audio pipeline failed:', err);
    process.exit(1);
  });
}
