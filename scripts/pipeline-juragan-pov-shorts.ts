import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import dotenv from 'dotenv';
import dns from 'node:dns';
import { groupWordsIntoPhrases, CaptionWord } from '../lib/orchestrator/audio/noirAudioPipeline';
import { generateJuraganPovHyperframesHtml, OverlayWidget } from '../lib/orchestrator/video/juraganPovTemplate';
import { renderHyperframes } from '../lib/hyperframes/renderEngine';

dns.setDefaultResultOrder('ipv4first');
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const ROOT_DIR = process.cwd();
const BASE_PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', 'juragan-pov-shorts');
const SOURCE_KEYFRAMES = path.join(ROOT_DIR, 'public', 'renders', 'juragan-pov-shorts', 'keyframes');
const LOFI_BGM = path.join(ROOT_DIR, 'public', 'renders', 'juragan-pov-warung-madura', 'bgm-chillhop-lofi.mp3');
const ARTIFACTS_DIR = '/Users/beny/.gemini/antigravity/brain/c1f4eeab-ead0-4e16-959d-7cc9f8cd8dd2';

function resolveFfmpegBin(): { ffmpeg: string; ffprobe: string } {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  const ffmpeg = fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
  const ffprobe = fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe';
  return { ffmpeg, ffprobe };
}
const { ffmpeg, ffprobe } = resolveFfmpegBin();

interface ShortDef {
  id: string;
  folderName: string;
  title: string;
  ytTitle: string;
  description: string;
  sentences: Array<{
    shot: number;
    text: string;
    topKeyword: string;
    imageFile: string;
  }>;
  widgets?: OverlayWidget[];
}

