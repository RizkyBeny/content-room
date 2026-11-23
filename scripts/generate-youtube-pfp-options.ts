import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { flowClient } from '../lib/flowMcp/client';

const ROOT_DIR = process.cwd();
const AVATAR_DIR = path.join(ROOT_DIR, 'public', 'renders', 'juragan-pov-sweetspot-7min', 'avatar');
const ARTIFACTS_DIR = '/Users/beny/.gemini/antigravity/brain/c1f4eeab-ead0-4e16-959d-7cc9f8cd8dd2';

fs.mkdirSync(AVATAR_DIR, { recursive: true });

function resolveFfmpegBin(): string {
  const localFfmpeg = path.resolve(ROOT_DIR, 'bin', 'ffmpeg');
  return fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
}
const ffmpeg = resolveFfmpegBin();

// -------------------------------------------------------------
// OPTION 2: Modern Monogram "JP" (Geometric Golden Viewfinder)
// -------------------------------------------------------------
function generateSvgOption2(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <!-- Background Gradient -->
    <radialGradient id="bgGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#182030"/>
      <stop offset="70%" stop-color="#0B0E14"/>
      <stop offset="100%" stop-color="#06080C"/>
    </radialGradient>

    <!-- Gold Gradients -->
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFE072"/>
      <stop offset="40%" stop-color="#FFB800"/>
      <stop offset="85%" stop-color="#E58A00"/>
      <stop offset="100%" stop-color="#A65B00"/>
    </linearGradient>

    <linearGradient id="greenGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#5BFF9E"/>
      <stop offset="100%" stop-color="#10B981"/>
    </linearGradient>

    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="24" result="blur"/>
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>

    <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="60" result="blur"/>
    </filter>
  </defs>

  <!-- Base Dark Canvas -->
  <rect width="1024" height="1024" fill="url(#bgGrad)"/>

  <!-- Subtle Central Ambient Glow -->
  <circle cx="512" cy="512" r="380" fill="#FFB800" opacity="0.08" filter="url(#softGlow)"/>

  <!-- Outer Circular Border with Viewfinder Crosshair Accents -->
  <circle cx="512" cy="512" r="472" fill="none" stroke="#252D3D" stroke-width="6"/>
  <circle cx="512" cy="512" r="456" fill="none" stroke="url(#goldGrad)" stroke-width="4" stroke-opacity="0.45" stroke-dasharray="24 16"/>

  <!-- Viewfinder Target Corners -->
  <path d="M 512 70 L 512 110" stroke="#FFB800" stroke-width="8" stroke-linecap="round"/>
  <path d="M 512 954 L 512 914" stroke="#FFB800" stroke-width="8" stroke-linecap="round"/>
  <path d="M 70 512 L 110 512" stroke="#FFB800" stroke-width="8" stroke-linecap="round"/>
  <path d="M 954 512 L 914 512" stroke="#FFB800" stroke-width="8" stroke-linecap="round"/>

  <!-- Center Emblem Group -->
  <g transform="translate(0, -20)">
    <!-- Stylized Crown on Letter J -->
    <path d="M 330 290 L 380 345 L 440 270 L 500 345 L 550 290 L 535 375 L 345 375 Z" 
          fill="url(#goldGrad)" filter="url(#glow)"/>
    <circle cx="330" cy="285" r="9" fill="#FFE072"/>
    <circle cx="440" cy="265" r="12" fill="#FFE072"/>
    <circle cx="550" cy="285" r="9" fill="#FFE072"/>

    <!-- MONOGRAM 'J' -->
    <path d="M 440 395 
             L 440 580 
             C 440 680, 360 740, 270 710 
             C 210 690, 180 620, 195 565 
             L 265 585 
             C 255 615, 270 645, 305 655 
             C 345 665, 370 635, 370 575 
             L 370 395 
             Z" 
          fill="url(#goldGrad)" filter="url(#glow)"/>

    <!-- MONOGRAM 'P' -->
    <path d="M 480 395 
             L 690 395 
             C 775 395, 835 445, 835 525 
             C 835 605, 775 655, 690 655 
             L 550 655 
             L 550 780 
             L 480 780 
             Z 
             M 550 460 
             L 680 460 
             C 725 460, 765 485, 765 525 
             C 765 565, 725 590, 680 590 
             L 550 590 
             Z" 
          fill="#FFFFFF"/>

    <!-- Camera Lens Focus Iris inside 'P' loop -->
    <circle cx="658" cy="525" r="32" fill="url(#greenGrad)" filter="url(#glow)"/>
    <circle cx="658" cy="525" r="14" fill="#0B0E14"/>
    <circle cx="658" cy="525" r="6" fill="#5BFF9E"/>
  </g>

  <!-- Tagline Banner at Bottom -->
  <rect x="262" y="810" width="500" height="64" rx="32" fill="#151A24" stroke="url(#goldGrad)" stroke-width="2"/>
  <text x="512" y="852" 
        font-family="system-ui, -apple-system, sans-serif" 
        font-weight="900" 
        font-size="28" 
        letter-spacing="5" 
        fill="#FFB800" 
        text-anchor="middle">JURAGAN POV</text>
</svg>`;
}

// ------------------------------------------------------------------
// OPTION 3: Emblem Badge "Warung x Growth Chart" (Ekonomi Rakyat)
// ------------------------------------------------------------------
function generateSvgOption3(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <!-- Background Gradient -->
    <radialGradient id="badgeBg" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#1A2333"/>
      <stop offset="80%" stop-color="#0B0F17"/>
      <stop offset="100%" stop-color="#05080C"/>
    </radialGradient>

    <linearGradient id="goldSheen" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFF2B2"/>
      <stop offset="35%" stop-color="#FFB800"/>
      <stop offset="75%" stop-color="#E58A00"/>
      <stop offset="100%" stop-color="#B26500"/>
    </linearGradient>

    <linearGradient id="chartGreen" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#10B981"/>
      <stop offset="100%" stop-color="#4ADE80"/>
    </linearGradient>

    <filter id="strongGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="18" result="blur"/>
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>
  </defs>

  <!-- Base Dark Canvas -->
  <rect width="1024" height="1024" fill="url(#badgeBg)"/>

  <!-- Outer Stamped Seal Rim -->
  <circle cx="512" cy="512" r="476" fill="none" stroke="#2A354A" stroke-width="8"/>
  <circle cx="512" cy="512" r="454" fill="none" stroke="url(#goldSheen)" stroke-width="6"/>
  <circle cx="512" cy="512" r="436" fill="none" stroke="url(#goldSheen)" stroke-width="2" stroke-dasharray="14 10"/>

  <!-- Upper Arch Text -->
  <path id="textArcTop" d="M 180 512 A 332 332 0 0 1 844 512" fill="none"/>
  <text font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="34" letter-spacing="10" fill="#E2E8F0">
    <textPath href="#textArcTop" startOffset="50%" text-anchor="middle">
      SIMULASI BISNIS RAKYAT
    </textPath>
  </text>

  <!-- Lower Arch Text -->
  <path id="textArcBottom" d="M 844 512 A 332 332 0 0 1 180 512" fill="none"/>
  <text font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="28" letter-spacing="12" fill="#FFB800">
    <textPath href="#textArcBottom" startOffset="50%" text-anchor="middle">
      • BONGKAR DAPUR CUAN •
    </textPath>
  </text>

  <!-- Inner Seal Shield -->
  <circle cx="512" cy="512" r="285" fill="#111622" stroke="url(#goldSheen)" stroke-width="4"/>

  <!-- Iconography: Stylized Warung Roof & Geometric Rising Growth Arrow -->
  <g transform="translate(0, -10)">
    <!-- Warung Roof Trapeze -->
    <path d="M 330 460 L 512 335 L 694 460 L 650 460 L 512 365 L 374 460 Z" 
          fill="url(#goldSheen)" filter="url(#strongGlow)"/>

    <!-- Warung Pillars & Counter Base -->
    <rect x="385" y="475" width="254" height="135" rx="10" fill="#1A2232" stroke="#374151" stroke-width="3"/>
    
    <!-- Pertamini & Groceries Miniature Accents inside Warung -->
    <rect x="415" y="505" width="40" height="75" rx="6" fill="#EF4444"/>
    <rect x="423" y="515" width="24" height="20" rx="3" fill="#FFFFFF"/>
    <rect x="475" y="525" width="74" height="55" rx="4" fill="#3B82F6"/>
    <circle cx="585" cy="545" r="22" fill="#F59E0B"/>

    <!-- Dynamic Ascending Exponential Growth Arrow (Cuan Melompat) -->
    <path d="M 320 630 
             Q 450 630 550 510 
             L 660 375 
             L 685 435 
             L 730 330 
             L 625 345 
             L 655 375 
             Q 535 500 320 600 Z" 
          fill="url(#chartGreen)" filter="url(#strongGlow)"/>
  </g>

  <!-- Center Badge Ribbon: JURAGAN POV -->
  <g transform="translate(512, 690)">
    <rect x="-240" y="-36" width="480" height="72" rx="14" fill="#FFB800" stroke="#FFFFFF" stroke-width="3" filter="url(#strongGlow)"/>
    <text x="0" y="14" 
          font-family="system-ui, -apple-system, sans-serif" 
          font-weight="900" 
          font-size="40" 
          letter-spacing="4" 
          fill="#0B0E14" 
          text-anchor="middle">JURAGAN POV</text>
  </g>
</svg>`;
}

