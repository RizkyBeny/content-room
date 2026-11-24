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
const RIGID_KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes-rigid');
const OLD_KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes');
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');
const FLOW_OUT_DIR = '/Users/beny/flow-mcp-out/arsitektur-psikologi-ritel-10min';

fs.mkdirSync(RIGID_KEYFRAMES_DIR, { recursive: true });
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

// Mapping of Sentence Index (1..20) to Flow MCP Scene File
export const SCENE_MAPPING: Record<number, { flowScene: string; filename: string; fallbackOld: string; topic: string }> = {
  1: { flowScene: 'scene-31.jpeg', filename: 'rigid-01-niat-beli-air-center.jpg', fallbackOld: 'scene-01-coldopen-receipt.jpg', topic: 'Niat Beli Air 4K' },
  2: { flowScene: 'scene-11.jpeg', filename: 'rigid-02-struk-kasir-boncos-center.jpg', fallbackOld: 'scene-01-coldopen-receipt.jpg', topic: 'Struk Kasir 70K' },
  3: { flowScene: 'scene-12.jpeg', filename: 'rigid-03-gruen-effect-mind-center.jpg', fallbackOld: 'scene-02-insider-supervisor-blueprint.jpg', topic: 'The Gruen Effect' },
  4: { flowScene: 'scene-13.jpeg', filename: 'rigid-04-victor-gruen-blueprint-center.jpg', fallbackOld: 'scene-02-insider-supervisor-blueprint.jpg', topic: 'Victor Gruen 1956' },
  5: { flowScene: 'scene-14.jpeg', filename: 'rigid-05-decompression-zone-foyer-center.jpg', fallbackOld: 'scene-03-decompression-zone.jpg', topic: 'Zona Dekompresi 1.5M' },
  6: { flowScene: 'scene-15.jpeg', filename: 'rigid-06-pupil-ac-adaptation-center.jpg', fallbackOld: 'scene-03-decompression-zone.jpg', topic: 'Adaptasi Mata & Suhu' },
  7: { flowScene: 'scene-16.jpeg', filename: 'rigid-07-kulkas-belakang-center.jpg', fallbackOld: 'scene-04-anchor-products-refrigerator.jpg', topic: 'Kulkas Air Belakang' },
  8: { flowScene: 'scene-17.jpeg', filename: 'rigid-08-anchor-products-maze-center.jpg', fallbackOld: 'scene-04-anchor-products-refrigerator.jpg', topic: 'Labirin Diskon' },
  9: { flowScene: 'scene-18.jpeg', filename: 'rigid-09-eye-level-gondola-center.jpg', fallbackOld: 'scene-05-eye-level-shelf-war.jpg', topic: 'Eye-Level is Buy-Level' },
  10: { flowScene: 'scene-19.jpeg', filename: 'rigid-10-listing-fee-brand-war-center.jpg', fallbackOld: 'scene-05-eye-level-shelf-war.jpg', topic: 'Perang Listing Fee' },
  11: { flowScene: 'scene-20.jpeg', filename: 'rigid-11-kids-cereal-shelf-center.jpg', fallbackOld: 'scene-06-kids-shelf-low-angle.jpg', topic: 'Rak Bawah Anak 60cm' },
  12: { flowScene: 'scene-21.jpeg', filename: 'rigid-12-budget-items-hidden-center.jpg', fallbackOld: 'scene-06-kids-shelf-low-angle.jpg', topic: 'Barang Murah Sembunyi' },
  13: { flowScene: 'scene-22.jpeg', filename: 'rigid-13-warm-bakery-lighting-center.jpg', fallbackOld: 'scene-07-fluorescent-lighting-hallway.jpg', topic: 'Lampu Kuning Bakery' },
  14: { flowScene: 'scene-23.jpeg', filename: 'rigid-14-coffee-scent-hunger-center.jpg', fallbackOld: 'scene-07-fluorescent-lighting-hallway.jpg', topic: 'Aroma Kopi Pemicu Lapar' },
  15: { flowScene: 'scene-24.jpeg', filename: 'rigid-15-cashier-queue-fatigue-center.jpg', fallbackOld: 'scene-08-cashier-queue-trap.jpg', topic: 'Decision Fatigue Kasir' },
  16: { flowScene: 'scene-25.jpeg', filename: 'rigid-16-tebus-murah-cashier-center.jpg', fallbackOld: 'scene-08-cashier-queue-trap.jpg', topic: 'Taktik Tebus Murah' },
  17: { flowScene: 'scene-26.jpeg', filename: 'rigid-17-retail-science-brilliant-center.jpg', fallbackOld: 'scene-09-three-golden-rules.jpg', topic: 'Sains Bisnis Brilian' },
  18: { flowScene: 'scene-27.jpeg', filename: 'rigid-18-rule-checklist-phone-center.jpg', fallbackOld: 'scene-09-three-golden-rules.jpg', topic: 'Aturan 1: Catatan Belanja' },
  19: { flowScene: 'scene-28.jpeg', filename: 'rigid-19-rule-wallet-budget-center.jpg', fallbackOld: 'scene-09-three-golden-rules.jpg', topic: 'Aturan 2: Batasi Uang Pas' },
  20: { flowScene: 'scene-29.jpeg', filename: 'rigid-20-outro-confident-dimas-center.jpg', fallbackOld: 'scene-10-confident-exit-outro.jpg', topic: 'Outro: Belanja Bijak' },
};