const SHORTS: ShortDef[] = [
  // -------------------------------------------------------------
  // SHORT 1: The Cold Open & Pos Modal 50 Juta
  // -------------------------------------------------------------
  {
    id: 'juragan-pov-short-1',
    folderName: 'short-1',
    title: 'POV: Modal 50 Juta Buka Warung Madura vs DP Mobil Bekas',
    ytTitle: 'POV: Modal 50 Juta Buka Warung Madura vs DP Mobil Bekas #Shorts',
    description: `Punya tabungan pesangon 50 juta dan disuruh beli mobil bekas biar kelihatan mapan? Mending nekat buka warung 24 jam tepat di depan minimarket modern ber-AC!

Ini rincian pengeluaran modal 50 juta asli, dispenser bensin umpan magnet, dan alasan kenapa warung rakyat gak pernah takut sama minimarket konglomerat.

#JuraganPOV #WarungMadura #SimulasiBisnis #EkonomiRakyat #Konglo #Shorts`,
    sentences: [
      {
        shot: 1,
        text: 'Punya pesangon lima puluh juta, teman kantor lu sibuk nyuruh lu DP mobil bekas biar kelihatan mapan. Tapi di kepala lu ada rencana gila: lu sewa kios kayu sempit tepat sepuluh meter di depan minimarket modern ber-AC.',
        topKeyword: 'MODAL PESANGON 50 JUTA',
        imageFile: 'short1-shot1-pesangon-envelope.jpg',
      },
      {
        shot: 2,
        text: 'Delapan belas juta melayang buat sewa kios setahun. Tujuh setengah juta buat dispenser Pertamini mini. Kulkas showcase bekas dua koma dua juta, rak kayu rakit sendiri, dan sisa lima belas juta buat belanja stok sembako.',
        topKeyword: 'BEDAH POS MODAL AWAL',
        imageFile: 'short1-shot2-kiosk-renovation.jpg',
      },
      {
        shot: 3,
        text: 'Satu keluarga ngetawain lu karena nekat bersaing sama minimarket modal triliunan. Tapi mereka lupa satu hal: dispenser bensin di pinggir jalan ini adalah umpan magnet yang bikin ratusan pemotor wajib berhenti di lapak lu!',
        topKeyword: 'DISPENSER BENSIN UMPAN TRAFFIC',
        imageFile: 'short1-shot3-pertamini-daylight.jpg',
      },
    ],
    widgets: [],
  },

  // -------------------------------------------------------------
  // SHORT 2: Rahasia Cuan Rokok Ketengan (Margin 40%)
  // -------------------------------------------------------------
  {
    id: 'juragan-pov-short-2',
    folderName: 'short-2',
    title: 'Rahasia Cuan Rokok Ketengan Warung Madura (Margin 40%)',
    ytTitle: 'Bongkar Margin 40% Rokok Ketengan Warung Madura #Shorts',
    description: `Kenapa Warung Madura berani buka tepat di depan minimarket modern yang modalnya triliunan? 

Bongkar rahasia kulakan subuh jam 4 di pasar induk, hukum besi ritel jalanan Cak Rasyid, dan kenapa korek api gas tali rafia menghasilkan margin 40% yang gak bisa disaingi minimarket!

#JuraganPOV #WarungMadura #RahasiaBisnis #IdeBisnis #EkonomiRakyat #Konglo #Shorts`,
    sentences: [
      {
        shot: 1,
        text: 'Kenapa Warung Madura berani buka tepat di depan minimarket modern yang punya modal triliunan? Jawabannya ada di pasar induk jam empat subuh.',
        topKeyword: 'PASAR INDUK JAM 4 SUBUH',
        imageFile: 'short2-shot1-pasar-induk.jpg',
      },
      {
        shot: 2,
        text: 'Cak Rasyid, agen distributor sembako membongkar hukum jalanan: rokok satu bungkus itu untungnya tipis sekali, cuma seribu sampai dua ribu per bungkus.',
        topKeyword: 'HUKUM BESI RITEL JALANAN',
        imageFile: 'short2-shot2-cak-rasyid.jpg',
      },
      {
        shot: 3,
        text: 'Tapi kalau lu buka bungkusnya, lalu lu jual secara ketengan dua batang plus sediakan korek api gas di tali rafia... margin keuntungan lu melonjak sampai empat puluh persen!',
        topKeyword: 'RAHASIA CUAN KETENGAN 40%',
        imageFile: 'short2-shot3-loose-cigarette.jpg',
      },
      {
        shot: 4,
        text: 'Minimarket modern gak akan pernah sudi jual rokok ketengan atau minyak goreng seperempat kilo. Di situlah warung lu hadir memonopoli recehan rakyat kecil yang gak dilirik konglomerat!',
        topKeyword: 'MONOPOLI RECEHAN WARGA',
        imageFile: 'short2-shot4-small-groceries.jpg',
      },
    ],
    widgets: [],
  },

  // -------------------------------------------------------------
  // SHORT 3: Monopoli Jam 2 Malam & Cuan Bersih 5,9 Juta
  // -------------------------------------------------------------
  {
    id: 'juragan-pov-short-3',
    folderName: 'short-3',
    title: 'Monopoli Jam 2 Malam & Cuan Bersih 5,9 Juta Tanpa Utang',
    ytTitle: 'Monopoli Jam 2 Malam: Cuan Bersih 5,9 Juta Warung Madura #Shorts',
    description: `Saat rolling door minimarket seberang jalan ditutup jam 10 malam, seluruh panggung ekonomi malam jadi milik warung lu!

Bongkar sistem shift 24 jam keluarga estafet, tidur bergantian di kasur busa lipat, dan berapa laba bersih riil yang masuk kantong setiap bulan tanpa utang bank sepeser pun.

#JuraganPOV #WarungMadura #SimulasiBisnis #UMKMIndonesia #CuanBisnis #Konglo #Shorts`,
    sentences: [
      {
        shot: 1,
        text: 'Tepat jam sepuluh malam... lampu neon minimarket modern di seberang jalan dipadamkan. Pintu kaca dikunci rapat, dan rolling door besi ditutup. Dan saat itulah, seluruh panggung ekonomi malam jadi milik warung lu.',
        topKeyword: 'SAAT MINIMARKET TUTUP JAM 22',
        imageFile: 'short3-shot1-indomaret-closed.jpg',
      },
      {
        shot: 2,
        text: 'Bermodalkan sistem shift estafet dua puluh empat jam bareng sepupu, warung lu jadi penyelamat buat sopir ambulans, ojek online yang kedinginan, dan warga yang butuh tabung gas jam satu pagi.',
        topKeyword: 'SISTEM SHIFT ESTAFET 24 JAM',
        imageFile: 'short3-shot2-night-shift.jpg',
      },
      {
        shot: 3,
        text: 'Hasilnya? Dari omzet delapan puluh empat juta sebulan, setelah dipotong belanjaan, listrik, dan bagi hasil Hasan yang sangat layak... laba bersih yang masuk kantong lu stabil di angka lima koma sembilan juta per bulan tanpa utang bank.',
        topKeyword: 'LABA BERSIH 5,9 JUTA/BULAN',
        imageFile: 'short3-shot3-counting-cash.jpg',
      },
      {
        shot: 4,
        text: 'Bisnis terbaik bukan yang terlihat paling mewah di media sosial, tapi yang perputaran uang kasnya sehat dan dijalankan tekun tanpa rasa gengsi!',
        topKeyword: 'BISNIS NYATA TANPA GENGSI',
        imageFile: 'short3-shot4-success-smile.jpg',
      },
    ],
    widgets: [],
  },
];

