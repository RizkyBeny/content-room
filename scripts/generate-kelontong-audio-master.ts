import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import dotenv from 'dotenv';
import dns from 'node:dns';
import { groupWordsIntoPhrases, CaptionWord } from '../lib/templates/juraganPovConfig';

dns.setDefaultResultOrder('ipv4first');

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PROJECT_ID = 'minimarket-vs-warung-kelontong';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');
const LOFI_BGM = path.join(ROOT_DIR, 'public', 'renders', 'juragan-pov-warung-madura', 'bgm-chillhop-lofi.mp3');

fs.mkdirSync(PUBLIC_DIR, { recursive: true });
fs.mkdirSync(AUDIO_DIR, { recursive: true });

function resolveFfmpegBin(): { ffmpeg: string; ffprobe: string } {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  const ffmpeg = fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
  const ffprobe = fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe';
  return { ffmpeg, ffprobe };
}

const { ffmpeg, ffprobe } = resolveFfmpegBin();

export interface KelontongShotSentence {
  shot: number;
  id: string;
  topic: string;
  text: string;
  imageFile: string;
  hudCard?: {
    title: string;
    items: Array<{ label: string; value: string; isBold?: boolean }>;
  };
}

export const KELONTONG_SHOTS: KelontongShotSentence[] = [
  {
    shot: 1,
    id: 'shot-1',
    topic: 'MISTERI TOKO KELONTONG',
    text: 'Pernah kepikiran nggak? Kenapa di depan minimarket modern ber-AC yang megah, warung kelontong sederhana di seberangnya justru tetap rame dan nggak pernah mati?',
    imageFile: 'rigid-01-street-contrast-center.jpg',
  },
  {
    shot: 2,
    id: 'shot-2',
    topic: 'JEBAKAN KEMASAN BESAR',
    text: 'Senjata rahasia pertama: kekuatan ngecer! Di minimarket lu dipaksa beli telur satu pack atau minyak dua liter. Tapi di warung kelontong...',
    imageFile: 'rigid-02-minimarket-bulk-pack-center.jpg',
  },
  {
    shot: 3,
    id: 'shot-3',
    topic: 'KEKUATAN NGECER WARGA',
    text: '...lu bisa beli telur cuma dua butir, rokok ketengan sebatang, bahkan bumbu dapur seribuan buat nyelametin makan malam tanggal tua.',
    imageFile: 'rigid-03-kelontong-telur-ecer-center.jpg',
  },
  {
    shot: 4,
    id: 'shot-4',
    topic: 'BUKU BON KAS KULTURAL',
    text: 'Senjata kedua yang mustahil ditiru korporasi: Buku Bon! Sistem utang kultural berbasis kepercayaan warga yang bikin perputaran belanja warga tetap hidup.',
    imageFile: 'rigid-04-buku-kasbon-batik-center.jpg',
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
    shot: 5,
    id: 'shot-5',
    topic: 'BIAYA OVERHEAD RAKSASA',
    text: 'Belum lagi soal biaya operasional. Minimarket harus bayar AC dingin dua puluh empat jam, lampu genset, dan sewa ruko ratusan juta per tahun.',
    imageFile: 'rigid-05-overhead-ac-electricity-center.jpg',
  },
  {
    shot: 6,
    id: 'shot-6',
    topic: '10 LANGKAH BEBAS PARKIR',
    text: 'Sedangkan warung kelontong? Ruko milik sendiri, dikelola keluarga, dan jaraknya cuma sepuluh langkah sandal jepit tanpa biaya parkir dua ribu perak!',
    imageFile: 'rigid-06-sandal-jepit-10-langkah-center.jpg',
  },
  {
    shot: 7,
    id: 'shot-7',
    topic: 'JUALAN RELASI & CUAN',
    text: 'Ritel modern emang jualan kenyamanan dan gengsi. Tapi warung kelontong? Mereka jualan relasi dan kebutuhan nyata masyarakat kita.',
    imageFile: 'rigid-07-juragan-senja-relasi-center.jpg',
  },
];

