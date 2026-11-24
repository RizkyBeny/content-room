import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { SENTENCES, NarrativeSentence } from './pipeline-retail-psychology';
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

interface SentenceTiming extends NarrativeSentence {
  durationSec: number;
  startSec: number;
  endSec: number;
}

interface ShotTiming {
  shot: number;
  imageFile: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  sentences: SentenceTiming[];
}

export async function buildMasterComposition(): Promise<{
  totalDuration: number;
  htmlPath: string;
}> {
  console.log('========================================================================');
  console.log('🎬 [MASTER RENDER] Membangun Video Edukasi Psikologi Ritel (16:9 Widescreen)');
  console.log('   (10 Keyframes Flow MCP • Clean Gemini Puck • Smooth Jazz • Juragan HUD)');
  console.log('========================================================================\n');

  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  fs.mkdirSync(HF_WORKSPACE, { recursive: true });
  const assetsDir = path.join(HF_WORKSPACE, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });

  // 1. Calculate Timings from actual WAV files (20 Sentences)
  console.log('1. Mengukur durasi audio tiap kalimat (20 Sentences)...');
  const sentenceTimings: SentenceTiming[] = [];
  let currentCursor = 0.12;

  for (const s of SENTENCES) {
    const wavPath = path.join(AUDIO_DIR, `puck-sentence-${s.sentenceIdx}.wav`);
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

    sentenceTimings.push({
      ...s,
      durationSec: dur,
      startSec,
      endSec,
    });
    currentCursor = endSec + 0.35; // 350ms breathing silence
  }

  // Group into 10 Shots
  const shotTimings: ShotTiming[] = [];
  for (let shotNum = 1; shotNum <= 10; shotNum++) {
    const sGroup = sentenceTimings.filter((st) => st.shot === shotNum);
    if (sGroup.length === 0) continue;
    const startSec = sGroup[0].startSec;
    const endSec = sGroup[sGroup.length - 1].endSec;
    shotTimings.push({
      shot: shotNum,
      imageFile: sGroup[0].imageFile,
      startSec,
      endSec,
      durationSec: Number((endSec - startSec).toFixed(2)),
      sentences: sGroup,
    });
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
  console.log('2. Mempersiapkan aset visual Flow MCP (10 Keyframes)...');
  for (const st of shotTimings) {
    const src = path.join(KEYFRAMES_DIR, st.imageFile);
    const dst = path.join(assetsDir, st.imageFile);
    if (!fs.existsSync(src)) {
      throw new Error(`Keyframe ${st.imageFile} belum siap di ${src}!`);
    }
    fs.copyFileSync(src, dst);
    console.log(`   [Asset] ${st.imageFile} (${(fs.statSync(src).size / 1024).toFixed(0)} KB)`);
  }

  // 3. Generate Word-Level Captions & Phrases
  console.log('\n3. Menghitung timing kata untuk karaoke caption...');
  const allWords: CaptionWord[] = [];
  sentenceTimings.forEach((st) => {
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

  const phrases = groupWordsIntoPhrases(allWords, 7);

  // 4. Ken Burns Camera Motions for 16:9 Widescreen
  const cameraMotions = [
    { from: { scale: 1.0, x: 0, y: 0 }, to: { scale: 1.07, x: -30, y: -10 } },
    { from: { scale: 1.08, x: 25, y: -10 }, to: { scale: 1.01, x: 0, y: 0 } },
    { from: { scale: 1.02, x: 0, y: 15 }, to: { scale: 1.09, x: -20, y: -15 } },
    { from: { scale: 1.06, x: -25, y: 0 }, to: { scale: 1.01, x: 25, y: 0 } },
  ];

  // 5. Generate GSAP HyperFrames HTML
  console.log('\n4. Mengompilasi HyperFrames HTML dengan GSAP Timeline & Juragan HUD...');
  const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=1920, height=1080">
  <title>Arsitektur Psikologi Ritel - The Gruen Effect</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800;900&family=JetBrains+Mono:wght@500;700;800&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1920px;
      height: 1080px;
      overflow: hidden;
      background: #0A0D14;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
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
      background: radial-gradient(circle at center, rgba(0,0,0,0.08) 50%, rgba(10,13,20,0.65) 100%);
      pointer-events: none;
      z-index: 5;
    }

    /* Top Left Channel Tag (Juragan POV Badge) */
    .channel-tag {
      position: absolute;
      top: 40px;
      left: 54px;
      display: flex;
      align-items: center;
      gap: 10px;
      background: rgba(14, 18, 24, 0.88);
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 30px;
      padding: 8px 20px;
      z-index: 25;
      backdrop-filter: blur(12px);
      box-shadow: 0 8px 24px rgba(0,0,0,0.55);
    }
    .channel-tag .dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #E5A93C;
      box-shadow: 0 0 10px #E5A93C;
    }
    .channel-tag .name {
      font-family: 'Space Grotesk', sans-serif;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 2.2px;
      color: #F8FAFC;
      text-transform: uppercase;
    }

    /* Top Right Keyword / Chapter Pill */
    .keyword-pill {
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
      font-weight: 700;
      letter-spacing: 2px;
      text-transform: uppercase;
      box-shadow: 0 8px 24px rgba(0,0,0,0.65), 0 0 14px rgba(229,169,60,0.20);
      z-index: 25;
      backdrop-filter: blur(12px);
    }

    /* Bottom Left Receipt / Simulation HUD Card (Matching Screenshot) */
    .receipt-card {
      position: absolute;
      bottom: 95px;
      left: 54px;
      width: 440px;
      background: rgba(14, 18, 24, 0.94);
      border: 1.5px solid rgba(229, 169, 60, 0.65);
      border-radius: 14px;
      padding: 22px 24px;
      backdrop-filter: blur(16px);
      box-shadow: 0 16px 40px rgba(0,0,0,0.85), 0 0 20px rgba(229,169,60,0.15);
      z-index: 25;
      opacity: 0;
      transform: translateY(20px) scale(0.96);
      color: #F8FAFC;
    }
    .receipt-card .header-title {
      font-family: 'JetBrains Mono', monospace;
      font-size: 13px;
      font-weight: 700;
      color: #E5A93C;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      margin-bottom: 14px;
      border-bottom: 1px dashed rgba(255,255,255,0.22);
      padding-bottom: 10px;
      display: flex;
      justify-content: space-between;
    }
    .receipt-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 9px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 13.5px;
      color: #CBD5E1;
    }
    .receipt-row.bold {
      font-weight: 800;
      color: #F8FAFC;
      border-top: 1px solid rgba(255,255,255,0.15);
      padding-top: 10px;
      margin-top: 12px;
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
      font-size: 14.5px;
    }

    /* Subtitles / Autocaption Karaoke - Opsi 2 Micro-Pill Translucent */
    .captions-wrapper {
      position: absolute;
      bottom: 42px;
      width: 100%;
      padding: 0 120px;
      z-index: 30;
      text-align: center;
      pointer-events: none;
    }
    .caption-box {
      display: inline-block;
      max-width: 1400px;
      background: rgba(0, 0, 0, 0.55);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 12px;
      padding: 12px 28px;
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.50);
    }
    .caption-phrase {
      opacity: 0;
      display: none;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 25px;
      font-weight: 700;
      line-height: 1.35;
      letter-spacing: 0.2px;
      color: #F8FAFC;
    }
    .word-span {
      display: inline-block;
      margin: 0 4px;
      color: rgba(248, 250, 252, 0.88);
    }
    .word-span.active {
      color: #FFB800;
      font-weight: 800;
      transform: scale(1.06);
      text-shadow: 0 0 14px rgba(255, 184, 0, 0.55);
    }
  </style>
