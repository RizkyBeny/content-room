import fs from 'node:fs';
import path from 'node:path';
import { CaptionPhrase, ShotTiming } from '../audio/noirAudioPipeline';

export interface OverlayWidget {
  id: string;
  type: 'receipt' | 'cashflow' | 'chapter' | 'badge';
  title?: string;
  items?: Array<{ label: string; value: string; isBold?: boolean }>;
  highlightText?: string;
  startSec: number;
  endSec: number;
}

export interface JuraganPovVideoConfig {
  jobId: string;
  title: string;
  aspectRatio: '16:9' | '9:16';
  totalDurationSec: number;
  coverImagePath: string;
  shotImages: Array<{ shot: number; imagePath: string }>;
  shotTimings: ShotTiming[];
  phrases: CaptionPhrase[];
  topKeywords?: Array<{ id: string; text: string; start: number; end: number }>;
  widgets?: OverlayWidget[];
  cleanMode?: boolean;
  outputDir: string;
}

export function generateJuraganPovHyperframesHtml(config: JuraganPovVideoConfig): string {
  const {
    jobId,
    title,
    aspectRatio = '16:9',
    totalDurationSec,
    coverImagePath,
    shotImages,
    shotTimings,
    phrases,
    topKeywords = [],
    widgets = [],
    cleanMode = false,
    outputDir,
  } = config;

  fs.mkdirSync(outputDir, { recursive: true });
  const assetsDir = path.join(outputDir, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });

  const isPortrait = aspectRatio === '9:16';
  const width = isPortrait ? 1080 : 1920;
  const height = isPortrait ? 1920 : 1080;

  // 1. Copy Cover Image
  const coverDestName = 'cover-shot-00.jpg';
  const coverDestPath = path.join(assetsDir, coverDestName);
  if (fs.existsSync(coverImagePath)) {
    fs.copyFileSync(coverImagePath, coverDestPath);
  }

  // 2. Copy Shot Assets
  const shotsWithLocalAssets: Array<{
    shot: number;
    assetName: string;
    isVideo: boolean;
    timing: ShotTiming;
  }> = [];

  shotTimings.forEach((timing) => {
    const shotNum = timing.shot;
    const shotNumStr = String(shotNum).padStart(2, '0');
    const source = shotImages.find((s) => s.shot === shotNum)?.imagePath || '';
    const isVideo = source.endsWith('.mp4') || source.endsWith('.webm');
    const ext = isVideo ? path.extname(source) : '.jpg';
    const assetName = `shot-${shotNumStr}${ext}`;
    const destPath = path.join(assetsDir, assetName);

    if (source && fs.existsSync(source)) {
      fs.copyFileSync(source, destPath);
    }

    shotsWithLocalAssets.push({
      shot: shotNum,
      assetName,
      isVideo,
      timing,
    });
  });

  // 3. Ken Burns Camera Motions tailored for 16:9 or 9:16
  const cameraMotions = isPortrait
    ? [
        { from: { scale: 1.0, x: 0, y: 0 }, to: { scale: 1.08, x: 0, y: -25 } },
        { from: { scale: 1.08, x: 0, y: 0 }, to: { scale: 1.01, x: 0, y: 0 } },
        { from: { scale: 1.0, x: -20, y: 0 }, to: { scale: 1.08, x: 20, y: -15 } },
        { from: { scale: 1.06, x: 0, y: -30 }, to: { scale: 1.02, x: 0, y: 30 } },
      ]
    : [
        { from: { scale: 1.0, x: 0, y: 0 }, to: { scale: 1.07, x: -35, y: -15 } },
        { from: { scale: 1.08, x: 30, y: -10 }, to: { scale: 1.01, x: 0, y: 0 } },
        { from: { scale: 1.02, x: -40, y: 0 }, to: { scale: 1.07, x: 40, y: -20 } },
        { from: { scale: 1.06, x: 0, y: -25 }, to: { scale: 1.02, x: 0, y: 25 } },
      ];

  const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800;900&family=JetBrains+Mono:wght@500;700;800&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    html, body {
      width: ${width}px;
      height: ${height}px;
      overflow: hidden;
      background: #12151C;
      font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
      color: #F8FAFC;
    }
    #root {
      position: relative;
      width: ${width}px;
      height: ${height}px;
      overflow: hidden;
      background: #141822;
    }

    /* Clean Subtle Edge Vignette (Non-intrusive) */
    .vignette {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 10;
      background: radial-gradient(circle at 50% 50%, transparent 65%, rgba(10,13,18,0.45) 100%);
    }

    /* Visual Background Layers (Vibrant full-bleed) */
    .bg-layer {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      opacity: 0;
      will-change: transform, opacity;
    }

    /* Top Brand Watermark */
    .channel-tag {
      position: absolute;
      top: ${isPortrait ? '65px' : '45px'};
      left: ${isPortrait ? '50px' : '65px'};
      z-index: 25;
      display: flex;
      align-items: center;
      gap: 12px;
      background: rgba(14, 17, 22, 0.78);
      border: 1px solid rgba(229, 169, 60, 0.4);
      padding: 8px 18px;
      border-radius: 999px;
      backdrop-filter: blur(12px);
    }
    .channel-tag .dot {
      width: 10px;
      height: 10px;
      background: #E5A93C;
      border-radius: 50%;
      box-shadow: 0 0 10px #E5A93C;
    }
    .channel-tag .name {
      font-size: ${isPortrait ? '20px' : '15px'};
      font-weight: 800;
      letter-spacing: 2px;
      color: #F8FAFC;
      text-transform: uppercase;
    }

    /* Top Keyword Banner Flash */
    .keyword-container {
      position: absolute;
      top: ${isPortrait ? '135px' : '42px'};
      ${isPortrait ? 'left: 0; width: 100%; display: flex; justify-content: center;' : 'right: 65px;'}
      z-index: 26;
      pointer-events: none;
    }
    .keyword-pill {
      display: inline-block;
      opacity: 0;
      transform: translateY(-8px) scale(0.95);
      background: linear-gradient(135deg, #1C2331 0%, #0F141D 100%);
      border: 2px solid #E5A93C;
      color: #E5A93C;
      padding: ${isPortrait ? '12px 28px' : '8px 22px'};
      border-radius: 8px;
      font-family: 'Space Grotesk', sans-serif;
      font-size: ${isPortrait ? '26px' : '16px'};
      font-weight: 700;
      letter-spacing: 2.5px;
      text-transform: uppercase;
      box-shadow: 0 8px 24px rgba(0,0,0,0.65), 0 0 16px rgba(229,169,60,0.25);
    }

    /* Simulation Receipt Widget (Card Modal) */
    .widget-container {
      position: absolute;
      ${isPortrait ? 'bottom: 720px; left: 60px; width: 680px;' : 'bottom: 120px; right: 75px; width: 440px;'}
      z-index: 27;
      pointer-events: none;
    }
    .receipt-card {
      background: rgba(14, 18, 24, 0.94);
      border: ${isPortrait ? '2px solid rgba(229, 169, 60, 0.65)' : '1px solid rgba(229, 169, 60, 0.45)'};
      border-radius: ${isPortrait ? '20px' : '14px'};
      padding: ${isPortrait ? '28px 32px' : '22px'};
      backdrop-filter: blur(16px);
      box-shadow: 0 16px 40px rgba(0,0,0,0.85), 0 0 20px rgba(229,169,60,0.15);
      opacity: 0;
      transform: translateY(20px) scale(0.95);
      color: #F8FAFC;
    }
    .receipt-card .header-title {
      font-family: 'JetBrains Mono', monospace;
      font-size: ${isPortrait ? '18px' : '13px'};
      font-weight: 700;
      color: #E5A93C;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      margin-bottom: ${isPortrait ? '18px' : '14px'};
      border-bottom: 1px dashed rgba(255,255,255,0.2);
      padding-bottom: ${isPortrait ? '12px' : '8px'};
      display: flex;
      justify-content: space-between;
    }
    .receipt-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: ${isPortrait ? '12px' : '8px'};
      font-family: 'JetBrains Mono', monospace;
      font-size: ${isPortrait ? '20px' : '14px'};
      color: #CBD5E1;
    }
    .receipt-row.bold {
      font-weight: 700;
      color: #F8FAFC;
      border-top: 1px solid rgba(255,255,255,0.12);
      padding-top: ${isPortrait ? '12px' : '8px'};
      margin-top: ${isPortrait ? '14px' : '10px'};
    }
    .receipt-row .val {
      color: #2ECC71;
      font-weight: 700;
    }

    /* Subtitles / Autocaption Karaoke - Opsi 2 Micro-Pill Translucent */
    .captions-wrapper {
      position: absolute;
      ${isPortrait ? 'bottom: 420px; width: 100%; padding: 0 40px;' : 'bottom: 50px; width: 100%; padding: 0 120px;'}
      z-index: 30;
      text-align: center;
      pointer-events: none;
    }
    .caption-box {
      display: inline-block;
      max-width: ${isPortrait ? '920px' : '1400px'};
      background: rgba(0, 0, 0, 0.45);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: ${isPortrait ? '16px' : '12px'};
      padding: ${isPortrait ? '14px 28px' : '12px 24px'};
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
    }
    .caption-phrase {
      opacity: 0;
      display: none;
      font-size: ${isPortrait ? '36px' : '26px'};
      font-weight: 700;
      line-height: 1.35;
      letter-spacing: 0.2px;
      color: #F8FAFC;
    }
    .word-span {
      display: inline-block;
      margin: 0 4px;
      color: rgba(248, 250, 252, 0.88);
      transition: color 0.12s ease, transform 0.12s ease;
    }
    .word-span.active {
      color: #FFB800;
      font-weight: 800;
      transform: scale(1.06);
      text-shadow: 0 0 14px rgba(255, 184, 0, 0.55);
    }
  </style>
