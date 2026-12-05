import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const PROJECT_ID = 'minimarket-vs-warung-kelontong';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const VIDEO_PATH = path.join(PUBLIC_DIR, 'minimarket-vs-warung-kelontong-14shots-shorts.mp4');
const SNAPSHOTS_DIR = path.join(PUBLIC_DIR, 'snapshots-14shots');

fs.mkdirSync(SNAPSHOTS_DIR, { recursive: true });

function resolveFfmpegBin(): { ffmpeg: string; ffprobe: string } {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  const ffmpeg = fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
  const ffprobe = fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe';
  return { ffmpeg, ffprobe };
}

const { ffmpeg, ffprobe } = resolveFfmpegBin();

export interface VerificationSnapshot {
  timeSec: string;
  filename: string;
  shotNumber: number;
  label: string;
  description: string;
}

export const VERIFY_SNAPSHOTS: VerificationSnapshot[] = [
  {
    timeSec: '00:00:02',
    filename: 'verify-shot01-hook-split.jpg',
    shotNumber: 1,
    label: 'Shot 01: Hook Dilema Ritel Modern',
    description: 'Split view minimarket modern ber-AC vs warung kelontong tradisional di seberangnya.',
  },
  {
    timeSec: '00:00:10',
    filename: 'verify-shot03-serba-jumbo.jpg',
    shotNumber: 3,
    label: 'Shot 03: Kemasan Jumbo Minimarket',
    description: 'Dilema belanja di minimarket: dipaksa beli kemasan besar yang bikin kantong boncos.',
  },
  {
    timeSec: '00:00:19',
    filename: 'verify-shot05-kekuatan-ngecer.jpg',
    shotNumber: 5,
    label: 'Shot 05: Senjata 1 - Fleksibilitas Ngecer',
    description: 'Beli telur 2 butir dan bumbu seribuan untuk makan malam darurat.',
  },
  {
    timeSec: '00:00:24',
    filename: 'verify-shot06-ketengan-sachet.jpg',
    shotNumber: 6,
    label: 'Shot 06: Ketengan & Sachet Seribuan',
    description: 'Rokok ketengan sebatang dan rentengan sachet di etalase kayu warung.',
  },
  {
    timeSec: '00:00:35',
    filename: 'verify-shot08-buku-kasbon-hud.jpg',
    shotNumber: 8,
    label: 'Shot 08: Senjata 2 - Buku Bon Kultural (HUD Card)',
    description: 'Interactive HUD Card Buku Bon Kultural berbasis saling percaya warga.',
  },
  {
    timeSec: '00:00:45',
    filename: 'verify-shot10-beban-sewa-gaji.jpg',
    shotNumber: 10,
    label: 'Shot 10: Beban Sewa Ruko & Gaji Shift',
    description: 'Overhead raksasa minimarket korporasi yang menggerus margin tipis.',
  },
  {
    timeSec: '00:00:55',
    filename: 'verify-shot12-sandal-jepit-bebas-parkir.jpg',
    shotNumber: 12,
    label: 'Shot 12: 10 Langkah Sandal Jepit',
    description: 'Frictionless shopping 10 langkah dari gerbang rumah tanpa parkir 2 ribu.',
  },
  {
    timeSec: '00:01:04',
    filename: 'verify-shot14-juragan-cuan-senja.jpg',
    shotNumber: 14,
    label: 'Shot 14: Closing Juragan POV Cuan Akar Rumput',
    description: 'Refleksi penutup: ritel modern jualan kenyamanan, warung kelontong jualan relasi & kebutuhan nyata.',
  },
];

