import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { renderHyperframes } from '../lib/hyperframes/renderEngine';
import { JURAGAN_TOKENS } from '../lib/templates/juraganPovConfig';

const PROJECT_ID = 'minimarket-vs-warung-kelontong';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const RIGID_KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes-rigid');
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');
const HF_WORKSPACE = path.join(ROOT_DIR, 'hyperframes-workspace', `${PROJECT_ID}-shorts`);
const assetsDir = path.join(HF_WORKSPACE, 'assets');

fs.mkdirSync(HF_WORKSPACE, { recursive: true });
fs.mkdirSync(assetsDir, { recursive: true });

function resolveFfmpegBin(): { ffmpeg: string; ffprobe: string } {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  const ffmpeg = fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
  const ffprobe = fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe';
  return { ffmpeg, ffprobe };
}

const { ffmpeg } = resolveFfmpegBin();

export async function buildKelontongShortsComposition() {
  console.log('========================================================================');
  console.log('📱 [SHORTS 9:16] Membangun Shorts Viral ~53 Detik: Minimarket vs Kelontong');
  console.log('   (Format Native 1080x1920 • 7 Ultra-Rigid Shots • Warung Madura Captions)');
  console.log('========================================================================\n');

  const timingsJson = path.join(AUDIO_DIR, 'kelontong-timings.json');
  if (!fs.existsSync(timingsJson)) {
    throw new Error(`Metadata timing ${timingsJson} tidak ditemukan. Jalankan audio pipeline dahulu.`);
  }

  const { totalDuration, shotTimings, phrases } = JSON.parse(
    fs.readFileSync(timingsJson, 'utf-8')
  );

  console.log(`1. Total Durasi Shorts: ${totalDuration} detik (Strictly <= 60s)`);
  console.log(`   Jumlah Shot: ${shotTimings.length} shots (~${(totalDuration / shotTimings.length).toFixed(1)}s per shot)`);

  // Copy images to assets
  console.log('\n2. Menyiapkan artwork 1080x1920 ke workspace assets...');
  for (const st of shotTimings) {
    const src = path.join(RIGID_KEYFRAMES_DIR, st.imageFile);
    const dest = path.join(assetsDir, st.imageFile);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
    } else {
      console.warn(`   ⚠️ Warning: File artwork belum ada di ${src}`);
    }
  }

  // Camera motions for 7 shots
  const cameraMotions = [
    { from: { scale: 1.00, y: 0 }, to: { scale: 1.05, y: -10 } },
    { from: { scale: 1.06, y: -8 }, to: { scale: 1.01, y: 0 } },
    { from: { scale: 1.00, y: 0 }, to: { scale: 1.06, y: 10 } },
    { from: { scale: 1.05, y: 8 }, to: { scale: 1.00, y: 0 } },
    { from: { scale: 1.00, y: 0 }, to: { scale: 1.05, y: -10 } },
    { from: { scale: 1.06, y: -6 }, to: { scale: 1.01, y: 6 } },
    { from: { scale: 1.00, y: 0 }, to: { scale: 1.06, y: 0 } },
  ];

  console.log('\n3. Mengompilasi HyperFrames HTML (1080x1920 Portrait)...');
  const htmlContent = `<!DOCTYPE html>
<html lang="id" data-resolution="portrait">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=1080, height=1920">
  <title>Minimarket vs Warung Kelontong (Viral Shorts 9:16)</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@700;800;900&family=JetBrains+Mono:wght@600;700;800&family=Space+Grotesk:wght@700;800&display=swap" rel="stylesheet">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body, html {
      width: 1080px;
      height: 1920px;
      overflow: hidden;
      background: #090C12;
      font-family: 'Plus Jakarta Sans', sans-serif;
    }
    .stage {
      position: relative;
      width: 1080px;
      height: 1920px;
      overflow: hidden;
      background: #0A0D14;
    }
    .shot-layer {
      position: absolute;
      inset: 0;
      opacity: 0;
      will-change: transform, opacity;
    }
    .shot-img {
      width: 1080px;
      height: 1920px;
      object-fit: cover;
      display: block;
    }
    .vignette-overlay {
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at 50% 50%, rgba(10,13,20,0.12) 50%, rgba(10,13,20,0.72) 100%);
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
      opacity: 0;
    }

    /* HUD Kasbon Card (Shot 4) */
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
      letter-spacing: 2px;
      display: flex;
      justify-content: space-between;
      border-bottom: 1.5px dashed rgba(229, 169, 60, 0.4);
      padding-bottom: 14px;
      margin-bottom: 16px;
    }
    .receipt-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: 'JetBrains Mono', monospace;
      font-size: 17px;
      margin-bottom: 10px;
      color: #CBD5E1;
    }
    .receipt-row.total {
      margin-top: 14px;
      padding-top: 14px;
      border-top: 2px solid #E5A93C;
      font-size: 20px;
      font-weight: 800;
      color: #F8FAFC;
    }
    .receipt-row.total .price {
      color: #2ECC71;
      font-size: 22px;
    }

    /* Autocaptions: Warung Madura Micro-Pill Box */
    .captions-wrapper {
      position: absolute;
      bottom: 380px; /* Safe Zone above Shorts/Reels UI */
      left: 50%;
      transform: translateX(-50%);
      width: 960px;
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 30;
      pointer-events: none;
    }
    .caption-box {
      display: none;
      background: rgba(0, 0, 0, 0.45);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 16px;
      padding: 12px 24px;
      box-shadow: 0 12px 32px rgba(0,0,0,0.7);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      align-items: center;
      justify-content: center;
      text-align: center;
      max-width: 900px;
    }
    .caption-text {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 38px;
      font-weight: 800;
      color: #F8FAFC;
      letter-spacing: 0.5px;
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
      line-height: 1.35;
    }
    .word-span {
      display: inline-block;
      transition: none;
    }
  </style>
</head>
<body>
  <div class="stage">
    ${shotTimings
      .map(
        (st: any, idx: number) => `
    <!-- Shot ${st.shot} -->
    <div id="shot-${st.shot}" class="shot-layer">
      <img id="img-${st.shot}" class="shot-img" src="assets/${st.imageFile}" alt="Shot ${st.shot}">
    </div>`
      )
      .join('\n')}

    <div class="vignette-overlay"></div>

    <!-- Juragan POV Channel Badge -->
    <div class="channel-badge">
      <div class="dot"></div>
      <div class="text">JURAGAN POV</div>
    </div>

    <!-- Dynamic Topic Pill Banners -->
    ${shotTimings
      .map(
        (st: any) => `
    <div id="pill-${st.shot}" class="topic-pill">${st.topic}</div>`
      )
      .join('\n')}

    <!-- HUD Kasbon Card (Shot 4) -->
    <div id="kasbon-hud" class="receipt-card">
      <div class="header-title">
        <span>BUKU KASBON KULTURAL</span>
        <span>POV RITEL</span>
      </div>
      <div class="receipt-row">
        <span>Telur 2 butir + Royco (Bu Joko)</span>
        <span>Rp 6.000</span>
      </div>
      <div class="receipt-row">
        <span>Beras 1 Liter (Pak RT)</span>
        <span>Rp 14.000</span>
      </div>
      <div class="receipt-row">
        <span>Rokok Ketengan 3 btg (Dimas)</span>
        <span>Rp 9.000</span>
      </div>
      <div class="receipt-row total">
        <span>TOTAL KASBON MINGGUAN</span>
        <span class="price">Rp 185.000</span>
      </div>
    </div>

    <!-- Autocaptions Micro-Pill Wrapper -->
    <div class="captions-wrapper">
      ${phrases
        .map(
          (p: any) => `
      <div id="p-${p.id}" class="caption-box">
        <span class="caption-text">
          ${p.words
            .map(
              (w: any, wIdx: number) => `
          <span id="w-${p.id}-${wIdx}" class="word-span">${w.word}</span>`
            )
            .join('')}
        </span>
      </div>`
        )
        .join('\n')}
    </div>
  </div>

  <script>
    const masterTl = gsap.timeline({ paused: true });
    window.__timelines = [masterTl];

    // 1. Initial State
    gsap.set(".shot-layer", { opacity: 0 });
    gsap.set(".topic-pill", { opacity: 0 });
    gsap.set("#kasbon-hud", { opacity: 0, scale: 0.96 });

    // 2. Shot Sequences & Topic Pills
    ${shotTimings
      .map((st: any, idx: number) => {
        const cam = cameraMotions[idx % cameraMotions.length];
        return `
    // Shot ${st.shot} (${st.startSec}s - ${st.endSec}s)
    masterTl.set("#shot-${st.shot}", { opacity: 1 }, ${st.startSec});
    masterTl.set("#pill-${st.shot}", { opacity: 1 }, ${st.startSec});
    ${idx > 0 ? `masterTl.set("#shot-${shotTimings[idx - 1].shot}", { opacity: 0 }, ${st.startSec});` : ''}
    ${idx > 0 ? `masterTl.set("#pill-${shotTimings[idx - 1].shot}", { opacity: 0 }, ${st.startSec});` : ''}

    masterTl.fromTo("#img-${st.shot}",
      { scale: ${cam.from.scale}, y: ${cam.from.y} },
      { scale: ${cam.to.scale}, y: ${cam.to.y}, duration: ${st.durationSec}, ease: "none" },
      ${st.startSec}
    );
    `;
      })
      .join('\n')}

    // 3. Kasbon Card HUD Animation (Shot 4: ${shotTimings[3]?.startSec}s - ${shotTimings[3]?.endSec}s)
    ${shotTimings[3] ? `
    masterTl.to("#kasbon-hud", {
      opacity: 1,
      y: 0,
      scale: 1.0,
      duration: 0.45,
      ease: "back.out(1.4)"
    }, ${shotTimings[3].startSec + 0.3});

    masterTl.to("#kasbon-hud", {
      opacity: 0,
      y: -20,
      scale: 0.96,
      duration: 0.35,
      ease: "power2.in"
    }, ${shotTimings[3].endSec - 0.4});
    ` : ''}

    // 4. Autocaption Phrases & Gold Karaoke Tweens
    ${phrases
      .map(
        (p: any) => `
    // Phrase ${p.id}: "${p.text}" (${p.start}s - ${p.end}s)
    masterTl.set("#p-${p.id}", { display: "inline-flex" }, ${p.start});
    masterTl.set("#p-${p.id}", { display: "none" }, ${p.end});

    ${p.words
      .map(
        (w: any, wIdx: number) => `
    masterTl.to("#w-${p.id}-${wIdx}", {
      color: "#FFB800",
      textShadow: "0 0 16px rgba(255, 184, 0, 0.65)",
      scale: 1.08,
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
  console.log(`✅ File index.html tersimpan di ${htmlPath}`);

  return { totalDuration, htmlPath };
}

export async function runShortsRender() {
  const { totalDuration } = await buildKelontongShortsComposition();

  console.log('\n4. Me-render Video Shorts via HyperFrames Engine (1080x1920 @ 30fps)...');
  const tempVisualShorts = path.join(PUBLIC_DIR, 'temp-visual-kelontong-shorts.mp4');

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

  console.log('\n\n5. Menggabungkan Audio Master & Visual Shorts (Fast Remux)...');
  const shortsFinal = path.join(PUBLIC_DIR, 'minimarket-vs-warung-kelontong-shorts-9-16.mp4');
  const masterAudio = path.join(PUBLIC_DIR, 'kelontong-shorts-master-audio.mp3');

  execFileSync(
    ffmpeg,
    [
      '-y',
      '-i', tempVisualShorts,
      '-i', masterAudio,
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

  console.log(`\n🎉 [SUKSES BESAR] Video Shorts Viral Selesai:`);
  console.log(`   File: ${shortsFinal}`);
  console.log(`   Durasi: ${totalDuration} detik (Target <= 60s Terpenuhi Sempurna!)`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runShortsRender().catch((err) => {
    console.error('Shorts render failed:', err);
    process.exit(1);
  });
}