export interface RigidSentenceTiming extends NarrativeSentence {
  durationSec: number;
  startSec: number;
  endSec: number;
  rigidImageFile: string;
}

export async function buildRigid20ShotsComposition(): Promise<{
  totalDuration: number;
  htmlPath: string;
}> {
  console.log('========================================================================');
  console.log('🎬 [RIGID RENDER] Membangun Video Edukasi 20 Keyframes Rigid (16:9 Widescreen)');
  console.log('   (Dead-Center Framing • 9:16 Shorts Safe • 0 SFX Glitch • Juragan HUD)');
  console.log('========================================================================\n');

  // 1. Measure Audio Timings from 20 Sentences
  console.log('1. Mengukur durasi audio tiap kalimat (20 Sentences)...');
  const sentenceTimings: RigidSentenceTiming[] = [];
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

    const mapItem = SCENE_MAPPING[s.sentenceIdx];
    sentenceTimings.push({
      ...s,
      durationSec: dur,
      startSec,
      endSec,
      rigidImageFile: mapItem.filename,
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

  // 2. Collect 20 Centered Keyframes
  console.log('2. Memeriksa ketersediaan 20 Centered Keyframes (Flow MCP)...');
  for (let idx = 1; idx <= 20; idx++) {
    const mapItem = SCENE_MAPPING[idx];
    const targetPath = path.join(RIGID_KEYFRAMES_DIR, mapItem.filename);
    const targetHfPath = path.join(assetsDir, mapItem.filename);

    const flowFile = path.join(FLOW_OUT_DIR, mapItem.flowScene);
    const oldFile = path.join(OLD_KEYFRAMES_DIR, mapItem.fallbackOld);

    if (fs.existsSync(flowFile) && fs.statSync(flowFile).size > 20000) {
      fs.copyFileSync(flowFile, targetPath);
      fs.copyFileSync(flowFile, targetHfPath);
      console.log(`   [Shot ${idx}/20] ✅ Menggunakan Flow MCP Asli: ${mapItem.filename} (${(fs.statSync(flowFile).size / 1024).toFixed(0)} KB)`);
    } else if (fs.existsSync(targetPath) && fs.statSync(targetPath).size > 20000) {
      fs.copyFileSync(targetPath, targetHfPath);
      console.log(`   [Shot ${idx}/20] ✅ Menggunakan Cached Rigid Keyframe: ${mapItem.filename}`);
    } else if (fs.existsSync(oldFile)) {
      // Fallback
      fs.copyFileSync(oldFile, targetPath);
      fs.copyFileSync(oldFile, targetHfPath);
      console.log(`   [Shot ${idx}/20] ⚠️ Flow belum selesai, sementara fallback ke ${mapItem.fallbackOld}`);
    }
  }

  // 3. Generate Word-Level Karaoke Captions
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

  const phrases = groupWordsIntoPhrases(allWords, 4);

  // 4. Center-Locked Camera Motions (Strictly X=0 to keep center 9:16 safe)
  const cameraMotions = [
    { from: { scale: 1.00, x: 0, y: 0 }, to: { scale: 1.05, x: 0, y: -6 } },
    { from: { scale: 1.06, x: 0, y: -5 }, to: { scale: 1.01, x: 0, y: 0 } },
    { from: { scale: 1.01, x: 0, y: 0 }, to: { scale: 1.05, x: 0, y: 5 } },
    { from: { scale: 1.05, x: 0, y: 6 }, to: { scale: 1.00, x: 0, y: 0 } },
  ];

  // 5. Generate HTML
  console.log('\n4. Mengompilasi HyperFrames HTML dengan 20 Rigid Shots...');
  const htmlContent = `<!DOCTYPE html>
<html lang="id" data-resolution="landscape">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=1920, height=1080">
  <title>Arsitektur Psikologi Ritel - 20 Rigid Shots</title>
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
    }

    /* 20 Image Layers (Dead-Center Framing) */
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

    /* Subtle Cinematic Vignette */
    .vignette-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 1920px;
      height: 1080px;
      background: radial-gradient(circle at 50% 50%, rgba(10,13,20,0.12) 55%, rgba(10,13,20,0.72) 100%);
      pointer-events: none;
      z-index: 10;
    }

    /* Top Left Channel Badge (Warung Madura Style) */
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
      gap: 9px;
      backdrop-filter: blur(12px);
      box-shadow: 0 8px 24px rgba(0,0,0,0.65);
      z-index: 25;
    }
    .channel-badge .dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #E5A93C;
      box-shadow: 0 0 10px #E5A93C;
    }
    .channel-badge .text {
      font-family: 'Space Grotesk', sans-serif;
      font-size: 13.5px;
      font-weight: 700;
      letter-spacing: 2px;
      color: #F8FAFC;
      text-transform: uppercase;
    }

    /* Top Right Topic Pill (Gold Border) */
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
      font-weight: 700;
      letter-spacing: 2px;
      text-transform: uppercase;
      box-shadow: 0 8px 24px rgba(0,0,0,0.65), 0 0 14px rgba(229,169,60,0.20);
      z-index: 25;
      backdrop-filter: blur(12px);
    }

    /* Bottom Left Receipt Card (Matching Warung Madura Screenshot) */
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

    /* Subtitles / Autocaption Karaoke - Opsi 2 Micro-Pill Translucent (Warung Madura Style) */
    .captions-wrapper {
      position: absolute;
      bottom: 50px;
      width: 100%;
      padding: 0 120px;
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 30;
      pointer-events: none;
      text-align: center;
    }
    .caption-box {
      display: inline-block;
      max-width: 580px;
      background: rgba(0, 0, 0, 0.45);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 12px;
      padding: 12px 28px;
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
      text-align: center;
    }
    .caption-phrase {
      opacity: 0;
      display: none;
      font-size: 26px;
      font-weight: 700;
      line-height: 1.35;
      letter-spacing: 0.2px;
      color: #F8FAFC;
    }
    .word-span {
      display: inline-block;
      margin: 0 4px;
      color: rgba(248, 250, 252, 0.88);
      transform-origin: center center;
    }
  </style>
</head>
<body>
  <div id="root" class="clip" data-composition-id="main" data-width="1920" data-height="1080" data-duration="${totalDuration}">
    <!-- 20 Rigid Scenes -->
    ${sentenceTimings
      .map(
        (st, idx) => `
    <div id="scene-${idx + 1}" class="scene-layer">
      <img src="assets/${st.rigidImageFile}" alt="Shot ${idx + 1}">
    </div>`
      )
      .join('\n')}

    <div class="vignette-overlay"></div>

    <!-- Juragan POV Brand Badge -->
    <div class="channel-badge">
      <div class="dot"></div>
      <div class="text">JURAGAN POV</div>
    </div>

    <!-- Topic Pill -->
    <div id="topic-pill" class="topic-pill">ARSITEKTUR RITEL</div>

    <!-- Receipt Card (HUD) -->
    <div id="receipt-card" class="receipt-card">
      <div id="receipt-header" class="header-title">
        <span id="receipt-title">STRUK BELANJA</span>
        <span>POV RITEL</span>
      </div>
      <div id="receipt-items"></div>
    </div>

    <!-- Captions Bar (Opsi 2 Micro-Pill Translucent - Warung Madura Format) -->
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

    // 1. Scene Switching (20 Rigid Sentences)
    ${sentenceTimings
      .map((st, idx) => {
        const motion = cameraMotions[idx % cameraMotions.length];
        const nextStart = idx < sentenceTimings.length - 1 ? sentenceTimings[idx + 1].startSec : totalDuration;
        return `
    // Shot ${idx + 1} (${st.startSec}s -> ${nextStart}s): ${st.topKeyword}
    masterTl.set("#scene-${idx + 1}", { visibility: "visible", opacity: 1 }, ${st.startSec});
    masterTl.fromTo("#scene-${idx + 1}", 
      { scale: ${motion.from.scale}, x: ${motion.from.x}, y: ${motion.from.y} },
      { scale: ${motion.to.scale}, x: ${motion.to.x}, y: ${motion.to.y}, duration: ${(nextStart - st.startSec).toFixed(2)}, ease: "power1.inOut" },
      ${st.startSec}
    );
    ${idx < sentenceTimings.length - 1 ? `masterTl.set("#scene-${idx + 1}", { visibility: "hidden", opacity: 0 }, ${nextStart});` : ''}
    masterTl.call(() => {
      document.getElementById("topic-pill").innerText = "${st.topKeyword}";
    }, null, ${st.startSec});
    `;
      })
      .join('\n')}

    // 2. Receipt Card Trigger Data
    ${sentenceTimings
      .filter((st) => st.hudCard)
      .map((st) => {
        const itemsHtml = st.hudCard!.items
          .map(
            (it) => `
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
    masterTl.to("#receipt-card", { opacity: 0, y: 15, scale: 0.96, duration: 0.35, ease: "power2.in" }, ${st.endSec - 0.4});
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

export async function runMasterRender() {
  const { totalDuration } = await buildRigid20ShotsComposition();

  console.log('\n5. Me-render Video via HyperFrames Engine (1920x1080 @ 30fps)...');
  const tempVisual = path.join(PUBLIC_DIR, 'temp-visual.mp4');

  await renderHyperframes({
    projectDir: HF_WORKSPACE,
    outputPath: tempVisual,
    fps: 30,
    resolution: 'landscape',
    onProgress: (p) => {
      if (p.includes('frame=') || p.includes('%')) {
        process.stdout.write(p.trim().split('\n').pop() + '\r');
      }
    },
  });

  console.log('\n\n6. Menggabungkan Audio Master & Visual High-Res (Fast Remux)...');
  const finalOutput = path.join(PUBLIC_DIR, 'arsitektur-psikologi-ritel-10min-final.mp4');
  const masterAudio = path.join(PUBLIC_DIR, 'master-audio.mp3');

  execFileSync(
    ffmpeg,
    [
      '-y',
      '-i', tempVisual,
      '-i', masterAudio,
      '-c:v', 'copy',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-shortest',
      finalOutput,
    ],
    { stdio: 'inherit' }
  );

  console.log(`\n🎉 [SUKSES BESAR] Video Edukasi Arsitektur Ritel Selesai:`);
  console.log(`   File: ${finalOutput}`);
  console.log(`   Durasi: ${totalDuration} detik (~${(totalDuration / 60).toFixed(1)} menit)`);

  console.log('\n7. Mengonversi ke Format Shorts 9:16 (Center Crop 1080x1920)...');
  const shortsOutput = path.join(PUBLIC_DIR, 'temp-crop-legacy.mp4');
  execFileSync(
    ffmpeg,
    [
      '-y',
      '-i', finalOutput,
      '-vf', 'crop=w=ih*9/16:h=ih:x=(iw-ow)/2:y=0,scale=1080:1920:flags=lanczos',
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '18',
      '-c:a', 'copy',
      shortsOutput,
    ],
    { stdio: 'inherit' }
  );
  console.log(`✅ [Shorts 9:16 Selesai] File: ${shortsOutput}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runMasterRender().catch((err) => {
    console.error('Master render failed:', err);
    process.exit(1);
  });
}
