import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { NARRATIVE_CHUNKS } from './pipeline-retail-psychology';
import { groupWordsIntoPhrases, CaptionWord } from '../lib/orchestrator/audio/noirAudioPipeline';
import { renderHyperframes } from '../lib/hyperframes/renderEngine';

const PROJECT_ID = 'arsitektur-psikologi-ritel-10min';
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

async function main() {
  console.log('========================================================================');
  console.log('🎬 [MASTER RENDER] Membangun Video Edukasi Psikologi Ritel (16:9 Widescreen)');
  console.log('   (10 Keyframes Flow MCP • Clean Gemini Puck • Smooth Jazz • Minimal HUD)');
  console.log('========================================================================\n');

  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  fs.mkdirSync(HF_WORKSPACE, { recursive: true });
  const assetsDir = path.join(HF_WORKSPACE, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });

  // 1. Calculate Timings from actual WAV files
  console.log('1. Mengukur durasi audio tiap part...');
  const partTimings: Array<{
    part: number;
    act: number;
    actTitle: string;
    beats: string;
    topKeyword: string;
    radarZone: string;
    hudCard?: any;
    text: string;
    imageFile: string;
    durationSec: number;
    startSec: number;
    endSec: number;
  }> = [];

  let currentCursor = 0.10; // 100ms opening
  for (const chunk of NARRATIVE_CHUNKS) {
    const wavPath = path.join(AUDIO_DIR, `puck-part-${chunk.part}.wav`);
    if (!fs.existsSync(wavPath)) {
      throw new Error(`File audio tidak ditemukan: ${wavPath}`);
    }
    const durStr = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      wavPath,
    ]).toString().trim();
    const dur = parseFloat(durStr);
    const startSec = Number(currentCursor.toFixed(2));
    const endSec = Number((currentCursor + dur).toFixed(2));

    partTimings.push({
      ...chunk,
      durationSec: dur,
      startSec,
      endSec,
    });
    currentCursor = endSec + 0.35; // 350ms breathing silence
  }

  const masterAudioPath = path.join(PUBLIC_DIR, 'master-audio.mp3');
  const totalDurationStr = execFileSync(ffprobe, [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    masterAudioPath,
  ]).toString().trim();
  const totalDuration = parseFloat(totalDurationStr);
  console.log(`✅ Total durasi video: ${totalDuration.toFixed(2)}s (~${(totalDuration / 60).toFixed(1)} menit)\n`);

  // 2. Copy Keyframes from Flow MCP
  console.log('2. Mempersiapkan aset visual Flow MCP...');
  for (const pt of partTimings) {
    const src = path.join(KEYFRAMES_DIR, pt.imageFile);
    const dst = path.join(assetsDir, pt.imageFile);
    if (!fs.existsSync(src)) {
      throw new Error(`Keyframe ${pt.imageFile} belum siap di ${src}!`);
    }
    fs.copyFileSync(src, dst);
    console.log(`   [Asset] ${pt.imageFile} (${(fs.statSync(src).size / 1024).toFixed(0)} KB)`);
  }

  // 3. Generate Word-Level Captions & Phrases
  console.log('\n3. Menghitung timing kata untuk karaoke caption...');
  const allWords: CaptionWord[] = [];
  partTimings.forEach((pt) => {
    const rawWords = pt.text.split(/\s+/).filter(Boolean);
    const weights = rawWords.map((w) => Math.max(2, w.length) + (/[.,;]/.test(w) ? 3 : 0));
    const totalW = weights.reduce((a, b) => a + b, 0);
    const available = pt.durationSec;
    let wordCursor = pt.startSec;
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

  const phrases = groupWordsIntoPhrases(allWords, 6);

  // 4. Ken Burns Camera Motions for 16:9 Widescreen
  const cameraMotions = [
    { from: { scale: 1.0, x: 0, y: 0 }, to: { scale: 1.07, x: -30, y: -10 } },
    { from: { scale: 1.08, x: 25, y: -10 }, to: { scale: 1.01, x: 0, y: 0 } },
    { from: { scale: 1.02, x: 0, y: 15 }, to: { scale: 1.09, x: -20, y: -15 } },
    { from: { scale: 1.06, x: -25, y: 0 }, to: { scale: 1.01, x: 25, y: 0 } },
  ];

  // 5. Generate GSAP HyperFrames HTML
  console.log('\n4. Mengompilasi HyperFrames HTML dengan GSAP Timeline...');
  const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1920px;
      height: 1080px;
      overflow: hidden;
      background: #0A0D14;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif;
      color: #F8FAFC;
    }
    #root {
      position: relative;
      width: 1920px;
      height: 1080px;
      overflow: hidden;
      background: #000;
    }
    .bg-layer {
      position: absolute;
      top: 0; left: 0; width: 100%; height: 100%;
      object-fit: cover;
      opacity: 0;
      will-change: transform, opacity;
    }

    /* Cinematic Vignette Overlay */
    .vignette {
      position: absolute;
      top: 0; left: 0; width: 100%; height: 100%;
      background: radial-gradient(circle at center, rgba(0,0,0,0.05) 50%, rgba(10,13,20,0.60) 100%);
      pointer-events: none;
      z-index: 5;
    }

    /* Minimal HUD: Radar Zone Tag (Top Right) */
    .radar-tag {
      position: absolute;
      top: 36px;
      right: 48px;
      display: flex;
      align-items: center;
      gap: 12px;
      background: rgba(10, 13, 20, 0.78);
      backdrop-filter: blur(14px);
      border: 1px solid rgba(255, 184, 0, 0.45);
      border-radius: 30px;
      padding: 10px 24px;
      z-index: 20;
      box-shadow: 0 8px 24px rgba(0,0,0,0.55);
    }
    .radar-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #FFB800;
      box-shadow: 0 0 10px #FFB800;
      animation: pulse 1.8s infinite;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.4; transform: scale(0.85); }
    }
    .radar-text {
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: #FFB800;
    }

    /* Minimal HUD: Left Infographic Card */
    .hud-card {
      position: absolute;
      top: 96px;
      left: 48px;
      width: 380px;
      background: rgba(14, 18, 26, 0.86);
      backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-left: 4px solid #FFB800;
      border-radius: 12px;
      padding: 20px 24px;
      z-index: 20;
      box-shadow: 0 16px 36px rgba(0,0,0,0.65);
      opacity: 0;
      transform: translateX(-30px);
    }
    .hud-card-title {
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 1.5px;
      color: #FFB800;
      text-transform: uppercase;
      margin-bottom: 14px;
      padding-bottom: 8px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .hud-card-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
      font-size: 13px;
    }
    .hud-card-item:last-child {
      margin-bottom: 0;
      padding-top: 8px;
      border-top: 1px dashed rgba(255, 255, 255, 0.15);
    }
    .hud-item-label { color: #94A3B8; font-weight: 500; }
    .hud-item-val { color: #F8FAFC; font-weight: 700; text-align: right; }
    .hud-item-bold { color: #10B981 !important; font-weight: 800 !important; }

    /* Minimal Micro-Pill Subtitle (Bottom Center) */
    .captions-wrapper {
      position: absolute;
      bottom: 54px;
      left: 0;
      width: 100%;
      display: flex;
      justify-content: center;
      z-index: 30;
      pointer-events: none;
    }
    .caption-box {
      background: rgba(10, 13, 20, 0.65);
      backdrop-filter: blur(14px);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 20px;
      padding: 14px 34px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.6);
      max-width: 1400px;
      text-align: center;
    }
    .caption-phrase {
      display: none;
      font-size: 28px;
      font-weight: 700;
      line-height: 1.4;
      color: #F8FAFC;
    }
    .word-span {
      display: inline-block;
      margin: 0 4px;
      transition: color 0.15s ease, transform 0.15s ease;
    }
    .word-span.active {
      color: #FFB800 !important;
      font-weight: 800;
      transform: scale(1.06);
      text-shadow: 0 0 14px rgba(255, 184, 0, 0.55);
    }
  </style>
</head>
<body data-duration="${totalDuration.toFixed(3)}">
  <div id="root" data-composition-id="main" data-start="0" data-duration="${totalDuration.toFixed(3)}" data-width="1920" data-height="1080">
    <div class="vignette"></div>

    <!-- Image Timeline Layers (Flow MCP Scenes) -->
    ${partTimings
      .map(
        (pt) =>
          `<img id="bg-scene-${pt.part}" class="bg-layer" src="assets/${pt.imageFile}">`
      )
      .join('\n    ')}

    <!-- Minimal HUD Radar Tag -->
    <div id="radarTag" class="radar-tag">
      <div class="radar-dot"></div>
      <div id="radarText" class="radar-text">${partTimings[0].radarZone}</div>
    </div>

    <!-- Dynamic Infographic HUD Cards -->
    ${partTimings
      .map(
        (pt) => `
      <div id="hud-card-${pt.part}" class="hud-card">
        <div class="hud-card-title">${pt.hudCard?.title || pt.topKeyword}</div>
        ${
          pt.hudCard?.items
            ?.map(
              (it: any) => `
          <div class="hud-card-item">
            <span class="hud-item-label">${it.label}</span>
            <span class="hud-item-val ${it.isBold ? 'hud-item-bold' : ''}">${it.value}</span>
          </div>`
            )
            .join('') || ''
        }
      </div>`
      )
      .join('\n    ')}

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
              .join('')}
          </div>`
          )
          .join('\n        ')}
      </div>
    </div>
  </div>

  <script>
    const masterTl = gsap.timeline({ paused: true });
    window.__timeline = masterTl;
    window.__timelines = window.__timelines || {};
    window.__timelines["main"] = masterTl;

    // 1. Scene Transitions & Ken Burns Animations
    ${partTimings
      .map((pt, idx) => {
        const motion = cameraMotions[idx % cameraMotions.length];
        const dur = pt.durationSec;
        const start = pt.startSec;
        const end = pt.endSec;

        return `
    // Scene ${pt.part}
    masterTl.set("#bg-scene-${pt.part}", {
      opacity: 0,
      scale: ${motion.from.scale},
      x: ${motion.from.x},
      y: ${motion.from.y}
    }, 0);

    masterTl.to("#bg-scene-${pt.part}", {
      opacity: 1,
      duration: 0.6,
      ease: "power2.out"
    }, ${start});

    masterTl.to("#bg-scene-${pt.part}", {
      scale: ${motion.to.scale},
      x: ${motion.to.x},
      y: ${motion.to.y},
      duration: ${dur},
      ease: "none"
    }, ${start});

    ${
      idx < partTimings.length - 1
        ? `masterTl.to("#bg-scene-${pt.part}", { opacity: 0, duration: 0.6, ease: "power2.in" }, ${end});`
        : ''
    }

    // Radar Tag update
    masterTl.call(() => {
      document.getElementById("radarText").innerText = "${pt.radarZone}";
    }, null, ${start});

    // HUD Card Animation
    masterTl.to("#hud-card-${pt.part}", {
      opacity: 1,
      x: 0,
      duration: 0.45,
      ease: "back.out(1.4)"
    }, ${start + 0.3});

    masterTl.to("#hud-card-${pt.part}", {
      opacity: 0,
      x: -25,
      duration: 0.35,
      ease: "power2.in"
    }, ${Math.max(start + 1.0, end - 0.4)});
    `;
      })
      .join('\n')}

    // 2. Captions & Karaoke Word Highlights
    ${phrases
      .map((p) => {
        const show = `
    masterTl.set("#cp-${p.id}", { display: "block", opacity: 1 }, ${p.start});
    masterTl.set("#cp-${p.id}", { display: "none", opacity: 0 }, ${p.end});`;

        const wordAnims = p.words
          .map(
            (w, wIdx) => `
    masterTl.to("#w-${p.id}-${wIdx}", {
      className: "word-span active",
      duration: 0.08
    }, ${w.start});
    masterTl.to("#w-${p.id}-${wIdx}", {
      className: "word-span",
      duration: 0.08
    }, ${w.end});`
          )
          .join('\n');

        return show + '\n' + wordAnims;
      })
      .join('\n')}

    // Global timeline seeker for HyperFrames puppeteer render engine
    window.__seekTimeline = function(timeSec) {
      masterTl.seek(timeSec);
    };
    window.__totalDuration = ${totalDuration};
  </script>
</body>
</html>`;

  fs.writeFileSync(path.join(HF_WORKSPACE, 'index.html'), htmlContent, 'utf-8');
  console.log(`✅ File index.html HyperFrames tersimpan di ${HF_WORKSPACE}`);

  // 6. Render Video via HyperFrames Engine
  console.log('\n5. Me-render Video via HyperFrames Engine (1920x1080 @ 30fps)...');
  const tempVisualPath = path.join(PUBLIC_DIR, 'temp-visual.mp4');
  const finalVideoPath = path.join(PUBLIC_DIR, 'arsitektur-psikologi-ritel-10min-final.mp4');

  const startRender = Date.now();
  await renderHyperframes({
    projectDir: HF_WORKSPACE,
    outputPath: tempVisualPath,
    fps: 30,
    onProgress: (p) => process.stdout.write(p),
  });

  const renderDurSec = ((Date.now() - startRender) / 1000).toFixed(1);
  console.log(`\n\n✅ Visual render selesai dalam ${renderDurSec} detik!`);

  // 7. Multiplex with Master Audio
  console.log('\n6. Multiplexing Video dengan Master Audio (FFmpeg)...');
  execFileSync(ffmpeg, [
    '-y',
    '-i', tempVisualPath,
    '-i', masterAudioPath,
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    finalVideoPath,
  ]);

  console.log(`\n🎉 MASTER VIDEO SELESAI DIPRODUKSI!`);
  console.log(`   Lokasi File: ${finalVideoPath}`);
}

main().catch((err) => {
  console.error('Fatal Master Render Error:', err);
  process.exit(1);
});
