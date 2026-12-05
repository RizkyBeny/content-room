import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import dotenv from 'dotenv';
import dns from 'node:dns';

dns.setDefaultResultOrder('ipv4first');
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PROJECT_ID = 'cuan-chaos-cicilan-0-persen';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');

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

export interface ShotSpec {
  shot: number;
  segment: string;
  text: string;
  imageFile: string;
}

export const SHOTS: ShotSpec[] = [
  {
    shot: 1,
    segment: 'Hook',
    text: 'Katanya cicilan 0%, tapi pas dihitung total bayarnya kok tetap lebih mahal dari harga tunai?',
    imageFile: 'shot-01-hook-cicilan-0.jpg',
  },
  {
    shot: 2,
    segment: 'Simulasi Angka',
    text: 'Misal kamu checkout barang harga tiga juta dengan cicilan 0% selama dua belas bulan.',
    imageFile: 'shot-02-produk-3-juta.jpg',
  },
  {
    shot: 3,
    segment: 'Simulasi Angka',
    text: 'Secara hitungan kasar, cicilannya memang dua ratus lima puluh ribu per bulan.',
    imageFile: 'shot-03-kalkulator-250rb.jpg',
  },
  {
    shot: 4,
    segment: 'Bongkar Jebakan',
    text: 'Tapi coba cek baris kecil di rinciannya. Sering ada biaya layanan atau admin bulanan, misalnya tiga puluh ribu per bulan.',
    imageFile: 'shot-04-sorot-biaya-layanan.jpg',
  },
  {
    shot: 5,
    segment: 'Bongkar Jebakan',
    text: 'Dikali dua belas bulan, totalnya jadi tiga juta tiga ratus enam puluh ribu. Alias dua belas persen lebih mahal dari harga tunai.',
    imageFile: 'shot-05-total-3360rb.jpg',
  },
  {
    shot: 6,
    segment: 'Solusi Praktis',
    text: 'Biar gak kejebak, biasakan dua hal sebelum klik bayar: cek total tagihan akhir termasuk biaya admin,',
    imageFile: 'shot-06-checklist-1.jpg',
  },
  {
    shot: 7,
    segment: 'Solusi Praktis',
    text: 'dan bandingkan langsung dengan harga tunai.',
    imageFile: 'shot-07-checklist-2.jpg',
  },
  {
    shot: 8,
    segment: 'CTA',
    text: 'Save video ini biar gak boncos pas checkout tanggal gajian,',
    imageFile: 'shot-08-cta-save.jpg',
  },
  {
    shot: 9,
    segment: 'CTA',
    text: 'dan follow @cuan.chaos buat bedah fakta fintech lainnya.',
    imageFile: 'shot-09-cta-follow.jpg',
  },
];

async function synthesizeShot(shot: ShotSpec): Promise<{ wavPath: string; durationSec: number }> {
  const wavPath = path.join(AUDIO_DIR, `puck-shot-${shot.shot}.wav`);

  if (fs.existsSync(wavPath) && fs.statSync(wavPath).size > 10000) {
    const dur = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      wavPath,
    ]).toString().trim();
    console.log(`   [Puck VO ${shot.shot}/9] ✅ Cache (${dur}s)`);
    return { wavPath, durationSec: parseFloat(dur) || 4.0 };
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY belum diset di .env.local!');

  console.log(`   [Puck VO ${shot.shot}/9] 🎙️ Sintesis: "${shot.text.slice(0, 45)}..."`);
  const models = [
    'gemini-3.8-flash-tts',
    'gemini-3.8-flash-lite-tts',
    'gemini-3.1-flash-tts-preview',
    'gemini-2.5-flash-preview-tts',
  ];

  let rawPcm: Buffer | undefined;
  for (let attempt = 0; attempt < 3; attempt++) {
    for (const model of models) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: shot.text }] }],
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
          if (res.status === 429) await new Promise((r) => setTimeout(r, 2500));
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
    await new Promise((r) => setTimeout(r, 2000));
  }

  if (!rawPcm) throw new Error(`Gagal sintesis shot ${shot.shot}`);

  const rawPcmPath = path.join(AUDIO_DIR, `raw-${shot.shot}.pcm`);
  fs.writeFileSync(rawPcmPath, rawPcm);

  execFileSync(ffmpeg, [
    '-y',
    '-f', 's16le',
    '-ar', '24000',
    '-ac', '1',
    '-i', rawPcmPath,
    '-af',
    'equalizer=f=110:t=q:w=1.2:g=3.5,equalizer=f=3200:t=q:w=1.5:g=1.8,lowpass=f=7500,loudnorm=I=-16:TP=-1.0:LRA=10',
    '-ar', '48000',
    '-ac', '2',
    wavPath,
  ]);
  fs.unlinkSync(rawPcmPath);

  const dur = execFileSync(ffprobe, [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    wavPath,
  ]).toString().trim();

  return { wavPath, durationSec: parseFloat(dur) || 4.0 };
}

