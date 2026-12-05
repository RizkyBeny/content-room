import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { renderHyperframes } from '../lib/hyperframes/renderEngine';
import { JURAGAN_TOKENS } from '../lib/templates/juraganPovConfig';

const PROJECT_ID = 'reels-gerobakan-viral';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');
const KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes');
const HF_WORKSPACE = path.join(ROOT_DIR, 'hyperframes-workspace', PROJECT_ID);
const ASSETS_DIR = path.join(HF_WORKSPACE, 'assets');

fs.mkdirSync(HF_WORKSPACE, { recursive: true });
fs.mkdirSync(ASSETS_DIR, { recursive: true });

const LONGFORM_KEYFRAMES_DIR = path.join(ROOT_DIR, 'public', 'renders', 'juragan-gerobakan-viral', 'keyframes');

function resolveFfmpegBin() {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  return fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
}
const ffmpeg = resolveFfmpegBin();

export async function renderReelsGerobakan() {
  console.log('========================================================================');
  console.log('📱 [HYPERFRAMES 9:16] 14 Rigid Keyframes + 2-Word Capsule Pill (Image 2)');
  console.log('========================================================================\n');

  const timings = JSON.parse(fs.readFileSync(path.join(AUDIO_DIR, 'timings.json'), 'utf-8'));
  const storyboard = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'storyboard.json'), 'utf-8'));
  const { totalDuration, shotTimings, phrases } = timings;

  for (const st of shotTimings) {
    const src = path.join(KEYFRAMES_DIR, st.imageFile);
    const dest = path.join(ASSETS_DIR, st.imageFile);
    if (fs.existsSync(src)) fs.copyFileSync(src, dest);
  }

  const cameraMotions = [
    { from: { scale: 1.0, x: 0, y: 0 }, to: { scale: 1.05, x: 0, y: -6 } },
    { from: { scale: 1.05, x: 0, y: -6 }, to: { scale: 1.0, x: 0, y: 0 } },
    { from: { scale: 1.01, x: -4, y: 0 }, to: { scale: 1.04, x: 4, y: 4 } },
    { from: { scale: 1.04, x: 4, y: 4 }, to: { scale: 1.01, x: -4, y: 0 } },
  ];

  const htmlContent = `<!DOCTYPE html>
<html lang="id" data-resolution="portrait">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=1080, height=1920">
  <title>${storyboard.title}</title>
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
      font-family: ${JURAGAN_TOKENS.typography.fontFamilySans};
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
      height: 500px;
      background: linear-gradient(to top, rgba(10, 13, 20, 0.85) 0%, rgba(10, 13, 20, 0) 100%);
      z-index: 10;
      pointer-events: none;
    }

    /* 2-Word Minimalist Capsule Pill (100% Image 2 Parity) */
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
      font-size: 34px;
      font-weight: 800;
      line-height: 1.25;
      color: ${JURAGAN_TOKENS.colors.textLight};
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
      { scale: ${cam.from.scale}, x: ${cam.from.x}, y: ${cam.from.y} },
      { scale: ${cam.to.scale}, x: ${cam.to.x}, y: ${cam.to.y}, duration: ${(nextStart - st.start).toFixed(2)}, ease: "power1.inOut" },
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
    tl.set("#w-${p.id}-${wIdx}", { color: "${JURAGAN_TOKENS.colors.goldKaraoke}", fontWeight: "900", scale: 1.06, textShadow: "${JURAGAN_TOKENS.colors.goldGlow}" }, ${w.start});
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

  const tempVideo = path.join(HF_WORKSPACE, 'raw-render.mp4');
  const finalVideo = path.join(PUBLIC_DIR, 'reels-gerobakan-viral-9-16.mp4');
  const masterAudio = path.join(PUBLIC_DIR, 'master-audio.mp3');

  console.log('🚀 Rendering HyperFrames 1080x1920 @ 30fps...');
  await renderHyperframes({
    projectDir: HF_WORKSPACE,
    outputPath: tempVideo,
    fps: 30,
    resolution: 'portrait',
  });

  execFileSync(ffmpeg, [
    '-y', '-i', tempVideo, '-i', masterAudio,
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', finalVideo,
  ]);
  console.log(`\n🎉 Reels 9:16 siap: ${finalVideo}`);

  // Extract 6 snapshots & build Review Portal
  const snapsDir = path.join(PUBLIC_DIR, 'snapshots');
  fs.mkdirSync(snapsDir, { recursive: true });
  const picks = [1, 3, 5, 7, 10, 12];
  const snaps = picks.map((num) => {
    const st = shotTimings.find((x: any) => x.shot === num) || shotTimings[0];
    const mid = ((st.start + st.end) / 2).toFixed(2);
    const file = `reels-shot-${String(num).padStart(2, '0')}.jpg`;
    execFileSync(ffmpeg, ['-y', '-ss', mid, '-i', finalVideo, '-vframes', '1', '-q:v', '2', path.join(snapsDir, file)]);
    return { file, label: `Shot ${num} (${st.segment})`, time: mid };
  });

  const portalHtml = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<title>${storyboard.title}</title>
<style>
  body { background: #0A0D14; color: #F8FAFC; font-family: system-ui, sans-serif; padding: 40px; max-width: 1100px; margin: 0 auto; }
  h1 { color: #E5A93C; margin-bottom: 6px; }
  p { color: #94A3B8; margin-bottom: 24px; }
  .player-wrap { display: flex; justify-content: center; margin-bottom: 40px; }
  video { width: 360px; height: 640px; border-radius: 24px; border: 2px solid #E5A93C; box-shadow: 0 20px 60px rgba(0,0,0,0.8); object-fit: cover; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 18px; }
  .card { background: #141820; border: 1px solid rgba(255,255,255,0.1); border-radius: 14px; overflow: hidden; }
  .card img { width: 100%; display: block; }
  .card .title { padding: 12px; font-weight: 700; color: #E5A93C; font-size: 13px; }
</style>
</head>
<body>
  <h1>${storyboard.title}</h1>
  <p>Viral Hook Score: ${storyboard.winnerHook.totalScore}/100 • Durasi: ${totalDuration}s • 14 Rigid Keyframes • 2-Word Capsule Pill</p>
  <div class="player-wrap">
    <video controls poster="snapshots/${snaps[0].file}">
      <source src="reels-gerobakan-viral-9-16.mp4" type="video/mp4">
    </video>
  </div>
  <h2>Audit Visual 14 Shots</h2>
  <div class="grid">
    ${snaps.map((s) => `<div class="card"><img src="snapshots/${s.file}" alt="${s.label}"><div class="title">${s.label} (${s.time}s)</div></div>`).join('')}
  </div>
</body>
</html>`;
  fs.writeFileSync(path.join(PUBLIC_DIR, 'index.html'), portalHtml);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  renderReelsGerobakan().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
