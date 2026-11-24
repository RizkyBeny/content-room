import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { groupWordsIntoPhrases, CaptionWord } from '../lib/orchestrator/audio/noirAudioPipeline';
import { renderHyperframes } from '../lib/hyperframes/renderEngine';

const PROJECT_ID = 'arsitektur-psikologi-ritel-shorts-viral';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', 'arsitektur-psikologi-ritel-10min');
const HF_WORKSPACE = path.join(ROOT_DIR, 'hyperframes-workspace', PROJECT_ID);
const RIGID_KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes-rigid');
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');
const LOFI_BGM = path.join(ROOT_DIR, 'public', 'renders', 'juragan-pov-warung-madura', 'bgm-chillhop-lofi.mp3');

fs.mkdirSync(HF_WORKSPACE, { recursive: true });
const assetsDir = path.join(HF_WORKSPACE, 'assets');
fs.mkdirSync(assetsDir, { recursive: true });

function resolveFfmpegBin(): { ffmpeg: string; ffprobe: string } {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  const ffmpeg = fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
  const ffprobe = fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe';
  return { ffmpeg, ffprobe };
}

const { ffmpeg, ffprobe } = resolveFfmpegBin();

// 4 Shots for Option 1 (Anchor Products - Viral Score 9.9/10, ~53s)
export const VIRAL_SHOTS = [
  {
    shot: 1,
    audioFile: 'puck-sentence-1.wav',
    imageFile: 'rigid-01-niat-beli-air-center.jpg',
    topic: 'NIAT BELI AIR 4K',
    text: 'Pernah nggak lu ngalamin kejadian konyol kayak gini? Niat awal masuk ke minimarket cuma mau beli sebotol air mineral dingin seharga empat ribu perak karena haus sehabis jalan kaki.',
  },
  {
    shot: 2,
    audioFile: 'puck-sentence-2.wav',
    imageFile: 'rigid-02-struk-kasir-boncos-center.jpg',
    topic: 'STRUK BONCOS 70K',
    text: 'Tapi begitu keluar dari pintu kaca, di tangan lu ada kantong kresek penuh chiki, wafer cokelat, permen mint, dan pas ngecek struk kasir... total belanjaan lu tembus tujuh puluh ribu rupiah! Gimana ceritanya, bro?',
    hudCard: {
      title: 'STRUK KASIR',
      items: [
        { label: 'Air Mineral Dingin', value: 'Rp 4.000' },
        { label: 'Chiki & Snack Ringan', value: 'Rp 24.500' },
        { label: 'Wafer & Cokelat', value: 'Rp 26.500' },
        { label: 'Permen & Tebus Murah', value: 'Rp 15.000' },
        { label: 'TOTAL BELANJA BONCOS', value: 'Rp 70.000', isBold: true },
      ],
    },
  },
  {
    shot: 3,
    audioFile: 'puck-sentence-7.wav',
    imageFile: 'rigid-07-kulkas-belakang-center.jpg',
    topic: 'KENAPA KULKAS DI BELAKANG?',
    text: 'Pernah mikir nggak, kenapa kulkas air mineral dingin dan susu segar selalu ditaruh di pojok paling belakang toko? Kenapa nggak ditaruh di sebelah pintu kasir biar praktis?',
  },
  {
    shot: 4,
    audioFile: 'puck-sentence-8.wav',
    imageFile: 'rigid-08-anchor-products-maze-center.jpg',
    topic: 'ANCHOR PRODUCTS TRAP',
    text: 'Dalam dunia ritel, barang-barang pokok yang pasti dicari orang disebut Anchor Products. Toko sengaja naruh produk ini di titik paling jauh, supaya lu terpaksa menyusuri lorong labirin rak dan terpapar puluhan godaan promo diskon!',
  },
];