// Synthesize Voiceover with Gemini TTS "Puck" + Zero-Crossing Micro-Fade (No Clicks!)
async function synthesizePuckSentence(text: string, outWavPath: string): Promise<number> {
  if (fs.existsSync(outWavPath) && fs.statSync(outWavPath).size > 10000) {
    const dur = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      outWavPath,
    ]).toString().trim();
    return parseFloat(dur) || 8.0;
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY belum diset!');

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
                prebuiltVoiceConfig: { voiceName: 'Puck' },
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

  if (!rawPcm) throw new Error('Gagal sintesis audio Puck');

  const tempPcm = outWavPath + '.pcm';
  fs.writeFileSync(tempPcm, rawPcm);

  try {
    // Warm Podcast EQ + Zero-Crossing Micro-Fade de-clicking:
    execFileSync(ffmpeg, [
      '-y',
      '-f', 's16le',
      '-ar', '24000',
      '-ac', '1',
      '-i', tempPcm,
      '-af', 'volume=0.92,equalizer=f=180:width_type=o:width=1.5:g=2.0,equalizer=f=3200:width_type=o:width=1.2:g=1.2,highpass=f=65,lowpass=f=9500,afade=t=in:ss=0:d=0.020:curve=hsin',
      '-ar', '48000',
      '-ac', '2',
      outWavPath,
    ]);

    const dur = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      outWavPath,
    ]).toString().trim();
    const durSec = parseFloat(dur) || 8.0;

    // Apply tail micro-fade
    const fadeOutSt = Math.max(0, durSec - 0.025);
    const tempFade = outWavPath + '.fade.wav';
    execFileSync(ffmpeg, [
      '-y',
      '-i', outWavPath,
      '-af', `afade=t=out:st=${fadeOutSt.toFixed(3)}:d=0.025:curve=hsin`,
      tempFade,
    ]);
    fs.renameSync(tempFade, outWavPath);

    return durSec;
  } finally {
    if (fs.existsSync(tempPcm)) fs.unlinkSync(tempPcm);
  }
}