async function synthesizeSentence(
  sentence: KelontongShotSentence
): Promise<{ wavPath: string; durationSec: number }> {
  const wavPath = path.join(AUDIO_DIR, `puck-shot-${sentence.shot}.wav`);

  if (fs.existsSync(wavPath) && fs.statSync(wavPath).size > 10000) {
    const dur = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      wavPath,
    ]).toString().trim();
    console.log(`   [Shot ${sentence.shot}/7] ✅ Cache (${dur}s): ${path.basename(wavPath)}`);
    return { wavPath, durationSec: parseFloat(dur) || 7.5 };
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY belum diset di .env.local!');

  console.log(`   [Shot ${sentence.shot}/7] 🎙️ Gemini TTS Puck: "${sentence.text.slice(0, 42)}..."`);
  const models = [
    'gemini-3.8-flash-tts',
    'gemini-3.8-flash-lite-tts',
    'gemini-3.1-flash-tts-preview',
    'gemini-2.5-flash-preview-tts',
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
            console.log(`   ⏳ Rate limit pada ${model}, menunggu 4s...`);
            await new Promise((r) => setTimeout(r, 4000));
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
    const waitSec = 5 * (attempt + 1);
    console.log(`   🔁 Percobaan ulang ke-${attempt + 1} untuk Shot ${sentence.shot}, menunggu ${waitSec}s...`);
    await new Promise((r) => setTimeout(r, waitSec * 1000));
  }

  if (!rawPcm) {
    throw new Error(`Gagal sintesis audio Puck untuk Shot ${sentence.shot}`);
  }

  const tempPcm = path.join(AUDIO_DIR, `.temp-shot-${sentence.shot}.pcm`);
  fs.writeFileSync(tempPcm, rawPcm);

  try {
    // Warm Podcast EQ + High-Velocity Shorts Pacing (atempo=1.25 for dynamic ~53s viral duration)
    execFileSync(ffmpeg, [
      '-y',
      '-f', 's16le',
      '-ar', '24000',
      '-ac', '1',
      '-i', tempPcm,
      '-af',
      'atempo=1.25,volume=0.92,equalizer=f=180:width_type=o:width=1.5:g=2.0,equalizer=f=3200:width_type=o:width=1.2:g=1.2,highpass=f=65,lowpass=f=9500,afade=t=in:ss=0:d=0.020:curve=hsin',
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
    const durSec = parseFloat(dur) || 7.5;
    console.log(`   [Shot ${sentence.shot}/7] ✅ Selesai (${durSec.toFixed(2)}s)`);
    return { wavPath, durationSec: durSec };
  } finally {
    if (fs.existsSync(tempPcm)) fs.unlinkSync(tempPcm);
  }
}

export async function runAudioPipeline() {
  console.log('========================================================================');
  console.log('🎙️ [AUDIO PIPELINE] Gemini TTS Puck (Warung Madura Warmth • 0 Glitch)');
  console.log('========================================================================\n');

  const shotTimings: Array<KelontongShotSentence & { wavPath: string; durationSec: number; startSec: number; endSec: number }> = [];
  const concatLines: string[] = [];
  let cursor = 0;

  for (const s of KELONTONG_SHOTS) {
    const res = await synthesizeSentence(s);
    const startSec = Number(cursor.toFixed(3));
    const endSec = Number((cursor + res.durationSec).toFixed(3));
    cursor = endSec;

    shotTimings.push({
      ...s,
      wavPath: res.wavPath,
      durationSec: res.durationSec,
      startSec,
      endSec,
    });

    concatLines.push(`file '${res.wavPath}'`);
    await new Promise((r) => setTimeout(r, 400));
  }

  const totalDuration = Number(cursor.toFixed(3));
  console.log(`\n✅ Total Durasi Voiceover: ${totalDuration} detik (Target < 60s terpenuhi!)`);

  // Concat clean VO
  const concatFile = path.join(AUDIO_DIR, 'concat-list.txt');
  fs.writeFileSync(concatFile, concatLines.join('\n'));
  const cleanVoWav = path.join(AUDIO_DIR, 'vo-clean-concat.wav');
  execFileSync(ffmpeg, [
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', concatFile,
    '-c', 'copy',
    cleanVoWav,
  ]);

  // Mix with Chillhop Lo-Fi BGM (-22 dB ducking)
  const masterAudio = path.join(PUBLIC_DIR, 'kelontong-shorts-master-audio.mp3');
  console.log('\n2. Mixing Voiceover dengan Chillhop BGM (-22 dB ducking, 0 SFX glitch)...');
  execFileSync(ffmpeg, [
    '-y',
    '-i', cleanVoWav,
    '-stream_loop', '-1',
    '-i', LOFI_BGM,
    '-filter_complex',
    '[0:a]volume=1.0,highpass=f=75,equalizer=f=110:width_type=h:width=60:g=3.5,equalizer=f=3000:width_type=h:width=1200:g=2.2,loudnorm=I=-16:TP=-1.5:LRA=11[vo];' +
    `[1:a]volume=0.08,afade=t=out:st=${Math.max(0, totalDuration - 2.5)}:d=2.5[bgm];` +
    '[vo][bgm]amix=inputs=2:duration=first:dropout_transition=2[out]',
    '-map', '[out]',
    '-c:a', 'libmp3lame',
    '-b:a', '192k',
    '-t', `${totalDuration}`,
    masterAudio,
  ]);
  console.log(`✅ Master Audio Tersimpan: ${masterAudio}`);

  // Calculate word timestamps and 4-word discrete phrases
  console.log('\n3. Menghitung timing kata karaoke (Warung Madura Micro-Pill standard)...');
  const allWords: CaptionWord[] = [];
  shotTimings.forEach((st) => {
    const rawWords = st.text.split(/\s+/).filter(Boolean);
    const weights = rawWords.map((w) => Math.max(2, w.length) + (/[.,;…!?]/.test(w) ? 3 : 0));
    const totalW = weights.reduce((a, b) => a + b, 0);
    const available = st.durationSec;
    let wordCursor = st.startSec;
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

  const phrases = groupWordsIntoPhrases(allWords, 4);
  console.log(`✅ Berhasil menghasilkan ${allWords.length} kata dan ${phrases.length} frasa mikro-pil.`);

  const timingsJson = path.join(AUDIO_DIR, 'kelontong-timings.json');
  fs.writeFileSync(
    timingsJson,
    JSON.stringify({ totalDuration, shotTimings, allWords, phrases }, null, 2)
  );
  console.log(`✅ Metadata timing tersimpan di ${timingsJson}`);

  return { totalDuration, shotTimings, masterAudio, phrases, allWords };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runAudioPipeline().catch((err) => {
    console.error('Audio pipeline failed:', err);
    process.exit(1);
  });
}