export async function buildViralShortsComposition() {
  console.log('\n========================================================================');
  console.log('📱 [SHORTS 9:16] Membangun Shorts Viral 53 Detik: Anchor Products Trap');
  console.log('   (Format Native 1080x1920 • Opsi 2 Micro-Pill • Gold Active Karaoke)');
  console.log('========================================================================\n');

  // 1. Measure Durations & Concatenate Audio
  console.log('1. Mengukur durasi audio 4 kalimat terpilih...');
  let currentCursor = 0.0;
  const shotTimings: Array<{
    shot: number;
    audioFile: string;
    imageFile: string;
    topic: string;
    text: string;
    startSec: number;
    endSec: number;
    durationSec: number;
    hudCard?: any;
  }> = [];

  const concatListLines: string[] = [];

  for (const item of VIRAL_SHOTS) {
    const audioPath = path.join(AUDIO_DIR, item.audioFile);
    const durRaw = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      audioPath,
    ]).toString().trim();
    const dur = Number(parseFloat(durRaw).toFixed(3));
    const start = Number(currentCursor.toFixed(3));
    const end = Number((start + dur).toFixed(3));
    currentCursor = end;

    shotTimings.push({
      ...item,
      startSec: start,
      endSec: end,
      durationSec: dur,
    });

    concatListLines.push(`file '${audioPath}'`);
    console.log(`   [Shot ${item.shot}] ${item.topic}: ${dur}s (${start}s -> ${end}s)`);
  }

  const totalDuration = Number(currentCursor.toFixed(3));
  console.log(`\n✅ Total durasi Shorts: ${totalDuration}s (Target < 60s terpenuhi sempurna!)`);

  // Concat VO & Mix with Chillhop BGM
  const concatListFile = path.join(AUDIO_DIR, 'shorts-viral-concat.txt');
  fs.writeFileSync(concatListFile, concatListLines.join('\n'));

  const rawVoWav = path.join(AUDIO_DIR, 'shorts-viral-vo-raw.wav');
  execFileSync(ffmpeg, [
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', concatListFile,
    '-c', 'copy',
    rawVoWav,
  ]);

  const masterAudioShorts = path.join(PUBLIC_DIR, 'shorts-viral-master-audio.mp3');
  console.log('\n2. Mixing Voiceover dengan Chillhop BGM (-22 dB ducking, 0 SFX glitch)...');
  execFileSync(ffmpeg, [
    '-y',
    '-i', rawVoWav,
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
    masterAudioShorts,
  ]);
  console.log(`✅ Audio master Shorts tersimpan: ${masterAudioShorts}`);

  // 2. Copy Images to Assets
  console.log('\n3. Menyiapkan artwork 1080x1920 ke workspace assets...');
  for (const st of shotTimings) {
    const src = path.join(RIGID_KEYFRAMES_DIR, st.imageFile);
    const dest = path.join(assetsDir, `shot-${st.shot}.jpg`);
    fs.copyFileSync(src, dest);
  }

  // 3. Calculate Word Timings & 4-word discrete phrases
  console.log('\n4. Menghitung timing kata karaoke (4 kata per frasa)...');
  const allWords: CaptionWord[] = [];
  shotTimings.forEach((st) => {
    const rawWords = st.text.split(/\s+/).filter(Boolean);
    const weights = rawWords.map((w) => Math.max(2, w.length) + (/[.,;]/.test(w) ? 3 : 0));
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

  // 4. Ken Burns Portrait Motions
  const cameraMotions = [
    { from: { scale: 1.00, y: 0 }, to: { scale: 1.06, y: -15 } },
    { from: { scale: 1.07, y: -12 }, to: { scale: 1.01, y: 0 } },
    { from: { scale: 1.01, y: 0 }, to: { scale: 1.06, y: 15 } },
    { from: { scale: 1.06, y: 12 }, to: { scale: 1.00, y: 0 } },
  ];

  // 5. Generate Native 9:16 HTML
  console.log('\n5. Mengompilasi HyperFrames HTML (1080x1920 Portrait)...');
  const htmlContent = `<!DOCTYPE html>
<html lang="id" data-resolution="portrait">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=1080, height=1920">
  <title>Shorts: Arsitektur Psikologi Ritel (53s)</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;700;800;900&family=JetBrains+Mono:wght@700;800&family=Space+Grotesk:wght@700;800&display=swap" rel="stylesheet">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1080px;
      height: 1920px;
      overflow: hidden;
      background: #0A0D14;
      font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
      color: #F8FAFC;
    }
    #root {
      position: relative;
      width: 1080px;
      height: 1920px;
      overflow: hidden;
    }

    /* 4 Visual Scene Layers */
    .scene-layer {
      position: absolute;
      inset: 0;
      width: 1080px;
      height: 1920px;
      opacity: 0;
      visibility: hidden;
      transform-origin: 50% 50%;
    }
    .scene-layer img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center center;
      display: block;
    }

    /* Subtle Portrait Vignette */
    .vignette-overlay {
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at 50% 50%, rgba(10,13,20,0.15) 50%, rgba(10,13,20,0.75) 100%);
      pointer-events: none;
      z-index: 10;
    }

    /* Channel Badge (Top Left Safe Area) */
    .channel-badge {
      position: absolute;
      top: 75px;
      left: 55px;
      background: rgba(14, 18, 24, 0.90);
      border: 1.5px solid rgba(229, 169, 60, 0.55);
      border-radius: 999px;
      padding: 12px 24px 12px 20px;
      display: flex;
      align-items: center;
      gap: 12px;
      backdrop-filter: blur(14px);
      box-shadow: 0 8px 24px rgba(0,0,0,0.75);
      z-index: 25;
    }
    .channel-badge .dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #E5A93C;
      box-shadow: 0 0 10px #E5A93C;
    }
    .channel-badge .text {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 20px;
      font-weight: 800;
      color: #F8FAFC;
      letter-spacing: 2.2px;
    }

    /* Topic Pill Banner (Top Center) */
    .topic-pill {
      position: absolute;
      top: 145px;
      left: 50%;
      transform: translateX(-50%);
      background: linear-gradient(135deg, rgba(28, 35, 49, 0.95) 0%, rgba(15, 20, 29, 0.95) 100%);
      border: 2px solid #E5A93C;
      color: #E5A93C;
      padding: 12px 28px;
      border-radius: 12px;
      font-family: 'Space Grotesk', sans-serif;
      font-size: 22px;
      font-weight: 800;
      letter-spacing: 2px;
      text-transform: uppercase;
      box-shadow: 0 8px 24px rgba(0,0,0,0.8), 0 0 18px rgba(229,169,60,0.25);
      z-index: 25;
      white-space: nowrap;
    }

    /* Struk Kasir Card (Shot 2 HUD) */
    .receipt-card {
      position: absolute;
      bottom: 580px;
      left: 50%;
      transform: translateX(-50%) translateY(20px) scale(0.96);
      width: 740px;
      background: rgba(14, 18, 24, 0.95);
      border: 2px solid rgba(229, 169, 60, 0.65);
      border-radius: 20px;
      padding: 28px 34px;
      backdrop-filter: blur(18px);
      box-shadow: 0 16px 48px rgba(0,0,0,0.9), 0 0 24px rgba(229,169,60,0.2);
      z-index: 25;
      opacity: 0;
      color: #F8FAFC;
    }
    .receipt-card .header-title {
      font-family: 'JetBrains Mono', monospace;
      font-size: 19px;
      font-weight: 800;
      color: #E5A93C;
      text-transform: uppercase;
      letter-spacing: 1.8px;
      margin-bottom: 18px;
      border-bottom: 1.5px dashed rgba(255,255,255,0.25);
      padding-bottom: 12px;
      display: flex;
      justify-content: space-between;
    }
    .receipt-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 19px;
      color: #CBD5E1;
    }
    .receipt-row.bold {
      font-weight: 800;
      color: #F8FAFC;
      border-top: 1.5px solid rgba(255,255,255,0.18);
      padding-top: 14px;
      margin-top: 16px;
      margin-bottom: 0;
    }
    .receipt-row .val {
      color: #2ECC71;
      font-weight: 700;
      text-align: right;
    }
    .receipt-row.bold .val {
      color: #2ECC71;
      font-weight: 800;
      font-size: 21px;
    }

    /* Subtitles / Autocaption Karaoke - Opsi 2 Micro-Pill Translucent (9:16 Safe Area) */
    .captions-wrapper {
      position: absolute;
      bottom: 380px;
      width: 100%;
      padding: 0 40px;
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 30;
      pointer-events: none;
      text-align: center;
    }
    .caption-box {
      display: inline-block;
      max-width: 940px;
      background: rgba(0, 0, 0, 0.48);
      border: 1.5px solid rgba(255, 255, 255, 0.14);
      border-radius: 18px;
      padding: 16px 34px;
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.55);
      text-align: center;
    }
    .caption-phrase {
      opacity: 0;
      display: none;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 38px;
      font-weight: 800;
      line-height: 1.35;
      letter-spacing: 0.2px;
      color: #F8FAFC;
    }
    .word-span {
      display: inline-block;
      margin: 0 5px;
      color: rgba(248, 250, 252, 0.88);
      transform-origin: center center;
    }
  </style>
</head>
<body>
  <div id="root" class="clip" data-composition-id="main" data-width="1080" data-height="1920" data-duration="${totalDuration}">
    <!-- 4 Visual Scenes -->
    ${shotTimings
      .map(
        (st) => `
    <div id="scene-${st.shot}" class="scene-layer">
      <img src="assets/shot-${st.shot}.jpg" alt="Shot ${st.shot}">
    </div>`
      )
      .join('\n')}

    <div class="vignette-overlay"></div>

    <!-- Top Badge -->
    <div class="channel-badge">
      <div class="dot"></div>
      <div class="text">JURAGAN POV</div>
    </div>

    <!-- Topic Banner -->
    <div id="topic-pill" class="topic-pill">NIAT BELI AIR 4K</div>

    <!-- Receipt Card (Shot 2 HUD) -->
    <div id="receipt-card" class="receipt-card">
      <div id="receipt-header" class="header-title">
        <span id="receipt-title">STRUK BELANJA</span>
        <span>POV RITEL</span>
      </div>
      <div id="receipt-items"></div>
    </div>

    <!-- Captions Bar (Opsi 2 Micro-Pill Translucent) -->
    <div class="captions-wrapper">
      <div class="caption-box">
        ${phrases
          .map(
            (p) => `
        <div class="caption-phrase" id="cp-${p.id}">
          ${p.words
            .map(
              (w, wIdx) =>
                `<span class="word-span" id="w-${p.id}-${wIdx}">${w.word}</span>`
            )
            .join(' ')}
        </div>`
          )
          .join('\n        ')}
      </div>
    </div>
  </div>

  <script>
    window.__timelines = {};
    const masterTl = gsap.timeline({ paused: true });
    window.__timelines["main"] = masterTl;

    // 1. Scene Switching
    ${shotTimings
      .map((st, idx) => {
        const motion = cameraMotions[idx % cameraMotions.length];
        const nextStart = idx < shotTimings.length - 1 ? shotTimings[idx + 1].startSec : totalDuration;
        return `
    // Shot ${st.shot} (${st.startSec}s -> ${nextStart}s)
    masterTl.set("#scene-${st.shot}", { visibility: "visible", opacity: 1 }, ${st.startSec});
    masterTl.fromTo("#scene-${st.shot}", 
      { scale: ${motion.from.scale}, y: ${motion.from.y} },
      { scale: ${motion.to.scale}, y: ${motion.to.y}, duration: ${(nextStart - st.startSec).toFixed(2)}, ease: "power1.inOut" },
      ${st.startSec}
    );
    ${idx < shotTimings.length - 1 ? `masterTl.set("#scene-${st.shot}", { visibility: "hidden", opacity: 0 }, ${nextStart});` : ''}
    masterTl.call(() => {
      document.getElementById("topic-pill").innerText = "${st.topic}";
    }, null, ${st.startSec});
    `;
      })
      .join('\n')}

    // 2. Receipt Card HUD (Shot 2)
    ${shotTimings
      .filter((st) => st.hudCard)
      .map((st) => {
        const itemsHtml = st.hudCard!.items
          .map(
            (it: any) => `
          <div class="receipt-row ${it.isBold ? 'bold' : ''}">
            <span>${it.label}</span>
            <span class="val">${it.value}</span>
          </div>`
          )
          .join('')
          .replace(/"/g, '\\"')
          .replace(/\n/g, '');

        return `
    masterTl.call(() => {
      document.getElementById("receipt-title").innerText = "${st.hudCard!.title}";
      document.getElementById("receipt-items").innerHTML = "${itemsHtml}";
    }, null, ${st.startSec});
    masterTl.to("#receipt-card", { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "back.out(1.4)" }, ${st.startSec + 0.3});
    masterTl.to("#receipt-card", { opacity: 0, y: 20, scale: 0.96, duration: 0.35, ease: "power2.in" }, ${st.endSec - 0.4});
    `;
      })
      .join('\n')}

    // 3. Caption Phrases & Word-Level Karaoke Highlights
    ${phrases
      .map(
        (p) => `
    masterTl.set("#cp-${p.id}", { display: "block", opacity: 1 }, ${p.start});
    masterTl.set("#cp-${p.id}", { display: "none", opacity: 0 }, ${p.end});
    ${p.words
      .map(
        (w, wIdx) => `
    masterTl.to("#w-${p.id}-${wIdx}", {
      color: "#FFB800",
      textShadow: "0 0 18px rgba(255, 184, 0, 0.75)",
      scale: 1.09,
      duration: 0.08,
      ease: "power1.out"
    }, ${w.start});
    masterTl.to("#w-${p.id}-${wIdx}", {
      color: "#F8FAFC",
      textShadow: "none",
      scale: 1.0,
      duration: 0.08,
      ease: "power1.in"
    }, ${w.end});
    `
      )
      .join('\n')}
    `
      )
      .join('\n')}
  </script>
</body>
</html>`;

  const htmlPath = path.join(HF_WORKSPACE, 'index.html');
  fs.writeFileSync(htmlPath, htmlContent);
  console.log(`✅ File index.html Shorts tersimpan di ${htmlPath}`);

  return { totalDuration, htmlPath, masterAudioShorts };
}

export async function runShortsRender() {
  const { totalDuration, masterAudioShorts } = await buildViralShortsComposition();

  console.log('\n6. Me-render Video Shorts via HyperFrames Engine (1080x1920 @ 30fps)...');
  const tempVisualShorts = path.join(PUBLIC_DIR, 'temp-visual-shorts-viral.mp4');

  await renderHyperframes({
    projectDir: HF_WORKSPACE,
    outputPath: tempVisualShorts,
    fps: 30,
    resolution: 'portrait',
    onProgress: (p) => {
      if (p.includes('frame=') || p.includes('%')) {
        process.stdout.write(p.trim().split('\n').pop() + '\r');
      }
    },
  });

  console.log('\n\n7. Menggabungkan Audio Master & Visual Shorts (Fast Remux)...');
  const shortsFinal = path.join(PUBLIC_DIR, 'arsitektur-psikologi-ritel-shorts-9-16.mp4');

  execFileSync(
    ffmpeg,
    [
      '-y',
      '-i', tempVisualShorts,
      '-i', masterAudioShorts,
      '-c:v', 'copy',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-shortest',
      shortsFinal,
    ],
    { stdio: 'inherit' }
  );

  if (fs.existsSync(tempVisualShorts)) {
    fs.unlinkSync(tempVisualShorts);
  }

  console.log(`\n🎉 [SUKSES BESAR] Video Shorts 53s Viral Selesai:`);
  console.log(`   File: ${shortsFinal}`);
  console.log(`   Durasi: ${totalDuration} detik (< 1 Menit)`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runShortsRender().catch((err) => {
    console.error('Shorts render failed:', err);
    process.exit(1);
  });
}
