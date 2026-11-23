import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import dotenv from 'dotenv';
import dns from 'node:dns';
import { flowClient } from '../lib/flowMcp/client';
import { groupWordsIntoPhrases, CaptionWord } from '../lib/orchestrator/audio/noirAudioPipeline';
import { generateJuraganPovHyperframesHtml, OverlayWidget } from '../lib/orchestrator/video/juraganPovTemplate';
import { renderHyperframes } from '../lib/hyperframes/renderEngine';

dns.setDefaultResultOrder('ipv4first');

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PROJECT_ID = 'juragan-pov-warung-madura';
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

// 7 Focused Narrative Beats for Flagship Pilot Episode (~100s - 120s High-Retention Format)
const SENTENCES = [
  {
    shot: 1,
    id: 's1',
    text: 'Malam itu, di tangan lu ada amplop cokelat berisi uang lima puluh juta rupiah. Teman-teman lu menyarankan DP mobil bekas... tapi lu nekat membuka warung kelontong tepat sepuluh meter di depan minimarket modern berpendingin udara.',
    topKeyword: 'MODAL 50 JUTA DI TANGAN',
  },
  {
    shot: 2,
    id: 's2',
    text: 'Semua orang menertawakan lu. Mereka bilang tidak ada yang mau belanja di warung sempit lu saat ada Indomaret di depannya. Tapi mereka lupa... di bisnis ritel jalanan Indonesia, yang menang bukan yang modalnya paling besar, tapi yang tahu apa yang dicari orang jam dua pagi.',
    topKeyword: 'MINIMARKET VS WARUNG RAKYAT',
  },
  {
    shot: 3,
    id: 's3',
    text: 'Delapan belas juta lu bayar untuk sewa kios tiga kali empat meter. Tujuh setengah juta lu belikan pompa bensin digital Pertamini mini. Banyak yang mengira dispenser bensin ini buang-buang uang... padahal bensin eceran adalah umpan magnet nomor satu penarik pengendara motor.',
    topKeyword: 'DISPENSER BENSIN UMPAN TRAFFIC',
  },
  {
    shot: 4,
    id: 's4',
    text: 'Jam empat subuh lu sudah antre di pasar induk belanja sembako. Dari distributor senior lu belajar rahasia emas: rokok per bungkus cuma untung seribu rupiah... tapi kalau dijual ketengan dua batang plus pinjam korek api gas, margin keuntungan lu melonjak sampai empat puluh persen.',
    topKeyword: 'RAHASIA CUAN ROKOK KETENGAN',
  },
  {
    shot: 5,
    id: 's5',
    text: 'Bulan kedua badan lu remuk. Lu mengajak sepupu lu untuk menerapkan sistem shift estafet dua puluh empat jam. Tepat jam sepuluh malam, saat lampu Indomaret di seberang padam dan pintu mereka dikunci... panggung emas warung lu baru saja dimulai.',
    topKeyword: 'SISTEM SHIFT DUA PULUH EMPAT JAM',
  },
  {
    shot: 6,
    id: 's6',
    text: 'Satu tahun berjalan, warung kecil lu mencetak omzet delapan puluh empat juta rupiah dengan laba bersih hampir enam juta per bulan. Tangan lu sering kotor kena bensin dan debu beras... tapi di bawah laci kasir sederhana itu, uang tunai segar berputar setiap hari tanpa utang bank.',
    topKeyword: 'LABA BERSIH ENAM JUTA PER BULAN',
  },
  {
    shot: 7,
    id: 's7',
    text: 'Bisnis terbaik seringkali bukan yang terlihat paling mewah di media sosial... tapi bisnis yang dibutuhkan orang saat lapar di tengah malam, dan dijalankan dengan ketekunan tanpa gengsi. Kalau hari ini lu punya lima puluh juta... lu berani buka usaha kayak gini?',
    topKeyword: 'BISNIS NYATA TANPA GENGSI',
  },
];