export async function runCuanChaosAudio() {
  console.log('========================================================================');
  console.log('🎙️ [@cuan.chaos] Sintesis 9 Shot Puck 1.0x Voiceover + 2-Word Captions');
  console.log('========================================================================\n');

  const results: Array<{ wavPath: string; durationSec: number }> = [];
  for (const s of SHOTS) {
    results.push(await synthesizeShot(s));
    await new Promise((r) => setTimeout(r, 300));
  }

  const shotTimings: any[] = [];
  let cursor = 0.12;
  results.forEach((r, idx) => {
    const s = SHOTS[idx];
    const start = Number(cursor.toFixed(2));
    const end = Number((cursor + r.durationSec).toFixed(2));
    shotTimings.push({
      shot: s.shot,
      segment: s.segment,
      text: s.text,
      imageFile: s.imageFile,
      start,
      end,
      duration: r.durationSec,
      wavPath: r.wavPath,
    });
    cursor = end + 0.2;
  });

  const totalDuration = Number(cursor.toFixed(2));

  // Silence & Concat
  const introWav = path.join(AUDIO_DIR, 'intro-120.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.12', introWav]);
  const gapWav = path.join(AUDIO_DIR, 'gap-200.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.20', gapWav]);

  const concatList: string[] = [`file '${introWav}'`];
  shotTimings.forEach((st, idx) => {
    concatList.push(`file '${st.wavPath}'`);
    if (idx < shotTimings.length - 1) concatList.push(`file '${gapWav}'`);
  });

  const concatTxt = path.join(AUDIO_DIR, 'concat.txt');
  fs.writeFileSync(concatTxt, concatList.join('\n'));

  const cleanVo = path.join(AUDIO_DIR, 'clean-vo.mp3');
  execFileSync(ffmpeg, ['-y', '-f', 'concat', '-safe', '0', '-i', concatTxt, '-c:a', 'libmp3lame', '-q:a', '2', cleanVo]);

  const bgmSource = path.join(ROOT_DIR, 'public', 'renders', 'minimarket-vs-warung-kelontong', 'audio-14shots', 'bgm-chillhop-lofi.mp3');
  const masterAudio = path.join(PUBLIC_DIR, 'master-audio.mp3');

  if (fs.existsSync(bgmSource)) {
    execFileSync(ffmpeg, [
      '-y',
      '-i', cleanVo,
      '-stream_loop', '-1',
      '-i', bgmSource,
      '-filter_complex',
      `[1:a]volume=0.08,atrim=0:${totalDuration}[bgm];[0:a]volume=1.0[vo];[vo][bgm]amix=inputs=2:duration=first:dropout_transition=2,volume=1.15[out]`,
      '-map', '[out]',
      '-c:a', 'libmp3lame',
      '-b:a', '192k',
      masterAudio,
    ]);
  } else {
    fs.copyFileSync(cleanVo, masterAudio);
  }

  // Word-level timing + Strictly 2-word phrases (Image 2 Minimalist Pill)
  const allWords: any[] = [];
  shotTimings.forEach((st) => {
    const rawWords = st.text.trim().split(/\s+/);
    const weights = rawWords.map((w: string) => Math.max(2, w.length) + (/[.,;!?%]/.test(w) ? 3 : 0));
    const totalW = weights.reduce((a: number, b: number) => a + b, 0);
    let wCursor = st.start;
    rawWords.forEach((w: string, idx: number) => {
      const wDur = (weights[idx] / totalW) * st.duration;
      allWords.push({
        word: w,
        start: parseFloat(wCursor.toFixed(3)),
        end: parseFloat((wCursor + wDur).toFixed(3)),
      });
      wCursor += wDur;
    });
  });

  const phrases: any[] = [];
  for (let i = 0; i < allWords.length; i += 2) {
    const chunk = allWords.slice(i, i + 2);
    phrases.push({
      id: Math.floor(i / 2),
      start: chunk[0].start,
      end: chunk[chunk.length - 1].end,
      text: chunk.map((c) => c.word).join(' '),
      words: chunk,
    });
  }

  const timingsJson = path.join(AUDIO_DIR, 'timings.json');
  fs.writeFileSync(timingsJson, JSON.stringify({ projectId: PROJECT_ID, totalDuration, shotTimings, phrases }, null, 2));

  console.log(`\n✅ Audio Master & Timings siap! Durasi Total: ${totalDuration}s | Phrases: ${phrases.length}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runCuanChaosAudio().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
