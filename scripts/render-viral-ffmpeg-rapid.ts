import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const PROJECT_ID = 'juragan-gerobakan-viral';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');
const KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes');
const CHUNKS_DIR = path.join(PUBLIC_DIR, 'chunks');

fs.mkdirSync(CHUNKS_DIR, { recursive: true });

function resolveFfmpegBin(): { ffmpeg: string; ffprobe: string } {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  return {
    ffmpeg: fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg',
    ffprobe: fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe',
  };
}

const { ffmpeg } = resolveFfmpegBin();

export async function renderViralFfmpegRapid() {
  const startTime = Date.now();
  console.log('========================================================================');
  console.log('⚡ [PURE FFMPEG RAPID RENDERER] 1920x1080 @ 30fps • 0 Puppeteer Overhead');
  console.log('========================================================================\n');

  const timings = JSON.parse(fs.readFileSync(path.join(AUDIO_DIR, 'timings.json'), 'utf-8'));
  const storyboard = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'storyboard.json'), 'utf-8'));
  const { sceneTimings, totalDuration } = timings;

  const assPath = path.join(AUDIO_DIR, 'captions.ass');
  const masterAudio = path.join(PUBLIC_DIR, 'master-audio.mp3');
  const finalVideo = path.join(PUBLIC_DIR, `${PROJECT_ID}-16-9.mp4`);

  // Step 1: Render each scene as a fast animated MP4 clip with zoompan motion
  console.log(`1. Merender ${sceneTimings.length} klip animasi (zoompan 1920x1080)...`);
  const clipFiles: string[] = [];

  for (let i = 0; i < sceneTimings.length; i++) {
    const st = sceneTimings[i];
    const nextStart = i < sceneTimings.length - 1 ? sceneTimings[i + 1].startSec : totalDuration;
    const dur = Math.max(0.5, Number((nextStart - st.startSec).toFixed(3)));
    const frames = Math.max(15, Math.round(dur * 30));

    const imgPath = path.join(KEYFRAMES_DIR, st.imageFile);
    if (!fs.existsSync(imgPath)) {
      throw new Error(`Keyframe tidak ditemukan: ${imgPath}`);
    }

    const clipOut = path.join(CHUNKS_DIR, `clip-${String(st.scene).padStart(2, '0')}.mp4`);
    clipFiles.push(clipOut);

    // Alternating subtle zoom_in / zoom_out / pan without jitter
    let zpExpr = `zoom='min(zoom+0.0008,1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;
    if (st.motion === 'zoom_out') {
      zpExpr = `zoom='if(lte(zoom,1.0),1.06,max(1.0,zoom-0.0008))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;
    } else if (st.motion === 'pan_left') {
      zpExpr = `zoom='1.05':x='max(0, (iw-iw/zoom)*(1 - on/${frames}))':y='ih/2-(ih/zoom/2)'`;
    } else if (st.motion === 'pan_right') {
      zpExpr = `zoom='1.05':x='min(iw-iw/zoom, (iw-iw/zoom)*(on/${frames}))':y='ih/2-(ih/zoom/2)'`;
    }

    execFileSync(ffmpeg, [
      '-y',
      '-loop', '1',
      '-i', imgPath,
      '-vf', `scale=2200:-1,zoompan=${zpExpr}:d=${frames}:s=1920x1080:fps=30,format=yuv420p`,
      '-t', String(dur),
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-crf', '16',
      clipOut,
    ]);
  }

  // Step 2: Fast concat all clips + burn-in .ASS Karaoke + mux master audio
  const concatTxt = path.join(CHUNKS_DIR, 'clips.txt');
  fs.writeFileSync(concatTxt, clipFiles.map((f) => `file '${f}'`).join('\n'));

  const escapedAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  console.log('\n2. Menggabungkan 30 klip + burn-in .ASS Karaoke + Master Audio...');
  execFileSync(ffmpeg, [
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', concatTxt,
    '-i', masterAudio,
    '-vf', `ass='${escapedAss}'`,
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '17',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    finalVideo,
  ]);

  const elapsedSec = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n🎉 [RAPID RENDER SELESAI] Waktu total: ${elapsedSec} detik!`);
  console.log(`   📁 Output: ${finalVideo}`);

  // Step 3: Extract 6 snapshots & build Review Portal HTML
  const snapsDir = path.join(PUBLIC_DIR, 'snapshots');
  fs.mkdirSync(snapsDir, { recursive: true });
  const pickScenes = [1, 5, 10, 16, 22, 29];
  const snaps = pickScenes.map((num) => {
    const st = sceneTimings.find((x: any) => x.scene === num) || sceneTimings[0];
    const mid = ((st.startSec + st.endSec) / 2).toFixed(2);
    const file = `snap-scene-${String(num).padStart(2, '0')}.jpg`;
    execFileSync(ffmpeg, ['-y', '-ss', mid, '-i', finalVideo, '-vframes', '1', '-q:v', '2', path.join(snapsDir, file)]);
    return { file, label: `Scene ${num} (${st.act})`, time: mid };
  });

  const portalHtml = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<title>${storyboard.title}</title>
<style>
  body { background: #0A0D14; color: #F8FAFC; font-family: system-ui, sans-serif; padding: 40px; max-width: 1200px; margin: 0 auto; }
  h1 { color: #E5A93C; margin-bottom: 8px; }
  p { color: #94A3B8; margin-bottom: 24px; }
  video { width: 100%; border-radius: 16px; border: 2px solid #E5A93C; box-shadow: 0 20px 60px rgba(0,0,0,0.8); margin-bottom: 36px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 20px; }
  .card { background: #141820; border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; overflow: hidden; }
  .card img { width: 100%; display: block; }
  .card .title { padding: 14px; font-weight: 700; color: #E5A93C; font-size: 14px; }
</style>
</head>
<body>
  <h1>${storyboard.title}</h1>
  <p>Viral Hook Score: ${storyboard.winnerHook.totalScore}/100 • 30 Rapid Scenes • Render Time: ${elapsedSec}s • Pure FFmpeg Rapid Pipeline</p>
  <video controls poster="snapshots/${snaps[0].file}">
    <source src="${PROJECT_ID}-16-9.mp4" type="video/mp4">
  </video>
  <h2>Audit Visual 6 Babak</h2>
  <div class="grid">
    ${snaps.map((s) => `<div class="card"><img src="snapshots/${s.file}" alt="${s.label}"><div class="title">${s.label} (${s.time}s)</div></div>`).join('')}
  </div>
</body>
</html>`;

  fs.writeFileSync(path.join(PUBLIC_DIR, 'index.html'), portalHtml);
  console.log(`✅ Review Portal siap: ${path.join(PUBLIC_DIR, 'index.html')}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  renderViralFfmpegRapid().catch((err) => {
    console.error('Rapid render failed:', err);
    process.exit(1);
  });
}