// Flow MCP Keyframe Prompts (Illustrated Editorial Slice-of-Life Graphic Novel Style)
const KEYFRAME_PROMPTS: Record<string, string> = {
  'cover-shot-00.jpg':
    "Dramatic high-CTR YouTube video cover illustration (16:9 ratio, 1920x1080), Illustrated Editorial Graphic Novel style. A young determined Indonesian man standing on the sidewalk at night holding a brown envelope of cash. On the left side, a cozy vibrant green Warung Madura with Pertamini gasoline pump and warm glowing light. Across the asphalt street, a massive glowing modern convenience store with neon sign. Bold distressed typography: 'POV: MODAL 50 JUTA' in warm amber #E5A93C and 'BUKA WARUNG MADURA VS INDOMARET' in crisp white. Urban night atmosphere, warm lantern glows, cinematic chiaroscuro, full bleed.",
  'madura-man-envelope-night.jpg':
    "Illustrated Editorial Graphic Novel style (16:9 ratio, 1920x1080). Close-up of a 27-year-old Indonesian man in a casual flannel shirt holding a thick brown paper envelope of cash at midnight on a bustling urban sidewalk. Street lights and neon signs blurring into soft bokeh in the background, contemplative determined facial expression, warm amber lighting #E5A93C, cinematic inking, full bleed.",
  'madura-versus-indomaret-street.jpg':
    "Illustrated Editorial Graphic Novel style (16:9 ratio, 1920x1080). Street level perspective comparing two worlds: on the left, a small 3x4 meter traditional Warung Madura painted bright green with snack bags hanging from clips; on the right, across the wet asphalt road, a sterile modern glass-front convenience store with bright fluorescent tubes. Rainy night reflections on wet asphalt, high contrast, full bleed.",
  'madura-pertamini-nozzle-pump.jpg':
    "Illustrated Editorial Graphic Novel style (16:9 ratio, 1920x1080). Dynamic angle of a motorcycle rider fueling his scooter at a digital mini Pertamini gasoline pump right in front of the Warung Madura. Golden glowing LED meter counting liters, glass showcase refrigerator filled with cold drinks in the background, rich slice-of-life urban Jakarta aesthetic, full bleed.",
  'madura-market-dawn-supplier.jpg':
    "Illustrated Editorial Graphic Novel style (16:9 ratio, 1920x1080). Traditional wholesale central market (pasar induk) at 4:30 AM before sunrise. Two Indonesian traders chatting over stacks of rice sacks and wholesale cigarette cartons under hanging warm incandescent bulbs, motorbikes loaded with cargo obrok baskets in background, authentic atmosphere, full bleed.",
  'madura-cigarette-loose-lighter.jpg':
    "Illustrated Editorial Graphic Novel style (16:9 ratio, 1920x1080). Detailed macro still-life on the glass counter of the warung: open cigarette pack with two loose cigarettes placed on top, a vintage green lighter tied with blue raffia plastic string to the wooden display edge, old wooden cash drawer with paper bills, warm cinematic depth of field, full bleed.",
  'madura-midnight-shift-sleeping.jpg':
    "Illustrated Editorial Graphic Novel style (16:9 ratio, 1920x1080). Inside the small 3x4 warung at 2:00 AM. One young man diligently watching the storefront while reading a book under a desk lamp, while in the tiny back space behind the wooden shelf another man is peacefully asleep on a thin mattress roll. Hum of the refrigerator, deep late night tranquility, full bleed.",
  'madura-convenience-closed-neon.jpg':
    "Illustrated Editorial Graphic Novel style (16:9 ratio, 1920x1080). The modern convenience store across the street at 11:30 PM with its steel rolling shutter pulled down and lights off. Meanwhile, the humble Warung Madura is bathed in golden light, surrounded by two food delivery couriers on motorbikes buying hot instant noodles, high dynamic range, full bleed.",
  'madura-cash-counting-ledger.jpg':
    "Illustrated Editorial Graphic Novel style (16:9 ratio, 1920x1080). Hands of the warung owner organizing neat stacks of rupiah paper banknotes (50,000 and 100,000 bills) alongside a handwritten financial notebook with neat tally marks. A glass of black coffee on the side, satisfying feeling of tangible progress and honest hard work, full bleed.",
  'madura-proud-owner-twilight.jpg':
    "Illustrated Editorial Graphic Novel style (16:9 ratio, 1920x1080). Portrait of the young warung owner smiling serenely while leaning against the wooden doorframe of his thriving warung at dawn. Sunlight breaking over the city rooftops, streets coming alive, sense of financial self-reliance and dignity, inspiring closing shot, full bleed.",
};

