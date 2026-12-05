import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { renderHyperframes } from '../lib/hyperframes/renderEngine';
import { JURAGAN_TOKENS } from '../lib/templates/juraganPovConfig';

const PROJECT_ID = 'cuan-chaos-cicilan-0-persen';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');
const KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes');
const HF_WORKSPACE = path.join(ROOT_DIR, 'hyperframes-workspace', PROJECT_ID);
const ASSETS_DIR = path.join(HF_WORKSPACE, 'assets');

fs.mkdirSync(HF_WORKSPACE, { recursive: true });
fs.mkdirSync(ASSETS_DIR, { recursive: true });

function resolveFfmpegBin(): { ffmpeg: string; ffprobe: string } {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  const ffmpeg = fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
  const ffprobe = fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe';
  return { ffmpeg, ffprobe };
}

const { ffmpeg } = resolveFfmpegBin();

export async function renderCuanChaosShorts() {
  console.log('========================================================================');
  console.log('📱 [@cuan.chaos 9:16] Rendering 9 Rigid Keyframes + 2-Word Minimal Pills');
  console.log('========================================================================\n');

  const timingsJson = path.join(AUDIO_DIR, 'timings.json');
  const { totalDuration, shotTimings, phrases } = JSON.parse(fs.readFileSync(timingsJson, 'utf-8'));

  for (const st of shotTimings) {
    const src = path.join(KEYFRAMES_DIR, st.imageFile);
    const dest = path.join(ASSETS_DIR, st.imageFile);
    if (fs.existsSync(src)) fs.copyFileSync(src, dest);
  }

  const cameraMotions = [
    { from: { scale: 1.0, y: 0 }, to: { scale: 1.06, y: -6 } },
    { from: { scale: 1.06, y: -6 }, to: { scale: 1.0, y: 0 } },
    { from: { scale: 1.01, y: 0 }, to: { scale: 1.05, y: 6 } },
    { from: { scale: 1.05, y: 6 }, to: { scale: 1.01, y: 0 } },
  ];

  const htmlContent = `<!DOCTYPE html>
<html lang="id" data-resolution="portrait">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=1080, height=1920">
  <title>@cuan.chaos - Cicilan 0% Beneran Gratis?</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@700;800;900&display=swap" rel="stylesheet">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1080px;
      height: 1920px;
      overflow: hidden;
      background: #0A0D14;
      font-family: 'Plus Jakarta Sans', sans-serif;
    }
    .stage {
      position: relative;
      width: 1080px;
      height: 1920px;
      overflow: hidden;
    }
    .shot-layer {
      position: absolute;
      inset: 0;
      opacity: 0;
      visibility: hidden;
      transform-origin: center center;
    }
    .shot-layer img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center center;
      display: block;
    }
    .vignette-bottom {
      position: absolute;
      bottom: 0;
      left: 0;
      width: 100%;
      height: 520px;
      background: linear-gradient(to top, rgba(10, 13, 20, 0.85) 0%, rgba(10, 13, 20, 0) 100%);
      z-index: 10;
      pointer-events: none;
    }

    /* Minimalist 2-Word Capsule Pill (100% Image 2 Parity, Reels Safe Area) */
    .captions-wrapper {
      position: absolute;
      bottom: 360px;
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
<body>
  <div class="stage" id="root" data-composition-id="main" data-width="1080" data-height="1920" data-duration="${totalDuration}">
    ${shotTimings
      .map(
        (st: any) => `
    <div class="shot-layer" id="shot-${st.shot}">
      <img src="assets/${st.imageFile}" alt="Shot ${st.shot}">
    </div>`
      )
      .join('')}

    <div class="vignette-bottom"></div>

    <div class="captions-wrapper">
      ${phrases
        .map(
          (p: any) => `
      <div class="caption-pill" id="cp-${p.id}">
        ${p.words.map((w: any, wIdx: number) => `<span class="word-span" id="w-${p.id}-${wIdx}">${w.word}</span>`).join(' ')}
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

    ${shotTimings
      .map((st: any, idx: number) => {
        const cam = cameraMotions[idx % cameraMotions.length];
        const nextStart = idx < shotTimings.length - 1 ? shotTimings[idx + 1].start : totalDuration;
        return `
    tl.set("#shot-${st.shot}", { visibility: "visible", opacity: 1 }, ${st.start});
    tl.fromTo("#shot-${st.shot}",
      { scale: ${cam.from.scale}, y: ${cam.from.y} },
      { scale: ${cam.to.scale}, y: ${cam.to.y}, duration: ${(nextStart - st.start).toFixed(2)}, ease: "power1.inOut" },
      ${st.start}
    );
    ${idx < shotTimings.length - 1 ? `tl.set("#shot-${st.shot}", { visibility: "hidden", opacity: 0 }, ${nextStart});` : ''}
    `;
      })
      .join('\n')}

    ${phrases
      .map(
        (p: any) => `
    tl.set("#cp-${p.id}", { display: "inline-block", opacity: 1 }, ${p.start});
    tl.set("#cp-${p.id}", { display: "none", opacity: 0 }, ${p.end});
    ${p.words
      .map(
        (w: any, wIdx: number) => `
    tl.set("#w-${p.id}-${wIdx}", { color: "#FFB800", fontWeight: "900", scale: 1.06, textShadow: "0 0 14px rgba(255, 184, 0, 0.65)" }, ${w.start});
    tl.set("#w-${p.id}-${wIdx}", { color: "rgba(248, 250, 252, 0.88)", fontWeight: "800", scale: 1.0, textShadow: "none" }, ${w.end});
    `
      )
      .join('')}
    `
      )
      .join('\n')}

    window.__seekTimeline = function(t) { tl.seek(t); };
    window.__renderFrame = function(t) { tl.seek(t); };
  </script>
</body>
</html>`;

  const htmlPath = path.join(HF_WORKSPACE, 'index.html');
  fs.writeFileSync(htmlPath, htmlContent);
  console.log(`✅ HyperFrames HTML siap: ${htmlPath}`);

  const tempVideo = path.join(HF_WORKSPACE, 'raw-render.mp4');
  const finalVideo = path.join(PUBLIC_DIR, 'cuan-chaos-cicilan-0-persen-shorts.mp4');
  const masterAudio = path.join(PUBLIC_DIR, 'master-audio.mp3');

  console.log('🚀 Menjalankan HyperFrames Render Engine (1080x1920 @ 30fps)...');
  await renderHyperframes({
    projectDir: HF_WORKSPACE,
    outputPath: tempVideo,
    fps: 30,
    resolution: 'portrait',
  });

  console.log('🎵 Fast remux video + audio master...');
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

  console.log(`\n🎉 [SELESAI] Video @cuan.chaos siap di: ${finalVideo}`);
  return finalVideo;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  renderCuanChaosShorts().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