// -------------------------------------------------------------
// Helper: Create Circular Mask Preview (Showing YouTube Crop)
// -------------------------------------------------------------
function makeCircularPreview(sourceImgPath: string, destImgPath: string): void {
  // Uses FFmpeg to overlay a circular mask with dark backdrop and round border
  execFileSync(ffmpeg, [
    '-y',
    '-i', sourceImgPath,
    '-filter_complex', `[0:v]format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(lte(pow(X-512,2)+pow(Y-512,2),pow(490,2)),255,0)'[circle];[circle]drawbox=x=0:y=0:w=1024:h=1024:color=black@0.0[out]`,
    '-map', '[out]',
    destImgPath,
  ]);
}

async function main() {
  console.log('========================================================================');
  console.log('  🎨 JURAGAN POV: GENERATE YOUTUBE PROFILE PICTURE OPTIONS');
  console.log('========================================================================\n');

  // 1. Generate Option 2 (Monogram JP)
  console.log('1. Rendering Option 2: Modern Monogram "JP" (Geometric Golden Viewfinder)...');
  const svgOpt2Path = path.join(AVATAR_DIR, 'opt-2-monogram-jp.svg');
  const pngOpt2Path = path.join(AVATAR_DIR, 'opt-2-monogram-jp.png');
  fs.writeFileSync(svgOpt2Path, generateSvgOption2(), 'utf-8');

  // Render SVG to 1024x1024 PNG
  execFileSync('qlmanage', ['-t', '-s', '1024', '-o', AVATAR_DIR, svgOpt2Path]);
  const tempPng2 = path.join(AVATAR_DIR, 'opt-2-monogram-jp.svg.png');
  if (fs.existsSync(tempPng2)) {
    fs.renameSync(tempPng2, pngOpt2Path);
    console.log(`   ✅ Selesai Option 2: ${pngOpt2Path}`);
  }

  // 2. Generate Option 3 (Emblem Badge Warung x Growth)
  console.log('\n2. Rendering Option 3: Emblem Badge "Warung x Growth Chart"...');
  const svgOpt3Path = path.join(AVATAR_DIR, 'opt-3-warung-badge.svg');
  const pngOpt3Path = path.join(AVATAR_DIR, 'opt-3-warung-badge.png');
  fs.writeFileSync(svgOpt3Path, generateSvgOption3(), 'utf-8');

  execFileSync('qlmanage', ['-t', '-s', '1024', '-o', AVATAR_DIR, svgOpt3Path]);
  const tempPng3 = path.join(AVATAR_DIR, 'opt-3-warung-badge.svg.png');
  if (fs.existsSync(tempPng3)) {
    fs.renameSync(tempPng3, pngOpt3Path);
    console.log(`   ✅ Selesai Option 3: ${pngOpt3Path}`);
  }

  // 3. Generate Option 1 (Mascot "Juragan Muda") via Google Flow MCP (1:1)
  console.log('\n3. Generating Option 1: Mascot "Juragan Muda" via Flow MCP (1:1)...');
  const pngOpt1Path = path.join(AVATAR_DIR, 'opt-1-mascot-juragan-muda.png');
  try {
    const res = await flowClient.generate({
      project: 'juragan-pov-avatar',
      prompt: "Iconic 1:1 circular-safe YouTube profile avatar (1024x1024). A friendly, confident young 27-year-old Indonesian male entrepreneur smiling warmly, wearing a smart casual dark navy polo shirt with rolled-up sleeves, arms crossed, warm studio rim lighting. Behind him is a vibrant circular golden coin halo in amber #FFB800 with a subtle green accent #2ECC71. Clean modern editorial vector illustration, thick confident linework, ultra-sharp, centered composition, circular crop safe, solid dark navy background #0D1117.",
      type: 'image',
      aspect: '1:1',
      max_credits: 0,
    });

    if (res.task_id) {
      console.log(`   ⏳ Task ${res.task_id} queued. Menunggu render Flow MCP...`);
      const waitRes = await flowClient.waitForJob(res.task_id, 180);
      if (waitRes.finished && waitRes.files?.[0] && fs.existsSync(waitRes.files[0])) {
        // Convert whatever flow output (jpeg/png) to standard 1024x1024 png
        execFileSync(ffmpeg, ['-y', '-i', waitRes.files[0], '-vf', 'scale=1024:1024', pngOpt1Path]);
        console.log(`   ✅ Selesai Option 1: ${pngOpt1Path}`);
      }
    }
  } catch (err: any) {
    console.warn(`   ⚠️ Fallback Option 1: ${err.message}`);
    // If flow takes time, copy smiling shopkeeper from episode 1
    const fallbackSrc = path.join(ROOT_DIR, 'public', 'renders', 'juragan-pov-sweetspot-7min', 'keyframes', 'juragan-16-success-smile-doorframe.jpg');
    if (fs.existsSync(fallbackSrc)) {
      execFileSync(ffmpeg, ['-y', '-i', fallbackSrc, '-vf', 'crop=ih:ih,scale=1024:1024', pngOpt1Path]);
    }
  }

  // 4. Generate Option 4: POV First-Person Aperture & Neon Cuan via Flow MCP (1:1)
  console.log('\n4. Generating Option 4: POV Camera Aperture & Neon Cuan via Flow MCP (1:1)...');
  const pngOpt4Path = path.join(AVATAR_DIR, 'opt-4-pov-aperture-neon.png');
  try {
    const res = await flowClient.generate({
      project: 'juragan-pov-avatar',
      prompt: "Ultra-stylish 1:1 YouTube profile logo icon (1024x1024). A stylized camera lens aperture iris combining with a golden Indonesian Rupiah coin emblem in the center. Glowing warm amber #FFB800 rim and emerald neon #2ECC71 accents, high contrast, clean vector linework, centered circular composition, circular crop safe, dark obsidian background #090C12.",
      type: 'image',
      aspect: '1:1',
      max_credits: 0,
    });

    if (res.task_id) {
      console.log(`   ⏳ Task ${res.task_id} queued. Menunggu render Flow MCP...`);
      const waitRes = await flowClient.waitForJob(res.task_id, 180);
      if (waitRes.finished && waitRes.files?.[0] && fs.existsSync(waitRes.files[0])) {
        execFileSync(ffmpeg, ['-y', '-i', waitRes.files[0], '-vf', 'scale=1024:1024', pngOpt4Path]);
        console.log(`   ✅ Selesai Option 4: ${pngOpt4Path}`);
      }
    }
  } catch (err: any) {
    console.warn(`   ⚠️ Fallback Option 4: ${err.message}`);
    const fallbackSrc = path.join(ROOT_DIR, 'public', 'renders', 'juragan-pov-sweetspot-7min', 'keyframes', 'cover-shot-00.jpg');
    if (fs.existsSync(fallbackSrc)) {
      execFileSync(ffmpeg, ['-y', '-i', fallbackSrc, '-vf', 'crop=ih:ih,scale=1024:1024', pngOpt4Path]);
    }
  }

  // 5. Copy all generated avatars to Artifacts directory for brain embedding
  console.log('\n5. Menyalin aset ke direktori Artifacts Brain...');
  const options = [
    { id: 'opt-1-mascot-juragan-muda', file: pngOpt1Path, title: 'Opsi 1: Mascot "Juragan Muda"' },
    { id: 'opt-2-monogram-jp', file: pngOpt2Path, title: 'Opsi 2: Monogram "JP" (Geometric Viewfinder)' },
    { id: 'opt-3-warung-badge', file: pngOpt3Path, title: 'Opsi 3: Emblem Badge "Warung x Growth"' },
    { id: 'opt-4-pov-aperture-neon', file: pngOpt4Path, title: 'Opsi 4: POV Aperture & Coin' },
  ];

  for (const opt of options) {
    if (fs.existsSync(opt.file)) {
      const artPath = path.join(ARTIFACTS_DIR, `avatar-${opt.id}.png`);
      fs.copyFileSync(opt.file, artPath);
      console.log(`   Saved artifact: ${path.basename(artPath)}`);
    }
  }

  // 6. Build Interactive Avatar Selection Portal HTML
  console.log('\n6. Menyusun Portal Pemilihan Avatar YouTube...');
  const portalHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>JURAGAN POV — Pilihan Foto Profil YouTube (1:1)</title>
  <style>
    :root {
      --bg: #0B0E14;
      --card: #151A24;
      --border: #232B3B;
      --gold: #FFB800;
      --green: #10B981;
      --text: #F8FAFC;
      --muted: #94A3B8;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      padding: 40px 20px;
    }
    .container { max-width: 1100px; margin: 0 auto; }
    .header { text-align: center; margin-bottom: 40px; }
    .badge {
      display: inline-block;
      padding: 6px 14px;
      background: rgba(255, 184, 0, 0.15);
      color: var(--gold);
      border: 1px solid var(--gold);
      border-radius: 20px;
      font-weight: 700;
      font-size: 12px;
      letter-spacing: 2px;
      text-transform: uppercase;
      margin-bottom: 12px;
    }
    h1 { margin: 0 0 10px; font-size: 32px; font-weight: 900; }
    p { color: var(--muted); margin: 0; font-size: 16px; }

    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 24px;
      margin-top: 30px;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 24px;
      text-align: center;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      transition: transform 0.2s, border-color 0.2s;
    }
    .card:hover {
      transform: translateY(-4px);
      border-color: var(--gold);
    }
    .avatar-wrapper {
      position: relative;
      width: 180px;
      height: 180px;
      margin: 0 auto 18px;
    }
    /* Square Preview */
    .avatar-img {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid var(--gold);
      box-shadow: 0 12px 28px rgba(0,0,0,0.6), 0 0 16px rgba(255,184,0,0.25);
    }
    .tag {
      font-size: 11px;
      font-weight: 700;
      color: var(--green);
      letter-spacing: 1.5px;
      text-transform: uppercase;
      margin-bottom: 6px;
    }
    .card h3 {
      margin: 0 0 8px;
      font-size: 18px;
      font-weight: 800;
    }
    .card p {
      font-size: 13px;
      line-height: 1.5;
      color: var(--muted);
      margin-bottom: 20px;
      flex-grow: 1;
    }
    .btn-download {
      display: block;
      padding: 10px 16px;
      background: var(--gold);
      color: #000;
      text-decoration: none;
      font-weight: 700;
      font-size: 13px;
      border-radius: 8px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      transition: background 0.2s;
    }
    .btn-download:hover {
      background: #FFE072;
    }

    .yt-mockup {
      background: #0F131C;
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 24px;
      margin-top: 40px;
    }
    .yt-mockup h3 { margin-top: 0; font-size: 18px; }
    .mock-row {
      display: flex;
      align-items: center;
      gap: 16px;
      background: #171D2B;
      padding: 14px 20px;
      border-radius: 12px;
      margin-bottom: 12px;
    }
    .mock-row img {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      object-fit: cover;
      border: 2px solid var(--gold);
    }
    .mock-row .info { flex-grow: 1; }
    .mock-row .title { font-weight: 700; font-size: 14px; }
    .mock-row .sub { font-size: 12px; color: var(--muted); }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <span class="badge">BRANDING KIT YOUTUBE</span>
      <h1>Pilihan Foto Profil (Avatar 1:1) — JURAGAN POV</h1>
      <p>Format 1024x1024 • Safe-zone Circular Crop • Dioptimasi untuk icon mobile (36px) & channel banner (120px)</p>
    </div>

    <div class="grid">
      <!-- Opsi 1 -->
      <div class="card">
        <div class="avatar-wrapper">
          <img src="./opt-1-mascot-juragan-muda.png" alt="Mascot Juragan Muda" class="avatar-img">
        </div>
        <div class="tag">Karakter Maskot</div>
        <h3>Opsi 1: Juragan Muda</h3>
        <p>Karakter anak muda Indonesia percaya diri dengan halo koin emas. Pendekatan personal, hangat, dan sangat relatable bagi audiens muda.</p>
        <a href="./opt-1-mascot-juragan-muda.png" download class="btn-download">⬇️ Download (1024x1024)</a>
      </div>

      <!-- Opsi 2 -->
      <div class="card">
        <div class="avatar-wrapper">
          <img src="./opt-2-monogram-jp.png" alt="Monogram JP" class="avatar-img">
        </div>
        <div class="tag">Logomark Rekomendasi</div>
        <h3>Opsi 2: Monogram "JP"</h3>
        <p>Inisial "JP" geometris dengan mahkota emas di huruf J dan lensa bidik kamera di huruf P. Sangat iconic, mewah, dan terbaca jelas di ukuran 36px.</p>
        <a href="./opt-2-monogram-jp.png" download class="btn-download">⬇️ Download (1024x1024)</a>
      </div>

      <!-- Opsi 3 -->
      <div class="card">
        <div class="avatar-wrapper">
          <img src="./opt-3-warung-badge.png" alt="Warung Badge" class="avatar-img">
        </div>
        <div class="tag">Emblem Stamped Seal</div>
        <h3>Opsi 3: Emblem Warung x Cuan</h3>
        <p>Siluet atap Warung Madura berpadu grafik finansial melesat naik dengan stempel koin. Menonjolkan identitas "Simulasi Nyata Bisnis Rakyat".</p>
        <a href="./opt-3-warung-badge.png" download class="btn-download">⬇️ Download (1024x1024)</a>
      </div>

      <!-- Opsi 4 -->
      <div class="card">
        <div class="avatar-wrapper">
          <img src="./opt-4-pov-aperture-neon.png" alt="POV Aperture" class="avatar-img">
        </div>
        <div class="tag">POV Viewfinder</div>
        <h3>Opsi 4: Aperture & Neon Cuan</h3>
        <p>Iris lensa kamera berpadu koin emas berpendar neon. Cocok untuk citra channel investigasi bisnis dan simulasi first-person yang modern.</p>
        <a href="./opt-4-pov-aperture-neon.png" download class="btn-download">⬇️ Download (1024x1024)</a>
      </div>
    </div>

    <!-- YouTube UI Mockup -->
    <div class="yt-mockup">
      <h3>📱 Simulasi Tampilan Nyata di YouTube Comment & Channel</h3>
      <div class="mock-row">
        <img src="./opt-2-monogram-jp.png" alt="JP">
        <div class="info">
          <div class="title">JURAGAN POV <span style="font-size:11px; background:#2A354A; padding:2px 6px; border-radius:4px; margin-left:6px; color:#FFB800;">OFFICIAL</span></div>
          <div class="sub">POV: Lu Modal 50 Juta Buka Warung Madura di Depan Indomaret • 12 jam yang lalu</div>
        </div>
      </div>
      <div class="mock-row">
        <img src="./opt-1-mascot-juragan-muda.png" alt="Mascot">
        <div class="info">
          <div class="title">JURAGAN POV (Opsi Maskot)</div>
          <div class="sub">Komentar tersemat: "Menurut kalian, lebih worth it modal 50 juta buat warung atau DP mobil?"</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

  fs.writeFileSync(path.join(AVATAR_DIR, 'index.html'), portalHtml, 'utf-8');
  console.log(`✅ Review Portal Avatar Siap: ${path.join(AVATAR_DIR, 'index.html')}`);

  console.log('\n========================================================================');
  console.log('🎉 4 OPSI FOTO PROFIL YOUTUBE SELESAI DIBUAT!');
  console.log('========================================================================\n');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