// Narrative Beat Plans: 10 unique visual beats mapped across 7 sentences
const NARRATIVE_BEAT_PLANS: Array<{ images: Array<{ file: string; weight: number }> }> = [
  // Sentence 1 (Modal 50 Juta):
  {
    images: [{ file: 'madura-man-envelope-night.jpg', weight: 1.0 }],
  },
  // Sentence 2 (Minimarket vs Warung):
  {
    images: [{ file: 'madura-versus-indomaret-street.jpg', weight: 1.0 }],
  },
  // Sentence 3 (Sewa Kios & Dispenser Bensin):
  {
    images: [{ file: 'madura-pertamini-nozzle-pump.jpg', weight: 1.0 }],
  },
  // Sentence 4 (Pasar Induk Subuh & Rokok Ketengan):
  {
    images: [
      { file: 'madura-market-dawn-supplier.jpg', weight: 1.0 },
      { file: 'madura-cigarette-loose-lighter.jpg', weight: 1.1 },
    ],
  },
  // Sentence 5 (Shift 24 Jam & Minimarket Tutup Jam 10):
  {
    images: [
      { file: 'madura-midnight-shift-sleeping.jpg', weight: 1.0 },
      { file: 'madura-convenience-closed-neon.jpg', weight: 1.1 },
    ],
  },
  // Sentence 6 (Laba Bersih & Hitungan Pembukuan):
  {
    images: [{ file: 'madura-cash-counting-ledger.jpg', weight: 1.0 }],
  },
  // Sentence 7 (Filosofi & Epilog):
  {
    images: [{ file: 'madura-proud-owner-twilight.jpg', weight: 1.0 }],
  },
];

// Simulation Widgets (Receipts & Cashflow overlays)
const WIDGETS: OverlayWidget[] = [
  {
    id: 'modal-alokasi',
    type: 'receipt',
    title: 'POS MODAL AWAL (50 JUTA)',
    items: [
      { label: 'Sewa Kios 1 Thn', value: 'Rp 18.000.000' },
      { label: 'Dispenser Pertamini', value: 'Rp 7.500.000' },
      { label: 'Kulkas Showcase', value: 'Rp 2.200.000' },
      { label: 'Stok Barang Awal', value: 'Rp 15.000.000' },
      { label: 'TOTAL INVESTASI', value: 'Rp 42.700.000', isBold: true },
    ],
    startSec: 28.0,
    endSec: 46.0,
  },
  {
    id: 'laba-bersih',
    type: 'receipt',
    title: 'LAPORAN KAS BULANAN',
    items: [
      { label: 'Omzet Bulanan', value: 'Rp 84.000.000' },
      { label: 'HPP Barang', value: '- Rp 71.400.000' },
      { label: 'Operasional & Listrik', value: '- Rp 2.200.000' },
      { label: 'Bagi Hasil Shift', value: '- Rp 4.500.000' },
      { label: 'LABA BERSIH LU', value: '+ Rp 5.900.000', isBold: true },
    ],
    startSec: 74.0,
    endSec: 92.0,
  },
];

