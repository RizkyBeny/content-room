import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { renderHyperframes } from '../lib/hyperframes/renderEngine';
import { JURAGAN_TOKENS } from '../lib/templates/juraganPovConfig';

const PROJECT_ID = 'minimarket-vs-warung-kelontong';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio-14shots');
const RIGID_KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes-rigid-14');
const HF_WORKSPACE = path.join(ROOT_DIR, 'hyperframes-workspace', `${PROJECT_ID}-14shots-shorts`);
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

export async function build14ShotsShortsComposition() {
  console.log('========================================================================');
  console.log('📱 [SHORTS 9:16] Membangun Shorts Viral 14-Keyframes (Ultra-Rigid Beat)');
  console.log('   (Format Native 1080x1920 • 14 Precise Shots • Warung Madura Captions)');
  console.log('========================================================================\n');

  const timingsJson = path.join(AUDIO_DIR, 'kelontong-14shots-timings.json');
  if (!fs.existsSync(timingsJson)) {
    throw new Error(`Metadata timing ${timingsJson} tidak ditemukan.`);
  }

  const { totalDuration, shotTimings, phrases } = JSON.parse(
    fs.readFileSync(timingsJson, 'utf-8')
  );

  console.log(`1. Total Durasi Shorts: ${totalDuration} detik (Strictly <= 60s)`);
  console.log(`   Jumlah Shot: ${shotTimings.length} shots (~${(totalDuration / shotTimings.length).toFixed(1)}s per shot)`);

  // Copy images to assets
  console.log('\n2. Menyiapkan 14 artwork 1080x1920 ke workspace assets...');
  for (const st of shotTimings) {
    const src = path.join(RIGID_KEYFRAMES_DIR, st.imageFile);
    const dest = path.join(assetsDir, st.imageFile);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
    } else {
      console.warn(`   ⚠️ Warning: File artwork belum ada di ${src}`);
    }
  }

  // Camera motions for 14 shots: alternating zoom in/out & subtle pans
  const cameraMotions = [
    { from: { scale: 1.00, y: 0 }, to: { scale: 1.04, y: -6 } },
    { from: { scale: 1.05, y: -6 }, to: { scale: 1.01, y: 0 } },
    { from: { scale: 1.00, y: 0 }, to: { scale: 1.05, y: 6 } },
    { from: { scale: 1.04, y: 6 }, to: { scale: 1.00, y: -4 } },
    { from: { scale: 1.00, y: 0 }, to: { scale: 1.04, y: -6 } },
    { from: { scale: 1.05, y: -6 }, to: { scale: 1.01, y: 4 } },
    { from: { scale: 1.00, y: 0 }, to: { scale: 1.04, y: 0 } },
    { from: { scale: 1.05, y: 6 }, to: { scale: 1.00, y: -4 } },
    { from: { scale: 1.00, y: 0 }, to: { scale: 1.04, y: -6 } },
    { from: { scale: 1.05, y: -6 }, to: { scale: 1.01, y: 0 } },
    { from: { scale: 1.00, y: 0 }, to: { scale: 1.05, y: 6 } },
    { from: { scale: 1.05, y: 6 }, to: { scale: 1.00, y: -4 } },
    { from: { scale: 1.00, y: 0 }, to: { scale: 1.04, y: -6 } },
    { from: { scale: 1.05, y: -4 }, to: { scale: 1.00, y: 0 } },
  ];

  console.log('\n3. Mengompilasi HyperFrames HTML (1080x1920 Portrait)...');
  const htmlContent = `<!DOCTYPE html>
<html lang="id" data-resolution="portrait">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=1080, height=1920">
  <title>Minimarket vs Warung Kelontong (14-Shot Viral Shorts 9:16)</title>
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
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      display: block;
    }
    /* Ambient cinematic gradient overlays */
    .vignette-top {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 380px;
      background: linear-gradient(180deg, rgba(9, 12, 18, 0.88) 0%, rgba(9, 12, 18, 0.35) 60%, transparent 100%);
      pointer-events: none;
      z-index: 10;
    }
    .vignette-bottom {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 620px;
      background: linear-gradient(0deg, rgba(9, 12, 18, 0.94) 0%, rgba(9, 12, 18, 0.55) 65%, transparent 100%);
      pointer-events: none;
      z-index: 10;
    }

    /* Channel Identity Badge */
    .channel-badge {
      position: absolute;
      top: 75px;
      left: 55px;
      z-index: 25;
      display: flex;
      align-items: center;
      gap: 12px;
      background: rgba(14, 18, 24, 0.85);
      border: 1px solid rgba(229, 169, 60, 0.45);
      backdrop-filter: blur(12px);
      padding: 10px 20px;
      border-radius: 999px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.5);
    }
    .channel-dot {
      width: 12px;
      height: 12px;
      background: #E5A93C;
      border-radius: 50%;
      box-shadow: 0 0 10px #E5A93C;
    }
    .channel-title {
      font-size: 20px;
      font-weight: 800;
      letter-spacing: 1.5px;
      color: #F8FAFC;
      text-transform: uppercase;
      font-family: 'Space Grotesk', sans-serif;
    }

    /* Dynamic Topic Pill */
    .topic-pill {
      position: absolute;
      top: 145px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 25;
      background: rgba(229, 169, 60, 0.15);
      border: 1.5px solid rgba(229, 169, 60, 0.8);
      backdrop-filter: blur(16px);
      padding: 12px 28px;
      border-radius: 999px;
      display: flex;
      align-items: center;
      gap: 10px;
      box-shadow: 0 8px 32px rgba(229, 169, 60, 0.25);
    }
    .topic-text {
      font-size: 24px;
      font-weight: 900;
      letter-spacing: 1.2px;
      color: #E5A93C;
      text-transform: uppercase;
      font-family: 'Space Grotesk', sans-serif;
    }

    /* Interactive HUD Card (Shot 8: Buku Kasbon Kultural) */
    .hud-card {
      position: absolute;
      bottom: 580px;
      left: 50%;
      transform: translateX(-50%) scale(0.95);
      opacity: 0;
      width: 960px;
      background: rgba(14, 18, 24, 0.95);
      border: 2px solid rgba(229, 169, 60, 0.75);
      border-radius: 24px;
      padding: 28px 36px;
      z-index: 28;
      backdrop-filter: blur(20px);
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.8), 0 0 40px rgba(229, 169, 60, 0.2);
    }
    .hud-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1.5px solid rgba(229, 169, 60, 0.3);
      padding-bottom: 14px;
      margin-bottom: 18px;
    }
    .hud-title {
      font-family: 'Space Grotesk', sans-serif;
      font-size: 26px;
      font-weight: 800;
      color: #E5A93C;
      letter-spacing: 1px;
    }
    .hud-badge {
      font-family: 'JetBrains Mono', monospace;
      font-size: 18px;
      font-weight: 700;
      background: rgba(46, 204, 113, 0.2);
      border: 1px solid #2ECC71;
      color: #2ECC71;
      padding: 4px 14px;
      border-radius: 8px;
    }
    .hud-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      font-size: 22px;
      font-weight: 700;
      color: #F8FAFC;
    }
    .hud-row.total {
      margin-top: 8px;
      padding-top: 14px;
      border-top: 2px dashed rgba(229, 169, 60, 0.5);
      border-bottom: none;
      font-size: 26px;
      font-weight: 900;
      color: #E5A93C;
    }

    /* Subtitles / Autocaption Karaoke - Minimalist 2-Word Micro-Pill (100% Image 2 Parity) */
    .captions-wrapper {
      position: absolute;
      bottom: 340px;
      left: 0;
      width: 100%;
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 30;
      pointer-events: none;
      text-align: center;
    }
    .caption-pill {
      display: none;
      opacity: 0;
      background: rgba(14, 18, 24, 0.85);
      border: 1.5px solid rgba(255, 255, 255, 0.16);
      border-radius: 999px;
      padding: 10px 28px;
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.75);
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 34px;
      font-weight: 800;
      line-height: 1.25;
      letter-spacing: 0.2px;
      color: #F8FAFC;
      white-space: nowrap;
      text-align: center;
      transform-origin: center center;
    }
    .word-span {
      display: inline-block;
      margin: 0 5px;
      color: rgba(248, 250, 252, 0.88);
      font-weight: 800;
      transform-origin: center center;
    }
  </style>
</head>
<body data-duration="${totalDuration}">
  <div class="stage" id="root" data-composition-id="main" data-start="0" data-duration="${totalDuration}" data-width="1080" data-height="1920">
    <!-- 14 Shot Layers -->
    ${shotTimings
      .map(
        (st: any, idx: number) => `
    <div class="shot-layer" id="shot-${st.shot}">
      <img class="shot-img" src="assets/${st.imageFile}" alt="Shot ${st.shot}" />
    </div>`
      )
      .join('')}

    <!-- Cinematic Vignettes -->
    <div class="vignette-top"></div>
    <div class="vignette-bottom"></div>

    <!-- Juragan POV Badge -->
    <div class="channel-badge">
      <div class="channel-dot"></div>
      <div class="channel-title">Juragan POV • Riset Lapangan</div>
    </div>

    <!-- Dynamic Topic Pill -->
    <div class="topic-pill">
      <div class="topic-text" id="topic-label">${shotTimings[0].topic}</div>
    </div>

    <!-- Interactive HUD Card (Shot 8: Buku Kasbon Kultural) -->
    <div class="hud-card" id="hud-kasbon">
      <div class="hud-header">
        <div class="hud-title">BUKU BON KAS KULTURAL</div>
        <div class="hud-badge">SALING PERCAYA</div>
      </div>
      <div class="hud-row">
        <span>Telur 2 butir + Royco (Bu Joko)</span>
        <span style="color: #2ECC71;">Rp 6.000</span>
      </div>
      <div class="hud-row">
        <span>Beras 1 Liter (Pak RT)</span>
        <span style="color: #2ECC71;">Rp 14.000</span>
      </div>
      <div class="hud-row">
        <span>Rokok Ketengan 3 btg (Dimas)</span>
        <span style="color: #2ECC71;">Rp 9.000</span>
      </div>
      <div class="hud-row total">
        <span>TOTAL KASBON MINGGUAN</span>
        <span>Rp 185.000</span>
      </div>
    </div>

    <!-- Captions Bar (Minimalist 2-Word Micro-Pill Capsule) -->
    <div class="captions-wrapper">
      ${phrases
        .map(
          (p: any) => `
      <div class="caption-pill" id="cp-${p.id}">
        ${p.words
          .map(
            (w: any, wIdx: number) => `
        <span class="word-span" id="w-${p.id}-${wIdx}">${w.word}</span>`
          )
          .join(' ')}
      </div>`
        )
        .join('\n      ')}
    </div>
  </div>

  <script>
    const tl = gsap.timeline({ paused: true });

    // GSAP Animation for 14 Shots
    ${shotTimings
      .map((st: any, idx: number) => {
        const cam = cameraMotions[idx % cameraMotions.length];
        const isFirst = idx === 0;
        const fadeIn = isFirst ? 0 : 0.22;
        return `
    // Shot ${st.shot} (${st.topic} • ${st.start.toFixed(2)}s - ${st.end.toFixed(2)}s)
    tl.to('#shot-${st.shot}', {
      opacity: 1,
      duration: ${fadeIn},
      ease: 'power2.out',
      onStart: () => {
        document.getElementById('topic-label').innerText = ${JSON.stringify(st.topic)};
      }
    }, ${st.start.toFixed(2)});

    tl.fromTo('#shot-${st.shot} img', {
      scale: ${cam.from.scale},
      y: ${cam.from.y}
    }, {
      scale: ${cam.to.scale},
      y: ${cam.to.y},
      duration: ${(st.duration + (idx < shotTimings.length - 1 ? 0.25 : 0)).toFixed(2)},
      ease: 'none'
    }, ${st.start.toFixed(2)});

    ${
      idx < shotTimings.length - 1
        ? `
    tl.to('#shot-${st.shot}', {
      opacity: 0,
      duration: 0.22,
      ease: 'power2.in'
    }, ${(st.end - 0.22).toFixed(2)});`
        : ''
    }
    `;
      })
      .join('\n')}

    // HUD Card Animation (Shot 8: Buku Kasbon Kultural)
    ${(() => {
      const shot8 = shotTimings.find((s: any) => s.shot === 8);
      if (shot8) {
        return `
    tl.fromTo('#hud-kasbon', {
      opacity: 0,
      y: 35,
      scale: 0.94
    }, {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.45,
      ease: 'back.out(1.5)'
    }, ${shot8.start.toFixed(2)});

    tl.to('#hud-kasbon', {
      opacity: 0,
      y: -25,
      scale: 0.96,
      duration: 0.35,
      ease: 'power2.in'
    }, ${(shot8.end - 0.35).toFixed(2)});
    `;
      }
      return '';
    })()}

    // Phrases & Karaoke Word Synchronizations (Minimalist 2-Word Micro-Pills)
    ${phrases
      .map((p: any) => {
        let code = `
    // Phrase ${p.id}: "${p.text}" (${p.start.toFixed(2)}s - ${p.end.toFixed(2)}s)
    tl.set('#cp-${p.id}', { display: 'inline-block', opacity: 1 }, ${p.start.toFixed(2)});
    tl.set('#cp-${p.id}', { display: 'none', opacity: 0 }, ${p.end.toFixed(2)});
    `;

        p.words.forEach((w: any, wIdx: number) => {
          code += `
    tl.set('#w-${p.id}-${wIdx}', { color: '#FFB800', fontWeight: '900', scale: 1.06, textShadow: '0 0 14px rgba(255, 184, 0, 0.65)' }, ${w.start.toFixed(2)});
    tl.set('#w-${p.id}-${wIdx}', { color: 'rgba(248, 250, 252, 0.88)', fontWeight: '800', scale: 1.0, textShadow: 'none' }, ${w.end.toFixed(2)});
    `;
        });
        return code;
      })
      .join('\n')}

    // Window Expose for HyperFrames frame-by-frame puppeteer renderer
    window.__totalDuration = ${totalDuration};
    window.__duration = ${totalDuration};
    window.__timelines = {};
    window.__timelines["main"] = tl;
    window.__timelines[0] = tl;
    window.__gsapTimeline = tl;
    window.__seekTimeline = function(timeSec) {
      tl.seek(timeSec);
    };
    window.__renderFrame = (timeInSeconds) => {
      tl.seek(timeInSeconds);
    };
  </script>
</body>
</html>`;

  const htmlPath = path.join(HF_WORKSPACE, 'index.html');
  fs.writeFileSync(htmlPath, htmlContent);
  console.log(`✅ HyperFrames HTML siap di: ${htmlPath}`);

  // 4. Render with HyperFrames Engine
  console.log('\n4. Menjalankan HyperFrames Render Engine (1080x1920 @ 30fps)...');
  const tempVideo = path.join(HF_WORKSPACE, 'raw-render.mp4');
  const finalVideo = path.join(PUBLIC_DIR, 'minimarket-vs-warung-kelontong-14shots-shorts.mp4');

  await renderHyperframes({
    projectDir: HF_WORKSPACE,
    outputPath: tempVideo,
    fps: 30,
    width: 1080,
    height: 1920,
    duration: totalDuration,
  });

  // 5. Fast remux with mastered audio
  const masterAudio = path.join(PUBLIC_DIR, 'kelontong-14shots-master-audio.mp3');
  console.log('\n5. Fast remux video dengan audio master...');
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

  console.log(`\n🎉 [SUKSES BESAR] Video Viral 14-Keyframe Selesai:`);
  console.log(`   📁 Output: ${finalVideo}`);
  return { finalVideo, totalDuration };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  build14ShotsShortsComposition().catch((err) => {
    console.error('Render failed:', err);
    process.exit(1);
  });
}