</head>
<body data-duration="${totalDuration.toFixed(3)}">
  <div id="root" data-composition-id="main" data-start="0" data-duration="${totalDuration.toFixed(3)}" data-width="1920" data-height="1080">
    <div class="vignette"></div>

    <!-- Top Left Juragan POV Badge -->
    <div class="channel-tag">
      <div class="dot"></div>
      <div class="name">JURAGAN POV</div>
    </div>

    <!-- Top Right Topic / Pill -->
    <div id="keywordTag" class="keyword-pill">THE GRUEN EFFECT</div>

    <!-- 10 Background Layers from Flow MCP -->
    ${shotTimings
      .map(
        (st) =>
          `<img id="bg-shot-${st.shot}" class="bg-layer" src="assets/${st.imageFile}">`
      )
      .join('\n    ')}

    <!-- Dynamic HUD Receipt Cards -->
    ${shotTimings
      .filter((st) => st.sentences[0]?.hudCard)
      .map(
        (st) => `
      <div id="receipt-card-${st.shot}" class="receipt-card">
        <div class="header-title">
          <span>${st.sentences[0].hudCard.title}</span>
          <span>POV RITEL</span>
        </div>
        ${st.sentences[0].hudCard.items
          .map(
            (it: any) => `
          <div class="receipt-row ${it.isBold ? 'bold' : ''}">
            <span>${it.label}</span>
            <span class="val">${it.value}</span>
          </div>`
          )
          .join('')}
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

    // 1. Scene Transitions & Ken Burns Animations (10 Shots)
    ${shotTimings
      .map((st, idx) => {
        const motion = cameraMotions[idx % cameraMotions.length];
        const dur = st.durationSec;
        const start = st.startSec;
        const end = st.endSec;

        return `
    // Shot ${st.shot} (${st.imageFile})
    masterTl.set("#bg-shot-${st.shot}", {
      opacity: 0,
      scale: ${motion.from.scale},
      x: ${motion.from.x},
      y: ${motion.from.y}
    }, 0);

    masterTl.to("#bg-shot-${st.shot}", {
      opacity: 1,
      duration: 0.6,
      ease: "power2.out"
    }, ${start});

    masterTl.to("#bg-shot-${st.shot}", {
      scale: ${motion.to.scale},
      x: ${motion.to.x},
      y: ${motion.to.y},
      duration: ${dur},
      ease: "none"
    }, ${start});

    ${
      idx < shotTimings.length - 1
        ? `masterTl.to("#bg-shot-${st.shot}", { opacity: 0, duration: 0.6, ease: "power2.in" }, ${end});`
        : ''
    }

    // Top Keyword update for Shot ${st.shot}
    masterTl.call(() => {
      const el = document.getElementById("keywordTag");
      if (el) el.innerText = "${st.sentences[0].topKeyword}";
    }, null, ${start});

    ${
      st.sentences[0]?.hudCard
        ? `
    // Receipt Card Animation for Shot ${st.shot}
    masterTl.to("#receipt-card-${st.shot}", {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.45,
      ease: "back.out(1.4)"
    }, ${start + 0.35});

    masterTl.to("#receipt-card-${st.shot}", {
      opacity: 0,
      y: 20,
      scale: 0.96,
      duration: 0.35,
      ease: "power2.in"
    }, ${Math.max(start + 1.0, end - 0.45)});
    `
        : ''
    }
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

  const htmlPath = path.join(HF_WORKSPACE, 'index.html');
  fs.writeFileSync(htmlPath, htmlContent);
  console.log(`✅ File index.html HyperFrames tersimpan di ${htmlPath}`);

  return { totalDuration, htmlPath };
}

async function renderFinalVideo(): Promise<void> {
  const { totalDuration, htmlPath } = await buildMasterComposition();

  console.log('\n5. Me-render Video via HyperFrames Engine (1920x1080 @ 30fps)...');
  const tempVisual = path.join(PUBLIC_DIR, 'temp-visual.mp4');
  const finalVideo = path.join(PUBLIC_DIR, 'arsitektur-psikologi-ritel-10min-final.mp4');
  const masterAudio = path.join(PUBLIC_DIR, 'master-audio.mp3');

  await renderHyperframes({
    projectDir: HF_WORKSPACE,
    outputPath: tempVisual,
    fps: 30,
  });

  console.log('\n6. Menggabungkan Audio Master & Visual High-Res (Fast Remux)...');
  execFileSync(ffmpeg, [
    '-y',
    '-i', tempVisual,
    '-i', masterAudio,
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    finalVideo,
  ]);

  if (fs.existsSync(tempVisual)) fs.unlinkSync(tempVisual);

  console.log(`\n🎉 [SUKSES BESAR] Video Edukasi Arsitektur Ritel Selesai:`);
  console.log(`   File: ${finalVideo}`);
  console.log(`   Durasi: ${totalDuration.toFixed(2)} detik (~${(totalDuration / 60).toFixed(1)} menit)`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  renderFinalVideo().catch((err) => {
    console.error('Master render failed:', err);
    process.exit(1);
  });
}