</head>
<body data-duration="${totalDurationSec.toFixed(3)}">
  <div id="root" data-composition-id="main" data-start="0" data-duration="${totalDurationSec.toFixed(3)}" data-width="${width}" data-height="${height}">
    <div class="vignette"></div>

    ${cleanMode ? '' : `
    <!-- Top Watermark -->
    <div class="channel-tag">
      <div class="dot"></div>
      <div class="name">JURAGAN POV</div>
    </div>

    <!-- Top Keyword Pill -->
    <div class="keyword-container">
      ${topKeywords
        .map(
          (k) => `<div class="keyword-pill" id="kw-${k.id}">${k.text}</div>`
        )
        .join('')}
    </div>
    `}

    <!-- Image Timeline Layers -->
    <img id="bg-cover" class="bg-layer" src="assets/cover-shot-00.jpg" style="opacity:1;">
    ${shotsWithLocalAssets
      .map(
        (s) =>
          `<img id="bg-shot-${s.shot}" class="bg-layer" src="assets/${s.assetName}">`
      )
      .join('\n    ')}

    ${cleanMode ? '' : `
    <!-- Dynamic Simulation Widget (Receipt / Struk) -->
    <div class="widget-container">
      ${widgets
        .map(
          (w) => `
        <div class="receipt-card" id="widget-${w.id}">
          <div class="header-title">
            <span>${w.title || 'SIMULASI ANGGARAN'}</span>
            <span>POV KAS</span>
          </div>
          ${(w.items || [])
            .map(
              (item) => `
            <div class="receipt-row ${item.isBold ? 'bold' : ''}">
              <span>${item.label}</span>
              <span class="val">${item.value}</span>
            </div>`
            )
            .join('')}
        </div>`
        )
        .join('\n')}
    </div>
    `}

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

    // 1. Cover Layer Fadeout
    masterTl.to("#bg-cover", {
      opacity: 0,
      duration: 0.6,
      ease: "power2.inOut"
    }, 1.2);

    // 2. Shot Transitions & Ken Burns
    ${shotsWithLocalAssets
      .map((s, idx) => {
        const motion = cameraMotions[idx % cameraMotions.length];
        const dur = s.timing.durationSec;
        const start = s.timing.startSec;
        return `
    // Shot ${s.shot}
    masterTl.set("#bg-shot-${s.shot}", {
      opacity: 0,
      scale: ${motion.from.scale},
      x: ${motion.from.x},
      y: ${motion.from.y}
    }, 0);

    masterTl.to("#bg-shot-${s.shot}", {
      opacity: 1,
      duration: ${isPortrait ? '0.22' : '0.55'},
      ease: "power2.out"
    }, ${start});

    masterTl.to("#bg-shot-${s.shot}", {
      scale: ${motion.to.scale},
      x: ${motion.to.x},
      y: ${motion.to.y},
      duration: ${dur},
      ease: "none"
    }, ${start});
    `;
      })
      .join('\n')}

    // 3. Top Keywords Animations (Omitted in cleanMode)
    ${cleanMode ? '' : topKeywords
      .map(
        (k) => `
    masterTl.to("#kw-${k.id}", {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.35,
      ease: "back.out(1.5)"
    }, ${k.start});
    masterTl.to("#kw-${k.id}", {
      opacity: 0,
      y: -8,
      scale: 0.95,
      duration: 0.3,
      ease: "power2.in"
    }, ${k.end});`
      )
      .join('\n')}

    // 4. Widgets / Receipt Card Animations (Omitted in cleanMode)
    ${cleanMode ? '' : widgets
      .map(
        (w) => `
    masterTl.to("#widget-${w.id}", {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.45,
      ease: "back.out(1.4)"
    }, ${w.startSec});
    masterTl.to("#widget-${w.id}", {
      opacity: 0,
      y: 20,
      scale: 0.95,
      duration: 0.4,
      ease: "power2.in"
    }, ${w.endSec});`
      )
      .join('\n')}

    // 5. Captions & Karaoke Word Highlights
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
      duration: 0.1
    }, ${w.start});
    masterTl.to("#w-${p.id}-${wIdx}", {
      className: "word-span",
      duration: 0.1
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
    window.__totalDuration = ${totalDurationSec};
  </script>
</body>
</html>`;

  const htmlPath = path.join(outputDir, 'index.html');
  fs.writeFileSync(htmlPath, htmlContent, 'utf-8');
  return htmlPath;
}