// Synthesize Voiceover sentence with caching and Reflective Warmth EQ
async function synthesizeSentence(text: string, idx: number): Promise<{ wavPath: string; durationSec: number }> {
  const wavPath = path.join(AUDIO_DIR, `juragan-sentence-${idx}.wav`);

  if (fs.existsSync(wavPath) && fs.statSync(wavPath).size > 10000) {
    const dur = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      wavPath,
    ]).toString().trim();
    console.log(`   [VO ${idx}/7] ✅ Cache ditemukan (${dur}s): ${path.basename(wavPath)}`);
    return { wavPath, durationSec: parseFloat(dur) || 8.0 };
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY belum diset di .env.local!');

  console.log(`   [VO ${idx}/7] 🎙️ Mensintesis via Gemini TTS (Reflective Warmth EQ)...`);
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
      // try next
    }
  }

  if (!rawPcm) {
    throw new Error(`Gagal sintesis audio untuk kalimat ${idx}`);
  }

  const tempPcm = path.join(AUDIO_DIR, `.temp-juragan-${idx}.pcm`);
  fs.writeFileSync(tempPcm, rawPcm);

  try {
    execFileSync(ffmpeg, [
      '-y',
      '-f', 's16le',
      '-ar', '24000',
      '-ac', '1',
      '-i', tempPcm,
      '-af', 'equalizer=f=110:width_type=o:width=1.5:g=3.2,equalizer=f=2800:width_type=o:width=1.2:g=1.8,highpass=f=70,lowpass=f=8000',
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
    const durSec = parseFloat(dur) || 8.0;
    console.log(`   [VO ${idx}/7] ✅ Selesai (${durSec.toFixed(2)}s)`);
    return { wavPath, durationSec: durSec };
  } finally {
    if (fs.existsSync(tempPcm)) fs.unlinkSync(tempPcm);
  }
}

// Track 1: Parallel / Queued Keyframes via Google Flow MCP
async function runVisualTrack(): Promise<void> {
  console.log('🎨 [Track 1 - Visual] Memeriksa & Men-generate Keyframes via Flow MCP (16:9)...');
  for (const [filename, prompt] of Object.entries(KEYFRAME_PROMPTS)) {
    const destPub = path.join(KEYFRAMES_DIR, filename);
    const destHf = path.join(HF_WORKSPACE, 'assets', filename);

    if (fs.existsSync(destPub) && fs.statSync(destPub).size > 20000) {
      console.log(`   [Visual Cache] ${filename} (${(fs.statSync(destPub).size / 1024).toFixed(0)} KB)`);
      fs.copyFileSync(destPub, destHf);
      continue;
    }

    console.log(`\n🎨 [Visual Flow MCP] Generating: ${filename}...`);
    try {
      const res = await flowClient.generate({
        project: PROJECT_ID,
        prompt,
        type: 'image',
        aspect: '16:9',
        max_credits: 0,
      });

      if (res.task_id) {
        console.log(`   ⏳ Task ${res.task_id} queued. Menunggu render Flow MCP...`);
        const waitRes = await flowClient.waitForJob(res.task_id, 180);
        if (waitRes.finished && waitRes.files?.[0] && fs.existsSync(waitRes.files[0])) {
          fs.copyFileSync(waitRes.files[0], destPub);
          fs.copyFileSync(waitRes.files[0], destHf);
          console.log(`   ✅ Selesai: ${filename} (${(fs.statSync(destPub).size / 1024).toFixed(0)} KB)`);
        }
      }
    } catch (err: any) {
      console.warn(`   ⚠️ Gagal generate ${filename}: ${err.message}. Memakai fallback...`);
      const fallbackSrc = path.join(ROOT_DIR, 'public', 'renders', 'misteri-cadas-pangeran', 'keyframes', 'cover-shot-00.jpg');
      if (fs.existsSync(fallbackSrc)) {
        fs.copyFileSync(fallbackSrc, destPub);
        fs.copyFileSync(fallbackSrc, destHf);
      }
    }
  }
  console.log('✅ [Track 1 - Visual] Semua 10 keyframe 16:9 siap!');
}

// Track 2: Concurrent Voiceover Synthesis & Master Audio Mixing
async function runAudioTrack(): Promise<{
  sentenceTimings: Array<{ id: string; shot: number; text: string; topKeyword: string; wavPath: string; durationSec: number; start: number; end: number }>;
  totalDuration: number;
  masterAudioPath: string;
}> {
  console.log('🎙️ [Track 2 - Audio] Mensintesis seluruh kalimat VO secara concurrent/paralel...');

  // Synthesize all sentences in parallel
  const sentenceResults = await Promise.all(
    SENTENCES.map((s) => synthesizeSentence(s.text, s.shot))
  );

  const sentenceTimings: Array<{ id: string; shot: number; text: string; topKeyword: string; wavPath: string; durationSec: number; start: number; end: number }> = [];
  let currentCursor = 0.08;

  for (let i = 0; i < SENTENCES.length; i++) {
    const s = SENTENCES[i];
    const res = sentenceResults[i];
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
    currentCursor = end + 0.35;
  }

  const introSilenceWav = path.join(AUDIO_DIR, 'intro-silence.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.08', introSilenceWav]);

  const silence350Wav = path.join(AUDIO_DIR, 'silence.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.35', silence350Wav]);

  const concatList: string[] = [];
  concatList.push(`file '${introSilenceWav}'`);
  sentenceTimings.forEach((st, idx) => {
    concatList.push(`file '${st.wavPath}'`);
    if (idx < sentenceTimings.length - 1) {
      concatList.push(`file '${silence350Wav}'`);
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
  console.log(`✅ [Track 2 - Audio] Clean VO Siap: ${totalDuration.toFixed(2)}s`);

  // Mixing Audio Master Track
  const localBgm = path.join(ROOT_DIR, 'public', 'renders', 'mujianto-serial-killer', 'bgm-crime-tension.mp3');
  const masterAudioPath = path.join(PUBLIC_DIR, 'master-audio.mp3');

  execFileSync(ffmpeg, [
    '-y',
    '-i', cleanVoPath,
    '-stream_loop', '-1',
    '-i', localBgm,
    '-filter_complex', `[0:a]volume=1.0[vo];[1:a]volume=0.14,afade=t=in:ss=0:d=1.5,afade=t=out:st=${Math.max(0, totalDuration - 2.5).toFixed(1)}:d=2.5[bgm];[vo][bgm]amix=inputs=2:dropout_transition=0,loudnorm=I=-16:TP=-1.5:LRA=10[out]`,
    '-map', '[out]',
    '-t', `${totalDuration.toFixed(2)}`,
    '-c:a', 'libmp3lame',
    '-b:a', '192k',
    masterAudioPath,
  ]);
  console.log(`✅ [Track 2 - Audio] Master Audio Selesai: ${masterAudioPath}`);

  return { sentenceTimings, totalDuration, masterAudioPath };
}

async function main() {
  console.log('========================================================================');
  console.log('  🏪 PIPELINE MASTER: JURAGAN POV — WARUNG MADURA VS INDOMARET');
  console.log('     (Parallel Dual-Track Architecture • Receipt Cards • HyperFrames 16:9)');
  console.log('========================================================================\n');

  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  fs.mkdirSync(KEYFRAMES_DIR, { recursive: true });
  fs.mkdirSync(path.join(HF_WORKSPACE, 'assets'), { recursive: true });

  const startParallelTime = Date.now();
  console.log('🚀 Menjalankan Visual Track (Flow MCP) dan Audio Track (Gemini TTS) secara PARALEL...\n');

  // PARALLEL EXECUTION: Visual Track & Audio Track run concurrently
  const [, audioResult] = await Promise.all([
    runVisualTrack(),
    runAudioTrack(),
  ]);

  const parallelDurationSec = ((Date.now() - startParallelTime) / 1000).toFixed(1);
  console.log(`\n⚡ Visual & Audio selesai diproses bersamaan dalam ${parallelDurationSec} detik!\n`);

  const { sentenceTimings, totalDuration, masterAudioPath } = audioResult;

  // 3. Assemble Visual Beats
  console.log('3. Menghubungkan Visual Beats (16:9)...');
  const shotTimings: Array<{
    shot: number;
    startSec: number;
    endSec: number;
    durationSec: number;
    imageFile: string;
  }> = [];

  const shotImages: Array<{ shot: number; imagePath: string }> = [];
  const coverDuration = 1.20;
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

      subCursor = bEnd;
      globalShotCounter++;
    }
  }

  // 4. Calculate word timings
  console.log('\n4. Menghitung Word Timings & Phrases...');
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

  const discretePhrases = groupWordsIntoPhrases(allWords, 5);

  // 5. Keywords
  const topKeywords: Array<{ id: string; text: string; start: number; end: number }> = [];
  sentenceTimings.forEach((st) => {
    topKeywords.push({
      id: st.id,
      text: st.topKeyword,
      start: Number((st.start + 0.1).toFixed(2)),
      end: Number((Math.min(st.end, st.start + 3.8)).toFixed(2)),
    });
  });

  // 6. Generate HyperFrames Video HTML (16:9 Landscape)
  console.log('\n5. Mengompilasi HyperFrames HTML (1920x1080 @ 30fps)...');
  const coverPub = path.join(KEYFRAMES_DIR, 'cover-shot-00.jpg');
  const coverHf = path.join(HF_WORKSPACE, 'assets', 'cover-shot-00.jpg');
  if (fs.existsSync(coverPub)) {
    fs.copyFileSync(coverPub, coverHf);
  }

  generateJuraganPovHyperframesHtml({
    jobId: PROJECT_ID,
    title: 'POV: MODAL 50 JUTA BUKA WARUNG MADURA',
    aspectRatio: '16:9',
    totalDurationSec: totalDuration,
    coverImagePath: coverPub,
    shotImages,
    shotTimings,
    phrases: discretePhrases,
    topKeywords,
    widgets: WIDGETS,
    outputDir: HF_WORKSPACE,
  });

  console.log(`✅ File HyperFrames HTML Siap di: ${HF_WORKSPACE}`);

  // 7. Render Video via HyperFrames Engine
  console.log(`\n6. Me-render Video via HyperFrames Engine (1920x1080 @ 30fps, ${totalDuration.toFixed(1)}s)...`);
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

  // 8. Multiplexing Audio
  console.log('\n7. Multiplexing Audio Master Track dengan FFmpeg...');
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

  // 9. Extract Snapshots
  console.log('\n8. Mengekstrak snapshot verifikasi visual & widgets...');
  const snapshots = [
    { sec: '1.0', name: 'preview-01s-modal-awal.jpg' },
    { sec: '16.0', name: 'preview-16s-versus-minimarket.jpg' },
    { sec: '32.0', name: 'preview-32s-struk-alokasi-kios.jpg' },
    { sec: '48.0', name: 'preview-48s-pasar-rokok-ketengan.jpg' },
    { sec: '65.0', name: 'preview-65s-shift-malam-24jam.jpg' },
    { sec: '80.0', name: 'preview-80s-laporan-kas-bulanan.jpg' },
    { sec: '98.0', name: 'preview-98s-filosofi-penutup.jpg' },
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

  // 10. Review Portal
  const portalHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>JURAGAN POV — Pilot Episode Review Portal</title>
  <style>
    :root {
      --bg: #0A0D12;
      --card: #12161F;
      --border: #222938;
      --amber: #E5A93C;
      --green: #2ECC71;
      --text: #F8FAFC;
      --muted: #94A3B8;
    }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      padding: 32px 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .container {
      max-width: 1100px;
      width: 100%;
    }
    .header {
      border-bottom: 2px solid var(--amber);
      padding-bottom: 16px;
      margin-bottom: 28px;
    }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      background: var(--amber);
      color: #000;
      margin-right: 8px;
    }
    h1 {
      margin: 10px 0 6px 0;
      color: var(--text);
      font-size: 26px;
      letter-spacing: 0.5px;
    }
    .video-section {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 24px;
      margin-bottom: 24px;
    }
    video {
      width: 100%;
      aspect-ratio: 16/9;
      border-radius: 10px;
      background: #000;
      box-shadow: 0 16px 40px rgba(0,0,0,0.8);
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
    }
    @media (max-width: 768px) {
      .grid { grid-template-columns: 1fr; }
    }
    .panel {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 20px;
    }
    .panel h2 {
      font-size: 16px;
      color: var(--amber);
      margin: 0 0 14px 0;
      text-transform: uppercase;
      letter-spacing: 1px;
      border-bottom: 1px solid var(--border);
      padding-bottom: 8px;
    }
    .copy-box {
      background: #06080B;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 14px;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 13px;
      color: #7EE787;
      white-space: pre-wrap;
      word-break: break-word;
      position: relative;
    }
    .copy-btn {
      position: absolute;
      top: 10px;
      right: 10px;
      background: var(--amber);
      color: #000;
      border: none;
      padding: 5px 12px;
      border-radius: 4px;
      cursor: pointer;
      font-weight: 700;
      font-size: 11px;
    }
    .gallery {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 12px;
      margin-top: 14px;
    }
    .gallery img {
      width: 100%;
      aspect-ratio: 16/9;
      object-fit: cover;
      border-radius: 6px;
      border: 1px solid var(--border);
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <span class="badge">JURAGAN POV PILOT</span>
      <span class="badge" style="background:#2ECC71; color:#000;">16:9 LANDSCAPE</span>
      <span class="badge" style="background:#1F6FEB; color:#FFF;">RECEIPT OVERLAYS</span>
      <h1>POV: Lu Modal 50 Juta Buka Warung Madura di Depan Indomaret</h1>
      <p style="color:var(--muted); margin:0; font-size:14px;">
        Simulasi Realistis Bisnis Rakyat • Bedah Pos Modal, Margin Rokok Ketengan & Laba Bersih
      </p>
    </div>

    <div class="video-section">
      <video controls playsinline preload="metadata">
        <source src="./${PROJECT_ID}-final.mp4" type="video/mp4">
        Browser tidak mendukung video player.
      </video>
      <div style="margin-top: 16px; display:flex; justify-content: space-between; align-items:center;">
        <span style="font-size:14px; color:var(--muted);">Format: 1920x1080 @ 30fps • Durasi: ${totalDuration.toFixed(1)}s</span>
        <a href="./${PROJECT_ID}-final.mp4" download style="display:inline-block; padding:10px 18px; background:var(--amber); color:#000; text-decoration:none; font-weight:700; border-radius:6px; font-size:13px; text-transform:uppercase;">
          ⬇️ Download Master Video 16:9
        </a>
      </div>
    </div>

    <div class="grid">
      <div class="panel">
        <h2>📺 YouTube Long-Form Publishing Kit</h2>
        <div style="margin-bottom:14px;">
          <strong style="font-size:12px; color:var(--muted); text-transform:uppercase;">Judul YouTube (High CTR):</strong>
          <div class="copy-box" style="margin-top:6px;">
            <button class="copy-btn" onclick="navigator.clipboard.writeText(this.nextElementSibling.innerText)">COPY</button>
            <span>POV: Lu Modal 50 Juta Buka Warung Madura di Depan Indomaret (Hitungan Asli & Cuan Bersih)</span>
          </div>
        </div>
        <div>
          <strong style="font-size:12px; color:var(--muted); text-transform:uppercase;">Deskripsi Video & SEO:</strong>
          <div class="copy-box" style="margin-top:6px;">
            <button class="copy-btn" onclick="navigator.clipboard.writeText(this.nextElementSibling.innerText)">COPY</button>
            <span>Punya tabungan atau pesangon 50 juta dan kepikiran buka warung kelontong 24 jam?

Di video ini, kita simulasi langsung: apa yang terjadi kalau lu nekat buka Warung Madura tepat 10 meter di depan minimarket modern ber-AC.

Berapa sewa kios sebenarnya? Kenapa dispenser Pertamini mini itu umpan magnet traffic? Dan berapa margin keuntungan rokok ketengan dibanding rokok per bungkus?

Tonton sampai habis untuk melihat hitungan kas riil, sistem shift 24 jam keluarga, dan berapa laba bersih yang masuk kantong lu setiap bulan tanpa utang bank.

💬 Kalau lu punya modal 50 juta hari ini, berani gak buka usaha kayak gini? Tulis di kolom komentar!

#JuraganPOV #WarungMadura #SimulasiBisnis #EkonomiRakyat #IdeBisnis #UMKMIndonesia #BongkarBisnis #Konglo</span>
          </div>
        </div>
      </div>

      <div class="panel">
        <h2>🔍 Verifikasi Frame Snapshots</h2>
        <div class="gallery">
          <img src="./preview-01s-modal-awal.jpg" alt="Modal Awal">
          <img src="./preview-16s-versus-minimarket.jpg" alt="Versus Minimarket">
          <img src="./preview-32s-struk-alokasi-kios.jpg" alt="Struk Alokasi Kios">
          <img src="./preview-48s-pasar-rokok-ketengan.jpg" alt="Pasar & Rokok">
          <img src="./preview-65s-shift-malam-24jam.jpg" alt="Shift 24 Jam">
          <img src="./preview-80s-laporan-kas-bulanan.jpg" alt="Laporan Kas">
          <img src="./preview-98s-filosofi-penutup.jpg" alt="Filosofi">
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

  fs.writeFileSync(path.join(PUBLIC_DIR, 'index.html'), portalHtml, 'utf-8');
  console.log(`✅ Review Portal Tersimpan: ${path.join(PUBLIC_DIR, 'index.html')}`);

  console.log('\n========================================================================');
  console.log(`🎉 JURAGAN POV EPISODE 1 SELESAI 100%!`);
  console.log(`📁 Master Video : ${finalVideoPath}`);
  console.log(`📁 Review Portal: ${path.join(PUBLIC_DIR, 'index.html')}`);
  console.log('========================================================================\n');
}

main().catch((err) => {
  console.error('\n❌ Fatal Error Pipeline:', err);
  process.exit(1);
});
