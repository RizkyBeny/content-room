import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { renderHyperframes } from '../lib/hyperframes/renderEngine';

const PROJECT_ID = 'minimarket-vs-warung-kelontong-longform';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const HF_WORKSPACE = path.join(ROOT_DIR, 'hyperframes-workspace', PROJECT_ID);
const KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes');
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');
const ASSETS_DIR = path.join(HF_WORKSPACE, 'assets');

fs.mkdirSync(PUBLIC_DIR, { recursive: true });
fs.mkdirSync(HF_WORKSPACE, { recursive: true });
fs.mkdirSync(ASSETS_DIR, { recursive: true });
fs.mkdirSync(KEYFRAMES_DIR, { recursive: true });

function resolveFfmpegBin(): { ffmpeg: string; ffprobe: string } {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  const ffmpeg = fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
  const ffprobe = fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe';
  return { ffmpeg, ffprobe };
}

const { ffmpeg, ffprobe } = resolveFfmpegBin();

export async function buildLongformComposition(): Promise<{
  totalDuration: number;
  htmlPath: string;
}> {
  console.log('========================================================================');
  console.log('🎬 [LONGFORM 16:9] Membangun Master Video 20 Scenes (Widescreen 1080p)');
  console.log('   (1920x1080 • 5 Babak • HUD Widgets • Bottom 48px Translucent Captions)');
  console.log('========================================================================\n');

  const timingsJson = path.join(AUDIO_DIR, 'kelontong-longform-timings.json');
  if (!fs.existsSync(timingsJson)) {
    throw new Error(`Metadata timings ${timingsJson} belum dibuat. Jalankan pipeline-kelontong-longform.ts terlebih dahulu.`);
  }

  const { totalDuration, sentenceTimings, phrases } = JSON.parse(
    fs.readFileSync(timingsJson, 'utf-8')
  );

  console.log(`1. Total Durasi: ${totalDuration} detik (~${(totalDuration / 60).toFixed(1)} menit)`);
  console.log(`2. Jumlah Scene: ${sentenceTimings.length} scenes`);

  // Copy images to assets (fallback if generated or placeholders)
  for (const st of sentenceTimings) {
    const src = path.join(KEYFRAMES_DIR, st.imageFile);
    const dest = path.join(ASSETS_DIR, st.imageFile);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
    }
  }

  const cameraMotions = [
    { from: { scale: 1.00, y: 0 }, to: { scale: 1.04, y: -4 } },
    { from: { scale: 1.05, y: -4 }, to: { scale: 1.01, y: 0 } },
    { from: { scale: 1.01, y: 0 }, to: { scale: 1.04, y: 4 } },
    { from: { scale: 1.04, y: 4 }, to: { scale: 1.00, y: 0 } },
  ];

  const htmlContent = `<!DOCTYPE html>
<html lang="id" data-resolution="landscape">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=1920, height=1080">
  <title>Minimarket vs Warung Kelontong - Longform 16:9 Master</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;700;800;900&family=JetBrains+Mono:wght@500;700;800&family=Space+Grotesk:wght@600;700;800&display=swap" rel="stylesheet">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1920px;
      height: 1080px;
      overflow: hidden;
      background: #0A0D14;
      font-family: 'Plus Jakarta Sans', sans-serif;
      color: #F8FAFC;
    }
    #root {
      position: relative;
      width: 1920px;
      height: 1080px;
      overflow: hidden;
    }

    /* 20 Image Layers (16:9 Dead-Center Framing) */
    .scene-layer {
      position: absolute;
      top: 0;
      left: 0;
      width: 1920px;
      height: 1080px;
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

    /* Cinematic Radial Vignette */
    .vignette-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 1920px;
      height: 1080px;
      background: radial-gradient(circle at 50% 50%, rgba(10,13,20,0.15) 55%, rgba(10,13,20,0.75) 100%);
      pointer-events: none;
      z-index: 10;
    }

    /* Top Left Channel Badge */
    .channel-badge {
      position: absolute;
      top: 40px;
      left: 54px;
      background: rgba(14, 18, 24, 0.90);
      border: 1px solid rgba(229, 169, 60, 0.45);
      border-radius: 999px;
      padding: 9px 20px 9px 16px;
      display: flex;
      align-items: center;
      gap: 10px;
      backdrop-filter: blur(12px);
      box-shadow: 0 8px 24px rgba(0,0,0,0.65);
      z-index: 25;
    }
    .channel-badge .dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #E5A93C;
      box-shadow: 0 0 10px #E5A93C;
    }
    .channel-badge .text {
      font-family: 'Space Grotesk', sans-serif;
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 2px;
      color: #F8FAFC;
      text-transform: uppercase;
    }

    /* Top Right Topic Pill */
    .topic-pill {
      position: absolute;
      top: 40px;
      right: 54px;
      background: rgba(14, 18, 24, 0.90);
      border: 1.5px solid #E5A93C;
      color: #E5A93C;
      padding: 8px 22px;
      border-radius: 8px;
      font-family: 'Space Grotesk', sans-serif;
      font-size: 14px;
      font-weight: 800;
      letter-spacing: 2px;
      text-transform: uppercase;
      box-shadow: 0 8px 24px rgba(0,0,0,0.65), 0 0 14px rgba(229,169,60,0.20);
      z-index: 25;
      backdrop-filter: blur(12px);
    }

    /* Bottom Left Interactive HUD Card */
    .hud-card {
      position: absolute;
      bottom: 95px;
      left: 54px;
      width: 460px;
      background: rgba(14, 18, 24, 0.94);
      border: 1.5px solid rgba(229, 169, 60, 0.65);
      border-radius: 16px;
      padding: 22px 28px;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.8), 0 0 24px rgba(229, 169, 60, 0.15);
      z-index: 26;
      backdrop-filter: blur(16px);
      opacity: 0;
      transform: translateY(20px) scale(0.96);
    }
    .hud-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 12px;
      margin-bottom: 14px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    }
    .hud-title {
      font-family: 'Space Grotesk', sans-serif;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 1.5px;
      color: #E5A93C;
      text-transform: uppercase;
    }
    .hud-badge {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      font-weight: 700;
      background: rgba(46, 204, 113, 0.18);
      border: 1px solid #2ECC71;
      color: #2ECC71;
      padding: 3px 10px;
      border-radius: 6px;
    }
    .hud-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 15px;
      color: #CBD5E1;
    }
    .hud-row.bold {
      font-weight: 800;
      color: #F8FAFC;
      border-top: 1px solid rgba(255, 255, 255, 0.14);
      padding-top: 12px;
      margin-top: 14px;
      margin-bottom: 0;
      font-size: 16px;
    }
    .hud-row .val {
      color: #2ECC71;
      font-weight: 700;
      text-align: right;
    }
    .hud-row.bold .val {
      color: #E5A93C;
      font-size: 17px;
    }

    /* Bottom Centered Subtitle Micro-Pills (16:9 Safe Area) */
    .captions-wrapper {
      position: absolute;
      bottom: 48px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 30;
      pointer-events: none;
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
      font-size: 26px;
      font-weight: 800;
      color: #F8FAFC;
      white-space: nowrap;
      text-align: center;
    }
    .word-span {
      display: inline-block;
      margin: 0 4px;
      color: rgba(248, 250, 252, 0.88);
      font-weight: 800;
      transform-origin: center center;
    }
  </style>
</head>
<body>
  <div id="root" class="clip" data-composition-id="main" data-width="1920" data-height="1080" data-duration="${totalDuration}">
    <!-- 20 Visual Scene Layers -->
    ${sentenceTimings
      .map(
        (st: any) => `
    <div id="scene-${st.sentenceIdx}" class="scene-layer">
      <img src="assets/${st.imageFile}" alt="Scene ${st.sentenceIdx}">
    </div>`
      )
      .join('\n')}

    <div class="vignette-overlay"></div>

    <!-- Top Badge & Dynamic Topic Pill -->
    <div class="channel-badge">
      <div class="dot"></div>
      <div class="text">JURAGAN POV • INVESTIGASI BISNIS RAKYAT</div>
    </div>
    <div id="topic-pill" class="topic-pill">${sentenceTimings[0].topKeyword}</div>

    <!-- Interactive HUD Card (Bottom Left) -->
    <div id="hud-card" class="hud-card">
      <div class="hud-header">
        <div id="hud-title" class="hud-title">HUD CARD</div>
        <div class="hud-badge">ANALISIS DATA</div>
      </div>
      <div id="hud-items"></div>
    </div>

    <!-- Captions Micro-Pill (Bottom Center 48px) -->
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
    window.__timelines = {};
    const tl = gsap.timeline({ paused: true });
    window.__timelines["main"] = tl;
    window.__timelines[0] = tl;
    window.__gsapTimeline = tl;
    window.__totalDuration = ${totalDuration};

    // 1. Scene Switching & Smooth Camera Push
    ${sentenceTimings
      .map((st: any, idx: number) => {
        const cam = cameraMotions[idx % cameraMotions.length];
        const nextStart = idx < sentenceTimings.length - 1 ? sentenceTimings[idx + 1].startSec : totalDuration;
        return `
    // Scene ${st.sentenceIdx}: "${st.topKeyword}" (${st.startSec}s - ${st.endSec}s)
    tl.set("#scene-${st.sentenceIdx}", { visibility: "visible", opacity: 1 }, ${st.startSec});
    tl.fromTo("#scene-${st.sentenceIdx}",
      { scale: ${cam.from.scale}, y: ${cam.from.y} },
      { scale: ${cam.to.scale}, y: ${cam.to.y}, duration: ${(nextStart - st.startSec).toFixed(2)}, ease: "power1.inOut" },
      ${st.startSec}
    );
    ${idx < sentenceTimings.length - 1 ? `tl.set("#scene-${st.sentenceIdx}", { visibility: "hidden", opacity: 0 }, ${nextStart});` : ''}
    tl.call(() => {
      document.getElementById("topic-pill").innerText = "${st.topKeyword}";
    }, null, ${st.startSec});
    `;
      })
      .join('\n')}

    // 2. Interactive HUD Cards (Scene 5, 10, 14)
    ${sentenceTimings
      .filter((st: any) => st.hudCard)
      .map((st: any) => {
        const itemsHtml = st.hudCard.items
          .map(
            (it: any) => `
          <div class="hud-row ${it.isBold ? 'bold' : ''}">
            <span>${it.label}</span>
            <span class="val">${it.value}</span>
          </div>`
          )
          .join('')
          .replace(/"/g, '\\"')
          .replace(/\n/g, '');

        return `
    tl.call(() => {
      document.getElementById("hud-title").innerText = "${st.hudCard.title}";
      document.getElementById("hud-items").innerHTML = "${itemsHtml}";
    }, null, ${st.startSec});
    tl.to("#hud-card", { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "back.out(1.4)" }, ${st.startSec + 0.3});
    tl.to("#hud-card", { opacity: 0, y: 20, scale: 0.96, duration: 0.35, ease: "power2.in" }, ${st.endSec - 0.4});
    `;
      })
      .join('\n')}

    // 3. Captions & Karaoke Highlighting
    ${phrases
      .map(
        (p: any) => `
    tl.set("#cp-${p.id}", { display: "inline-block", opacity: 1 }, ${p.start});
    tl.set("#cp-${p.id}", { display: "none", opacity: 0 }, ${p.end});
    ${p.words
      .map(
        (w: any, wIdx: number) => `
    tl.to("#w-${p.id}-${wIdx}", {
      color: "#FFB800",
      scale: 1.06,
      textShadow: "0 0 14px rgba(255, 184, 0, 0.65)",
      fontWeight: "900",
      duration: 0.08
    }, ${w.start});
    tl.to("#w-${p.id}-${wIdx}", {
      color: "rgba(248, 250, 252, 0.88)",
      scale: 1.0,
      textShadow: "none",
      fontWeight: "800",
      duration: 0.08
    }, ${w.end});
    `
      )
      .join('\n')}
    `
      )
      .join('\n')}

    window.__seekTimeline = function(timeSec) { tl.seek(timeSec); };
    window.__renderFrame = function(timeSec) { tl.seek(timeSec); };
  </script>
</body>
</html>`;

  const htmlPath = path.join(HF_WORKSPACE, 'index.html');
  fs.writeFileSync(htmlPath, htmlContent);
  console.log(`✅ File index.html Longform siap di: ${htmlPath}`);

  return { totalDuration, htmlPath };
}

export async function runLongformRender(): Promise<string> {
  const { totalDuration } = await buildLongformComposition();
  const tempVideo = path.join(HF_WORKSPACE, 'raw-longform-render.mp4');
  const finalVideo = path.join(PUBLIC_DIR, 'minimarket-vs-warung-kelontong-longform-16-9.mp4');
  const masterAudio = path.join(PUBLIC_DIR, 'kelontong-longform-master-audio.mp3');

  console.log('\n🚀 Menjalankan HyperFrames Render Engine (1920x1080 @ 30fps)...');
  await renderHyperframes({
    projectDir: HF_WORKSPACE,
    outputPath: tempVideo,
    fps: 30,
    resolution: 'landscape',
  });

  console.log('\n🎵 Fast remux video dengan audio master...');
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

  console.log(`\n🎉 [SELESAI] Master Video Longform 16:9 siap di: ${finalVideo}`);
  return finalVideo;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  buildLongformComposition().catch((err) => {
    console.error('Render setup failed:', err);
    process.exit(1);
  });
}