async function produceSingleShort(short: ShortDef): Promise<{
  shortId: string;
  videoPath: string;
  durationSec: number;
  previewPath: string;
}> {
  console.log(`\n========================================================================`);
  console.log(`🎬 PRODUKSI ${short.id.toUpperCase()}: "${short.title}"`);
  console.log(`========================================================================`);

  const publicShortDir = path.join(BASE_PUBLIC_DIR, short.folderName);
  const audioDir = path.join(publicShortDir, 'audio');
  const hfWorkspace = path.join(ROOT_DIR, 'hyperframes-workspace', short.id);
  const hfAssets = path.join(hfWorkspace, 'assets');

  fs.mkdirSync(publicShortDir, { recursive: true });
  fs.mkdirSync(audioDir, { recursive: true });
  fs.mkdirSync(hfAssets, { recursive: true });

  // 1. Synthesize Audio Sentences
  console.log('1. Mensintesis kalimat VO Puck secara concurrent...');
  const sentenceTimings: Array<{
    shot: number;
    text: string;
    topKeyword: string;
    wavPath: string;
    durationSec: number;
    start: number;
    end: number;
    imageFile: string;
  }> = [];

  const wavResults = await Promise.all(
    short.sentences.map((s, idx) => {
      const wav = path.join(audioDir, `puck-sent-${idx + 1}.wav`);
      return synthesizePuckSentence(s.text, wav).then((dur) => ({ wav, dur }));
    })
  );

  let cursor = 0.08;
  for (let i = 0; i < short.sentences.length; i++) {
    const s = short.sentences[i];
    const { wav, dur } = wavResults[i];
    const start = Number(cursor.toFixed(2));
    const end = Number((cursor + dur).toFixed(2));
    sentenceTimings.push({
      shot: s.shot,
      text: s.text,
      topKeyword: s.topKeyword,
      wavPath: wav,
      durationSec: dur,
      start,
      end,
      imageFile: s.imageFile,
    });
    cursor = end + 0.35; // 350ms natural pause
  }

  // 2. Concatenate and Mix with Lo-Fi BGM
  const introSilence = path.join(audioDir, 'intro-silence.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.08', introSilence]);

  const silence350 = path.join(audioDir, 'silence.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.35', silence350]);

  const concatList: string[] = [`file '${introSilence}'`];
  sentenceTimings.forEach((st, idx) => {
    concatList.push(`file '${st.wavPath}'`);
    if (idx < sentenceTimings.length - 1) {
      concatList.push(`file '${silence350}'`);
    }
  });

  const concatTxt = path.join(audioDir, 'concat.txt');
  fs.writeFileSync(concatTxt, concatList.join('\n'));

  const cleanVo = path.join(audioDir, 'clean-vo.mp3');
  execFileSync(ffmpeg, [
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', concatTxt,
    '-c:a', 'libmp3lame',
    '-b:a', '192k',
    cleanVo,
  ]);

  const totalDuration = parseFloat(
    execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      cleanVo,
    ]).toString().trim()
  );

  console.log(`   ✅ Audio VO selesai: ${totalDuration.toFixed(2)} detik`);

  // Master Audio mixing (Lo-Fi Piano bed, Volume 0.10, 0 SFX, 0 glitch)
  const masterAudio = path.join(publicShortDir, 'master-audio.mp3');
  execFileSync(ffmpeg, [
    '-y',
    '-i', cleanVo,
    '-stream_loop', '-1',
    '-i', LOFI_BGM,
    '-filter_complex', `[0:a]volume=1.0[vo];[1:a]volume=0.10,afade=t=in:ss=0:d=1.0,afade=t=out:st=${Math.max(0, totalDuration - 2.0).toFixed(1)}:d=2.0[bgm];[vo][bgm]amix=inputs=2:duration=first:dropout_transition=2[out]`,
    '-map', '[out]',
    '-t', `${totalDuration.toFixed(2)}`,
    '-c:a', 'libmp3lame',
    '-b:a', '192k',
    masterAudio,
  ]);
  console.log(`   ✅ Master Audio siap: ${masterAudio}`);

  // 3. Prepare Visual Beats & Copy Assets to HF
  console.log('2. Menyiapkan visual assets (9:16 Portrait)...');
  const shotImages: Array<{ shot: number; imagePath: string }> = [];
  const shotTimings: Array<{
    shot: number;
    startSec: number;
    endSec: number;
    durationSec: number;
    imageFile: string;
  }> = [];

  const coverDuration = 1.0;
  for (let idx = 0; idx < sentenceTimings.length; idx++) {
    const st = sentenceTimings[idx];
    const isFirst = idx === 0;
    const isLast = idx === sentenceTimings.length - 1;

    const bStart = isFirst ? coverDuration : st.start;
    const bEnd = isLast ? totalDuration : sentenceTimings[idx + 1].start;
    const bDur = Number((bEnd - bStart).toFixed(2));

    const assetName = `beat-${String(idx + 1).padStart(2, '0')}.jpg`;
    const srcImg = path.join(SOURCE_KEYFRAMES, st.imageFile);
    const destPub = path.join(publicShortDir, assetName);
    const destHf = path.join(hfAssets, assetName);

    if (fs.existsSync(srcImg)) {
      fs.copyFileSync(srcImg, destPub);
      fs.copyFileSync(srcImg, destHf);
    } else {
      const fallbackSrc = path.join(SOURCE_KEYFRAMES, 'cover-shot-00.jpg');
      fs.copyFileSync(fallbackSrc, destPub);
      fs.copyFileSync(fallbackSrc, destHf);
    }

    shotImages.push({ shot: idx + 1, imagePath: destPub });
    shotTimings.push({
      shot: idx + 1,
      startSec: bStart,
      endSec: bEnd,
      durationSec: bDur,
      imageFile: assetName,
    });
  }

  // 4. Calculate Subtitle Phrases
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

  // 5. Keywords
  const topKeywords: Array<{ id: string; text: string; start: number; end: number }> = [];
  sentenceTimings.forEach((st, sidx) => {
    topKeywords.push({
      id: `s-${sidx + 1}`,
      text: st.topKeyword,
      start: Number((st.start + 0.1).toFixed(2)),
      end: Number((Math.min(st.end, st.start + 3.8)).toFixed(2)),
    });
  });

  // 6. Generate HyperFrames HTML (9:16 Portrait - Clean Mode: Opsi 2 Micro-Pill, Zero Ornaments)
  console.log('3. Mengompilasi HyperFrames HTML (1080x1920 @ 30fps - Clean Mode)...');
  const coverSrc = path.join(SOURCE_KEYFRAMES, short.sentences[0].imageFile);
  const coverHf = path.join(hfAssets, 'cover-shot-00.jpg');
  if (fs.existsSync(coverSrc)) fs.copyFileSync(coverSrc, coverHf);

  generateJuraganPovHyperframesHtml({
    jobId: short.id,
    title: short.title,
    aspectRatio: '9:16',
    totalDurationSec: totalDuration,
    coverImagePath: coverSrc,
    shotImages,
    shotTimings,
    phrases: discretePhrases,
    topKeywords: [],
    widgets: [],
    cleanMode: true,
    outputDir: hfWorkspace,
  });

  // 7. Render Video via HyperFrames
  console.log(`4. Me-render Video via HyperFrames Engine (${totalDuration.toFixed(1)}s, 9:16 vertical)...`);
  const tempVideo = path.join(publicShortDir, 'temp-visual.mp4');
  const finalVideo = path.join(publicShortDir, `${short.id}-final.mp4`);

  const tStart = Date.now();
  await renderHyperframes({
    projectDir: hfWorkspace,
    outputPath: tempVideo,
    fps: 30,
    onProgress: (p) => process.stdout.write(p),
  });
  console.log(`\n   ✅ Visual render selesai dalam ${((Date.now() - tStart) / 1000).toFixed(1)}s`);

  // 8. Multiplex Audio
  console.log('5. Multiplexing Audio Master Track...');
  execFileSync(ffmpeg, [
    '-y',
    '-i', tempVideo,
    '-i', masterAudio,
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    finalVideo,
  ]);
  if (fs.existsSync(tempVideo)) fs.unlinkSync(tempVideo);

  console.log(`   ✅ Master Video 9:16 Siap: ${finalVideo}`);

  // 9. Extract Snapshot
  const previewImg = path.join(publicShortDir, 'preview-vertical.jpg');
  execFileSync(ffmpeg, [
    '-y',
    '-ss', `${Math.min(22.0, totalDuration / 2).toFixed(1)}`,
    '-i', finalVideo,
    '-vframes', '1',
    '-q:v', '2',
    previewImg,
  ]);

  // Copy snapshot to artifacts dir
  const artSnap = path.join(ARTIFACTS_DIR, `short-preview-${short.folderName}.jpg`);
  fs.copyFileSync(previewImg, artSnap);

  return {
    shortId: short.id,
    videoPath: finalVideo,
    durationSec: totalDuration,
    previewPath: previewImg,
  };
}

