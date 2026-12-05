import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const PROJECT_ID = 'juragan-gerobakan-viral';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');
const KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes');
const CHUNKS_DIR = path.join(PUBLIC_DIR, 'chunks-60fps');

fs.mkdirSync(CHUNKS_DIR, { recursive: true });

function resolveFfmpegBin() {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  return {
    ffmpeg: fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg',
    ffprobe: fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe',
  };
}
const { ffmpeg } = resolveFfmpegBin();

export async function renderSmooth60Fps() {
  const startTime = Date.now();
  console.log('========================================================================');
  console.log('⚡ [SMOOTH 60FPS FFMPEG] 8000px Subpixel Lanczos + 60fps + 0.2s Crossfade');
  console.log('========================================================================\n');

  const timings = JSON.parse(fs.readFileSync(path.join(AUDIO_DIR, 'timings-42.json'), 'utf-8'));
  const storyboard = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'storyboard.json'), 'utf-8'));
  const { sceneTimings, totalDuration } = timings;

  const assPath = path.join(AUDIO_DIR, 'captions-42.ass');
  const masterAudio = path.join(PUBLIC_DIR, 'master-audio-42.mp3');
  const finalVideo = path.join(PUBLIC_DIR, `${PROJECT_ID}-42rigid-60fps.mp4`);

  const FADE = 0.20;
  const FPS = 60;

  // 1. Render 42 subpixel-smooth 60fps animated clips (overlap 0.20s for xfade)
  console.log(`1. Rendering ${sceneTimings.length} silky-smooth 60fps clips (8000px Lanczos)...`);
  const clipFiles: Array<{ file: string; dur: number }> = [];

  for (let i = 0; i < sceneTimings.length; i++) {
    const st = sceneTimings[i];
    const nextStart = i < sceneTimings.length - 1 ? sceneTimings[i + 1].startSec : totalDuration;
    const baseDur = Math.max(0.6, nextStart - st.startSec);
    // Add 0.20s tail for xfade overlap on all except last clip
    const clipDur = Number((i < sceneTimings.length - 1 ? baseDur + FADE : baseDur).toFixed(3));
    const frames = Math.max(36, Math.round(clipDur * FPS));

    const imgPath = path.join(KEYFRAMES_DIR, st.imageFile);
    const clipOut = path.join(CHUNKS_DIR, `clip-${String(i + 1).padStart(2, '0')}.mp4`);
    clipFiles.push({ file: clipOut, dur: clipDur });

    if (fs.existsSync(clipOut) && fs.statSync(clipOut).size > 50000) {
      continue;
    }

    // Smooth subpixel expressions on 8000px canvas @ 60fps
    let zpExpr = `zoom='1.0+0.06*(on/${frames})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;
    if (st.motion === 'zoom_out') {
      zpExpr = `zoom='1.06-0.06*(on/${frames})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;
    } else if (st.motion === 'pan_left') {
      zpExpr = `zoom='1.05':x='(iw-iw/zoom)*(1-(on/${frames}))':y='ih/2-(ih/zoom/2)'`;
    } else if (st.motion === 'pan_right') {
      zpExpr = `zoom='1.05':x='(iw-iw/zoom)*(on/${frames})':y='ih/2-(ih/zoom/2)'`;
    }

    execFileSync(ffmpeg, [
      '-y',
      '-loop', '1',
      '-i', imgPath,
      '-vf', `scale=8000:-1:flags=lanczos,zoompan=${zpExpr}:d=${frames}:s=1920x1080:fps=${FPS},format=yuv420p`,
      '-t', String(clipDur),
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-crf', '16',
      clipOut,
    ]);
  }

  // 2. Join clips with true 0.20s smooth crossfade (yuva420p alpha fade + overlay, compatible with FFmpeg 4.x)
  console.log('\n2. Applying 0.20s smooth crossfades (alpha overlay)...');
  const batchSize = 14;
  const batchOutputs: string[] = [];

  for (let b = 0; b < clipFiles.length; b += batchSize) {
    const slice = clipFiles.slice(b, b + batchSize);
    if (slice.length === 1) {
      batchOutputs.push(slice[0].file);
      continue;
    }
    const batchOut = path.join(CHUNKS_DIR, `batch-${b}.mp4`);
    const inputs: string[] = [];
    slice.forEach((c) => inputs.push('-i', c.file));

    const totalBatchDur = slice.reduce((acc, c, j) => acc + c.dur - (j > 0 ? FADE : 0), 0);
    let fc = `color=c=black:s=1920x1080:r=${FPS}:d=${totalBatchDur.toFixed(3)}[base];`;
    fc += `[base][0:v]overlay=0:0:eof_action=pass[v0];`;
    let prevLabel = '[v0]';
    let offset = 0;
    for (let j = 1; j < slice.length; j++) {
      offset += slice[j - 1].dur - FADE;
      fc += `[${j}:v]format=yuva420p,fade=t=in:st=0:d=${FADE}:alpha=1,setpts=PTS-STARTPTS+${offset.toFixed(3)}/TB[f${j}];`;
      const outLabel = j === slice.length - 1 ? '[vout]' : `[ov${j}]`;
      fc += `${prevLabel}[f${j}]overlay=0:0:eof_action=pass${outLabel};`;
      prevLabel = outLabel;
    }
    fc = fc.slice(0, -1);

    execFileSync(ffmpeg, [
      '-y', ...inputs,
      '-filter_complex', fc,
      '-map', '[vout]',
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-crf', '16',
      '-pix_fmt', 'yuv420p',
      batchOut,
    ]);
    batchOutputs.push(batchOut);
  }

  // Final stitch of the batches + 0.20s crossfade + burn-in ASS + Audio Mux
  const escapedAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  console.log('\n3. Final stitch + .ASS Karaoke burn-in + Audio Mux...');

  const batchInputs: string[] = [];
  const batchDurs: number[] = [];
  batchOutputs.forEach((bo, idx) => {
    batchInputs.push('-i', bo);
    const slice = clipFiles.slice(idx * batchSize, (idx + 1) * batchSize);
    const totalBatchDur = slice.reduce((acc, c, j) => acc + c.dur - (j > 0 ? FADE : 0), 0);
    batchDurs.push(totalBatchDur);
  });

  let finalFc = '';
  if (batchOutputs.length > 1) {
    const grandTotalDur = batchDurs.reduce((acc, d, k) => acc + d - (k > 0 ? FADE : 0), 0);
    finalFc = `color=c=black:s=1920x1080:r=${FPS}:d=${grandTotalDur.toFixed(3)}[fbase];`;
    finalFc += `[fbase][0:v]overlay=0:0:eof_action=pass[vb0];`;
    let prev = '[vb0]';
    let off = 0;
    for (let k = 1; k < batchOutputs.length; k++) {
      off += batchDurs[k - 1] - FADE;
      finalFc += `[${k}:v]format=yuva420p,fade=t=in:st=0:d=${FADE}:alpha=1,setpts=PTS-STARTPTS+${off.toFixed(3)}/TB[fb${k}];`;
      const outL = k === batchOutputs.length - 1 ? '[vmerged]' : `[ovb${k}]`;
      finalFc += `${prev}[fb${k}]overlay=0:0:eof_action=pass${outL};`;
      prev = outL;
    }
    finalFc += `[vmerged]ass='${escapedAss}'[vfinal]`;
  } else {
    finalFc = `[0:v]ass='${escapedAss}'[vfinal]`;
  }

  execFileSync(ffmpeg, [
    '-y',
    ...batchInputs,
    '-i', masterAudio,
    '-filter_complex', finalFc,
    '-map', '[vfinal]',
    '-map', `${batchOutputs.length}:a`,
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
  console.log(`\n🎉 [SMOOTH 60FPS RENDER SELESAI] Waktu total: ${elapsedSec} detik!`);
  console.log(`   📁 Output: ${finalVideo}`);

  // Update index.html Review Portal
  const snapsDir = path.join(PUBLIC_DIR, 'snapshots-42');
  fs.mkdirSync(snapsDir, { recursive: true });
  const pickIdx = [0, 1, 10, 17, 29, 40];
  const snaps = pickIdx.map((idx) => {
    const st = sceneTimings[idx] || sceneTimings[0];
    const mid = ((st.startSec + st.endSec) / 2).toFixed(2);
    const file = `snap42-${st.id}.jpg`;
    execFileSync(ffmpeg, ['-y', '-ss', mid, '-i', finalVideo, '-vframes', '1', '-q:v', '2', path.join(snapsDir, file)]);
    return { file, label: `Scene ${st.id} (${st.act})`, time: mid };
  });

  const portalHtml = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<title>${storyboard.title} (42 Rigid • 60fps Smooth)</title>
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
  <p>42 Rigid Keyframes • 60fps Subpixel Lanczos Camera + 0.2s Crossfade • Puck 1.0x + Clean SFX • Render: ${elapsedSec}s</p>
  <video controls poster="snapshots-42/${snaps[0].file}">
    <source src="${PROJECT_ID}-42rigid-60fps.mp4" type="video/mp4">
  </video>
  <h2>Audit Visual 42 Rigid Keyframes</h2>
  <div class="grid">
    ${snaps.map((s) => `<div class="card"><img src="snapshots-42/${s.file}" alt="${s.label}"><div class="title">${s.label} (${s.time}s)</div></div>`).join('')}
  </div>
</body>
</html>`;

  fs.writeFileSync(path.join(PUBLIC_DIR, 'index.html'), portalHtml);
  console.log(`✅ Review Portal diperbarui: ${path.join(PUBLIC_DIR, 'index.html')}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  renderSmooth60Fps().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