export function extractSnapshots() {
  console.log('========================================================================');
  console.log('📸 [QUALITY VERIFICATION] Mengekstrak 8 Snapshots Bukti Visual');
  console.log('========================================================================\n');

  if (!fs.existsSync(VIDEO_PATH)) {
    throw new Error(`File video ${VIDEO_PATH} belum ada.`);
  }

  // Inspect video duration & streams
  const probeData = execFileSync(ffprobe, [
    '-v', 'quiet',
    '-print_format', 'json',
    '-show_format',
    '-show_streams',
    VIDEO_PATH,
  ]).toString();
  const probeJson = JSON.parse(probeData);
  const durSec = parseFloat(probeJson.format.duration);
  const vStream = probeJson.streams.find((s: any) => s.codec_type === 'video');

  console.log(`Video File: ${VIDEO_PATH}`);
  console.log(`Durasi: ${durSec.toFixed(2)} detik`);
  console.log(`Resolusi: ${vStream?.width}x${vStream?.height} (${vStream?.codec_name})\n`);

  for (const snap of VERIFY_SNAPSHOTS) {
    const outPath = path.join(SNAPSHOTS_DIR, snap.filename);
    console.log(`Extracting [${snap.label}] at ${snap.timeSec}...`);
    execFileSync(ffmpeg, [
      '-y',
      '-ss', snap.timeSec,
      '-i', VIDEO_PATH,
      '-vframes', '1',
      '-q:v', '2',
      outPath,
    ]);
    console.log(`   ✅ Tersimpan: ${outPath} (${(fs.statSync(outPath).size / 1024).toFixed(0)} KB)`);
  }

  // Generate Review Portal HTML
  const portalHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Review Portal • Juragan POV: Minimarket vs Warung Kelontong (14-Shot Viral Shorts)</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800;900&family=JetBrains+Mono:wght@600;700&family=Space+Grotesk:wght@700;800&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #090C12;
      --card-bg: rgba(18, 24, 34, 0.95);
      --border: rgba(229, 169, 60, 0.35);
      --amber: #E5A93C;
      --gold: #FFB800;
      --green: #2ECC71;
      --text: #F8FAFC;
      --muted: #94A3B8;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: 'Plus Jakarta Sans', sans-serif;
      padding: 40px 24px;
      line-height: 1.6;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
    }
    header {
      text-align: center;
      margin-bottom: 40px;
      border-bottom: 1px solid var(--border);
      padding-bottom: 30px;
    }
    .tag {
      display: inline-block;
      background: rgba(229, 169, 60, 0.15);
      border: 1px solid var(--amber);
      color: var(--amber);
      padding: 6px 16px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 1px;
      text-transform: uppercase;
      margin-bottom: 12px;
      font-family: 'Space Grotesk', sans-serif;
    }
    h1 {
      font-size: 32px;
      font-weight: 900;
      letter-spacing: -0.5px;
      margin-bottom: 12px;
    }
    .subtitle {
      color: var(--muted);
      font-size: 16px;
      max-width: 720px;
      margin: 0 auto;
    }
    .stats-bar {
      display: flex;
      justify-content: center;
      gap: 32px;
      margin-top: 24px;
      flex-wrap: wrap;
    }
    .stat-item {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.1);
      padding: 10px 20px;
      border-radius: 12px;
    }
    .stat-label {
      font-size: 12px;
      color: var(--muted);
      text-transform: uppercase;
      font-family: 'JetBrains Mono', monospace;
    }
    .stat-val {
      font-size: 18px;
      font-weight: 800;
      color: var(--amber);
    }
    .video-showcase {
      display: flex;
      justify-content: center;
      margin-bottom: 50px;
    }
    .video-wrapper {
      position: relative;
      width: 360px;
      height: 640px;
      border-radius: 28px;
      overflow: hidden;
      border: 2px solid var(--amber);
      box-shadow: 0 20px 60px rgba(0,0,0,0.8), 0 0 35px rgba(229, 169, 60, 0.2);
    }
    video {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .snapshots-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 24px;
      margin-top: 30px;
    }
    .snap-card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 18px;
      overflow: hidden;
      box-shadow: 0 10px 28px rgba(0,0,0,0.5);
      transition: transform 0.2s ease, border-color 0.2s ease;
    }
    .snap-card:hover {
      transform: translateY(-4px);
      border-color: var(--amber);
    }
    .snap-img {
      width: 100%;
      height: 380px;
      object-fit: cover;
      display: block;
      border-bottom: 1px solid rgba(255,255,255,0.08);
    }
    .snap-meta {
      padding: 16px;
    }
    .snap-title {
      font-size: 15px;
      font-weight: 800;
      color: var(--amber);
      margin-bottom: 6px;
    }
    .snap-desc {
      font-size: 13px;
      color: var(--muted);
      line-height: 1.45;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div class="tag">Production Standard v4.0.0 • 14-Keyframe Beat</div>
      <h1>Minimarket vs Warung Kelontong (Viral Shorts 9:16)</h1>
      <p class="subtitle">Video pilot native 9:16 portrait berdurasi ${durSec.toFixed(1)} detik dengan 14 keyframe rigid beat-by-beat, autocaption micro-pill 2-kata minimalis, dan Puck 1.0x natural voiceover.</p>
      
      <div class="stats-bar">
        <div class="stat-item">
          <div class="stat-label">Durasi Video</div>
          <div class="stat-val">${durSec.toFixed(1)}s (Natural 1.0x Puck)</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Jumlah Shot</div>
          <div class="stat-val">14 Rigid Beats (~${(durSec / 14).toFixed(1)}s/shot)</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Voiceover</div>
          <div class="stat-val">Gemini TTS Puck 1.0x (No Atempos)</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">BGM & SFX</div>
          <div class="stat-val">Lo-Fi Chillhop (-22 dB)</div>
        </div>
      </div>
    </header>

    <div class="video-showcase">
      <div class="video-wrapper">
        <video controls poster="snapshots-14shots/${VERIFY_SNAPSHOTS[0].filename}">
          <source src="minimarket-vs-warung-kelontong-14shots-shorts.mp4" type="video/mp4">
        </video>
      </div>
    </div>

    <h2 style="font-size: 22px; font-weight: 800; text-align: center; margin-bottom: 10px;">Audit Frame Kunci (8 Snapshot Verifikasi)</h2>
    <p style="text-align: center; color: var(--muted); font-size: 14px; margin-bottom: 24px;">Memastikan dead-center framing 9:16, kepatuhan safe area (bottom 380px), dan sinkronisasi narasi.</p>

    <div class="snapshots-grid">
      ${VERIFY_SNAPSHOTS.map(
        (s) => `
      <div class="snap-card">
        <img class="snap-img" src="snapshots-14shots/${s.filename}" alt="${s.label}" />
        <div class="snap-meta">
          <div class="snap-title">${s.label}</div>
          <div class="snap-desc">${s.description}</div>
        </div>
      </div>`
      ).join('')}
    </div>
  </div>
</body>
</html>`;

  const portalPath = path.join(PUBLIC_DIR, 'index.html');
  fs.writeFileSync(portalPath, portalHtml);
  console.log(`\n🎉 Review Portal HTML siap di: ${portalPath}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    extractSnapshots();
  } catch (err) {
    console.error('Verification failed:', err);
    process.exit(1);
  }
}