async function main() {
  console.log('========================================================================');
  console.log('  📱 JURAGAN POV: BATCH PRODUCE 3 YOUTUBE SHORTS (9:16 VERTICAL)');
  console.log('     (Gemini TTS Puck • Lo-Fi Lounge BGM • 0 SFX • 0 Glitch • HyperFrames)');
  console.log('========================================================================\n');

  const results = [];
  for (const short of SHORTS) {
    const res = await produceSingleShort(short);
    results.push(res);
  }

  // Generate Review Portal for all 3 Shorts
  console.log('\n========================================================================');
  console.log('📋 Menyusun Master Portal Review 3 YouTube Shorts...');
  const portalHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>JURAGAN POV — 3 YouTube Shorts (9:16 Vertical)</title>
  <style>
    :root {
      --bg: #0A0D14;
      --card: #141822;
      --border: #222938;
      --gold: #FFB800;
      --green: #10B981;
      --text: #F8FAFC;
      --muted: #94A3B8;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      padding: 30px 20px;
    }
    .container { max-width: 1200px; margin: 0 auto; }
    .header { text-align: center; margin-bottom: 35px; }
    .badge {
      display: inline-block;
      padding: 6px 14px;
      background: rgba(255, 184, 0, 0.15);
      color: var(--gold);
      border: 1px solid var(--gold);
      border-radius: 20px;
      font-weight: 700;
      font-size: 11px;
      letter-spacing: 2px;
      text-transform: uppercase;
      margin-bottom: 10px;
    }
    h1 { margin: 0 0 8px; font-size: 30px; font-weight: 900; }
    p { color: var(--muted); margin: 0; font-size: 15px; }

    .shorts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
      gap: 28px;
      margin-top: 25px;
    }
    .short-card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 20px;
      display: flex;
      flex-direction: column;
    }
    .video-wrapper {
      position: relative;
      width: 100%;
      aspect-ratio: 9/16;
      border-radius: 12px;
      overflow: hidden;
      background: #000;
      margin-bottom: 16px;
      border: 1px solid var(--border);
    }
    video {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .short-meta h3 {
      margin: 0 0 6px;
      font-size: 17px;
      font-weight: 800;
      line-height: 1.35;
    }
    .short-meta .duration {
      font-size: 12px;
      color: var(--gold);
      font-weight: 700;
      margin-bottom: 12px;
    }
    .copy-box {
      background: #0D1017;
      border: 1px solid #1E2533;
      border-radius: 8px;
      padding: 12px;
      font-size: 12px;
      line-height: 1.5;
      color: var(--muted);
      position: relative;
      margin-bottom: 12px;
      max-height: 160px;
      overflow-y: auto;
    }
    .copy-btn {
      position: absolute;
      top: 8px;
      right: 8px;
      background: var(--gold);
      color: #000;
      border: none;
      padding: 4px 10px;
      border-radius: 4px;
      cursor: pointer;
      font-weight: 700;
      font-size: 10px;
    }
    .btn-download {
      display: block;
      text-align: center;
      padding: 10px 16px;
      background: var(--gold);
      color: #000;
      text-decoration: none;
      font-weight: 700;
      font-size: 12px;
      border-radius: 8px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-top: auto;
    }
    .btn-download:hover { background: #FFE072; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <span class="badge">JURAGAN POV • YOUTUBE SHORTS KIT</span>
      <h1>3 YouTube Shorts (Format 9:16 Vertical)</h1>
      <p>1080x1920 @ 30fps • Narasi Santai Puck • Lo-Fi Piano BGM • 0 SFX • 0 Glitch • Safe-Zone Optimized</p>
    </div>

    <div class="shorts-grid">
      ${SHORTS.map((s, idx) => {
        const res = results[idx];
        return `
      <div class="short-card">
        <div class="video-wrapper">
          <video controls playsinline preload="metadata">
            <source src="./${s.folderName}/${s.id}-final.mp4" type="video/mp4">
          </video>
        </div>
        <div class="short-meta">
          <div class="duration">⏱️ Durasi: ${res.durationSec.toFixed(1)}s (Sweet Spot Shorts)</div>
          <h3>${s.title}</h3>
          
          <div style="margin-top:10px;">
            <strong style="font-size:11px; color:var(--muted); text-transform:uppercase;">Judul YouTube:</strong>
            <div class="copy-box" style="margin-top:4px;">
              <button class="copy-btn" onclick="navigator.clipboard.writeText(this.nextElementSibling.innerText)">COPY</button>
              <span>${s.ytTitle}</span>
            </div>
          </div>

          <div>
            <strong style="font-size:11px; color:var(--muted); text-transform:uppercase;">Deskripsi & Hashtags:</strong>
            <div class="copy-box" style="margin-top:4px;">
              <button class="copy-btn" onclick="navigator.clipboard.writeText(this.nextElementSibling.innerText)">COPY</button>
              <span>${s.description}</span>
            </div>
          </div>

          <a href="./${s.folderName}/${s.id}-final.mp4" download class="btn-download">
            ⬇️ Download Short #${idx + 1} (1080x1920)
          </a>
        </div>
      </div>`;
      }).join('\n')}
    </div>
  </div>
</body>
</html>`;

  fs.writeFileSync(path.join(BASE_PUBLIC_DIR, 'index.html'), portalHtml, 'utf-8');
  console.log(`✅ Master Review Portal Shorts Tersimpan: ${path.join(BASE_PUBLIC_DIR, 'index.html')}`);

  console.log('\n========================================================================');
  console.log('🎉 3 YOUTUBE SHORTS (9:16 VERTICAL) SELESAI 100%!');
  console.log('========================================================================\n');
}

main().catch((err) => {
  console.error('\n❌ Fatal Error Shorts Pipeline:', err);
  process.exit(1);
});
