import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { flowClient } from '../lib/flowMcp/client';
import { renderHyperframes } from '../lib/hyperframes/renderEngine';
import { JURAGAN_TOKENS, groupWordsIntoPhrases } from '../lib/templates/juraganPovConfig';

const ROOT_DIR = process.cwd();
const LONGFORM_DIR = path.join(ROOT_DIR, 'public', 'renders', 'juragan-gerobakan-viral');
const CACHE_KEYFRAMES_DIR = path.join(ROOT_DIR, 'public', 'renders', 'reels-clips-cache');
const SFX_DIR = path.join(LONGFORM_DIR, 'audio', 'sfx');

fs.mkdirSync(CACHE_KEYFRAMES_DIR, { recursive: true });

function resolveFfmpegBin() {
  const localFfmpeg = path.resolve(ROOT_DIR, 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(ROOT_DIR, 'bin', 'ffprobe');
  return {
    ffmpeg: fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg',
    ffprobe: fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe',
  };
}
const { ffmpeg } = resolveFfmpegBin();

const RAKA_CHAR =
  'Raka, a 25-year-old Indonesian man with slightly messy black hair, thin round wire-rimmed glasses, wearing an unbuttoned dark grey plaid flannel shirt over a black t-shirt and dark chinos';
const STYLE_TAIL =
  '2D semi-realistic comic graphic novel illustration style, gritty urban night atmosphere, warm amber streetlamp glow vs cool slate shadows, bold clean ink outlines, rich cel-shading, vertical 9:16 portrait composition, full-body or knee-up subject grounded firmly with feet/legs standing naturally on wet dark asphalt or tiled floor filling the bottom frame, NO fading fog at legs, NO floating torso, NO text overlays unless specified';

const SCENE_PROMPTS: Record<number, { sfx: 'whoosh' | 'pop' | 'cash' | 'none'; prompt: string }> = {
  1: {
    sfx: 'whoosh',
    prompt: `${RAKA_CHAR}, standing firmly on a bustling night street beside a glowing wooden nasi goreng cart and a parked sedan car, looking at camera with a candid slightly embarrassed smile while gesturing toward an old motorcycle. ${STYLE_TAIL}`,
  },
  4: {
    sfx: 'whoosh',
    prompt: `${RAKA_CHAR}, standing firmly on a bustling Indonesian night sidewalk beside a glowing wooden nasi goreng cart, looking straight at camera with a knowing expression and one hand gesturing toward an office worker passing by. ${STYLE_TAIL}`,
  },
  6: {
    sfx: 'cash',
    prompt: `Vertical night street scene of a busy nasi goreng cart with a glowing signboard, vendor tossing flaming rice in a wok while a long queue of hungry buyers stands solidly on the asphalt sidewalk, warm golden lantern glow. ${STYLE_TAIL}`,
  },
  11: {
    sfx: 'cash',
    prompt: `${RAKA_CHAR}, standing firmly on a night sidewalk holding a neat wooden clipboard with handwritten tally "50 PORSI = 10 JT" beside a bustling glowing street food cart. ${STYLE_TAIL}`,
  },
  13: {
    sfx: 'pop',
    prompt: `Vertical split composition with solid floor grounding: left side a tired Indonesian office worker in a white shirt standing on office tiles holding a thin pay slip, right side a smiling street food vendor standing on night asphalt counting thick cash beside his cart. ${STYLE_TAIL}`,
  },
  16: {
    sfx: 'pop',
    prompt: `Empty modern cafe shophouse interior at night seen vertically, warm pendant lights flickering off, broken AC unit dripping on tiled floor, a frustrated cafe owner standing on the floor holding a "SEWA 20 JT" invoice. ${STYLE_TAIL}`,
  },
  17: {
    sfx: 'none',
    prompt: `Vertical shot of a tired young barista standing behind a tall espresso counter on wooden shop flooring, surrounded by stacked utility bills and electricity meter glowing red. ${STYLE_TAIL}`,
  },
  18: {
    sfx: 'whoosh',
    prompt: `${RAKA_CHAR}, standing confidently on wet asphalt beside a humble glowing wooden street food cart under a warm tungsten bulb, smiling slightly and pointing down at the clean simple cart wheels. ${STYLE_TAIL}`,
  },
  19: {
    sfx: 'cash',
    prompt: `Close-medium vertical shot of a street vendor counting crisp Indonesian Rupiah banknotes beside a compact wooden cart on dark street pavement, warm amber lantern light reflecting on coins and cash. ${STYLE_TAIL}`,
  },
  20: {
    sfx: 'pop',
    prompt: `${RAKA_CHAR}, standing grounded on a night street beside a simple wooden food cart with zero shop walls, zero AC, just a glowing tungsten bulb and busy street pavement beneath his sneakers. ${STYLE_TAIL}`,
  },
  21: {
    sfx: 'pop',
    prompt: `Dramatic vertical shot of a street chef standing firmly in front of a roaring wok fire at night, thick aromatic smoke rising past his squinted eyes, glowing orange embers and steel spatula in motion. ${STYLE_TAIL}`,
  },
  22: {
    sfx: 'whoosh',
    prompt: `Heavy tropical rain pouring at night over a blue plastic tarpaulin street food stall, water splashing on dark asphalt street, vendor standing in raincoat cooking while loyal customers wait under umbrellas. ${STYLE_TAIL}`,
  },
  23: {
    sfx: 'none',
    prompt: `Vertical shot of a weary street food vendor standing firmly beside his wooden cart late at night, one hand resting on his aching lower back, warm streetlamp casting long shadows on the asphalt pavement. ${STYLE_TAIL}`,
  },
  24: {
    sfx: 'pop',
    prompt: `Vertical night street scene showing a vendor standing on the sidewalk handing a small folded Rp 10,000 banknote to a local neighborhood night watchman beside the glowing food cart. ${STYLE_TAIL}`,
  },
  25: {
    sfx: 'whoosh',
    prompt: `${RAKA_CHAR}, standing firmly on dark wet asphalt at midnight beside a closing street food cart, looking seriously at camera with hands in flannel pockets under dramatic amber streetlamp backlight. ${STYLE_TAIL}`,
  },
  26: {
    sfx: 'cash',
    prompt: `${RAKA_CHAR}, standing grounded on a night street holding an open small notebook showing clean handwritten daily profit tally, warm golden streetlamp illuminating his confident expression. ${STYLE_TAIL}`,
  },
  27: {
    sfx: 'pop',
    prompt: `Vertical shot of a weary Indonesian office worker in a crumpled white shirt sitting on the edge of a cramped boarding room bed, staring at an empty wallet and kos rent receipt on the tiled floor. ${STYLE_TAIL}`,
  },
  28: {
    sfx: 'whoosh',
    prompt: `${RAKA_CHAR}, standing proudly on the sidewalk in front of a thriving busy street food cart with warm golden light and happy customers queued along the pavement. ${STYLE_TAIL}`,
  },
  29: {
    sfx: 'pop',
    prompt: `${RAKA_CHAR}, medium-full portrait standing firmly on dark city street pavement under dramatic amber backlight, leaning slightly forward toward camera with a challenging raised-eyebrow expression. ${STYLE_TAIL}`,
  },
  30: {
    sfx: 'none',
    prompt: `${RAKA_CHAR}, standing grounded on a lively night culinary street, giving a warm friendly point toward the camera as if inviting viewers to comment, glowing food carts in the background. ${STYLE_TAIL}`,
  },
};

const CLIP_OPTIONS = [
  {
    clipId: 'reels-clip-01-gengsi-vs-mobil',
    title: 'Opsi 1: Gengsi vs Mobil Cash — Bedah Profit Nasi Goreng',
    viralScore: 94,
    scenes: [1, 6, 11, 13, 29, 30],
  },
  {
    clipId: 'reels-clip-02-overhead-nol',
    title: 'Opsi 2: Overhead Nol — Ruko 20 Juta vs Gerobak 3 Juta',
    viralScore: 91,
    scenes: [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26],
  },
  {
    clipId: 'reels-clip-03-merdeka-finansial',
    title: 'Opsi 3: Fakta Lapangan — Gaji Kos vs Merdeka Finansial',
    viralScore: 89,
    scenes: [4, 18, 19, 22, 26, 27, 28, 29, 30],
  },
];

function seedExistingGroundedKeyframes() {
  const existingMap: Array<[string, number]> = [
    ['shot-01.jpg', 4],
    ['shot-02.jpg', 16],
    ['shot-03.jpg', 17],
    ['shot-04.jpg', 18],
    ['shot-05.jpg', 19],
    ['shot-06.jpg', 21],
    ['shot-07.jpg', 22],
    ['shot-08.jpg', 26],
    ['shot-09.jpg', 27],
    ['shot-10.jpg', 28],
    ['shot-11.jpg', 29],
    ['shot-12.jpg', 30],
  ];
  const oldDir = path.join(ROOT_DIR, 'public', 'renders', 'reels-gerobakan-viral', 'keyframes');
  for (const [oldFile, sceneNum] of existingMap) {
    const src = path.join(oldDir, oldFile);
    const dest = path.join(CACHE_KEYFRAMES_DIR, `scene-${String(sceneNum).padStart(2, '0')}.jpg`);
    if (fs.existsSync(src) && !fs.existsSync(dest)) {
      fs.copyFileSync(src, dest);
      console.log(`📦 Seeded cache: scene-${String(sceneNum).padStart(2, '0')}.jpg`);
    }
  }
}

async function ensureAllKeyframes() {
  seedExistingGroundedKeyframes();
  const uniqueScenes = Array.from(new Set(CLIP_OPTIONS.flatMap((c) => c.scenes))).sort((a, b) => a - b);
  const missing = uniqueScenes.filter((s) => {
    const p = path.join(CACHE_KEYFRAMES_DIR, `scene-${String(s).padStart(2, '0')}.jpg`);
    return !fs.existsSync(p) || fs.statSync(p).size < 20000;
  });

  console.log(`\n🎨 Total unique 9:16 keyframes needed: ${uniqueScenes.length} | Cached: ${uniqueScenes.length - missing.length} | To generate: ${missing.length}`);
  if (missing.length === 0) return;

  await flowClient.newProject('Auto Clipper 9:16 Keyframes');
  for (let i = 0; i < missing.length; i++) {
    const s = missing[i];
    const filename = `scene-${String(s).padStart(2, '0')}.jpg`;
    const outPath = path.join(CACHE_KEYFRAMES_DIR, filename);
    console.log(`[${i + 1}/${missing.length}] 🚀 Generating Flow MCP 9:16: ${filename}...`);
    const res = await flowClient.generate({
      project: 'reels-clips-cache',
      prompt: SCENE_PROMPTS[s].prompt,
      type: 'image',
      aspect: '9:16',
    });
    const done = await flowClient.waitForJob(res.task_id!, 240);
    if (done.finished && done.files?.[0] && fs.existsSync(done.files[0])) {
      fs.copyFileSync(done.files[0], outPath);
      console.log(`   ✅ Saved: ${filename}`);
    } else {
      throw new Error(`Flow job failed for ${filename}: ${done.error}`);
    }
  }
}

async function buildAndRenderClip(clip: typeof CLIP_OPTIONS[number], longformTimings: any) {
  const pubDir = path.join(ROOT_DIR, 'public', 'renders', clip.clipId);
  const audioDir = path.join(pubDir, 'audio');
  const hfDir = path.join(ROOT_DIR, 'hyperframes-workspace', clip.clipId);
  const assetsDir = path.join(hfDir, 'assets');
  const snapsDir = path.join(pubDir, 'snapshots');

  fs.mkdirSync(audioDir, { recursive: true });
  fs.mkdirSync(assetsDir, { recursive: true });
  fs.mkdirSync(snapsDir, { recursive: true });

  console.log(`\n========================================================================`);
  console.log(`🎬 [${clip.clipId}] ${clip.title} (Score: ${clip.viralScore}/100)`);
  console.log(`========================================================================`);

  const shotTimings: any[] = [];
  let cursor = 0.12;
  clip.scenes.forEach((sceneNum, idx) => {
    const lf = longformTimings.sceneTimings.find((s: any) => s.scene === sceneNum);
    if (!lf) throw new Error(`Scene ${sceneNum} not found`);
    const imageFile = `scene-${String(sceneNum).padStart(2, '0')}.jpg`;
    fs.copyFileSync(path.join(CACHE_KEYFRAMES_DIR, imageFile), path.join(assetsDir, imageFile));

    const start = Number(cursor.toFixed(2));
    const end = Number((cursor + lf.durationSec).toFixed(2));
    shotTimings.push({
      shot: idx + 1,
      longformScene: sceneNum,
      segment: lf.act,
      text: lf.voText,
      sfx: SCENE_PROMPTS[sceneNum]?.sfx || 'none',
      imageFile,
      start,
      end,
      duration: lf.durationSec,
      wavPath: lf.wavPath,
    });
    cursor = end + 0.14;
  });
  const totalDuration = Number(cursor.toFixed(2));

  // Audio mix
  const introWav = path.join(audioDir, 'intro-120.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.12', introWav]);
  const gapWav = path.join(audioDir, 'gap-140.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.14', gapWav]);

  const concatList = [`file '${introWav}'`];
  shotTimings.forEach((st, idx) => {
    concatList.push(`file '${st.wavPath}'`);
    if (idx < shotTimings.length - 1) concatList.push(`file '${gapWav}'`);
  });
  const concatTxt = path.join(audioDir, 'concat.txt');
  fs.writeFileSync(concatTxt, concatList.join('\n'));

  const cleanVo = path.join(audioDir, 'clean-vo.mp3');
  execFileSync(ffmpeg, ['-y', '-f', 'concat', '-safe', '0', '-i', concatTxt, '-c:a', 'libmp3lame', '-q:a', '2', cleanVo]);

  const sfxMap: Record<string, string> = {
    whoosh: path.join(SFX_DIR, 'soft-whoosh.wav'),
    pop: path.join(SFX_DIR, 'pop-chime.wav'),
    cash: path.join(SFX_DIR, 'cash-ping.wav'),
  };
  const bgmSource = path.join(ROOT_DIR, 'public', 'renders', 'minimarket-vs-warung-kelontong', 'audio-14shots', 'bgm-chillhop-lofi.mp3');
  const masterAudio = path.join(pubDir, 'master-audio.mp3');

  const sfxEvents = shotTimings.filter((st) => st.sfx && st.sfx !== 'none' && fs.existsSync(sfxMap[st.sfx]));
  const inputs: string[] = ['-i', cleanVo];
  let filterComplex = `[0:a]volume=1.0[vo];`;
  let mixStreams = '[vo]';
  let inputIdx = 1;

  sfxEvents.forEach((ev, idx) => {
    inputs.push('-i', sfxMap[ev.sfx]);
    const delayMs = Math.max(0, Math.round(ev.start * 1000));
    filterComplex += `[${inputIdx}:a]adelay=${delayMs}|${delayMs},volume=0.125[sfx${idx}];`;
    mixStreams += `[sfx${idx}]`;
    inputIdx++;
  });

  if (fs.existsSync(bgmSource)) {
    inputs.push('-stream_loop', '-1', '-i', bgmSource);
    filterComplex += `[${inputIdx}:a]atrim=0:${totalDuration.toFixed(2)},afade=t=in:st=0:d=0.6,afade=t=out:st=${Math.max(0, totalDuration - 1.2).toFixed(2)}:d=1.2,volume=0.08[bgm];`;
    mixStreams += `[bgm]`;
    inputIdx++;
  }

  filterComplex += `${mixStreams}amix=inputs=${inputIdx}:duration=first,loudnorm=I=-15:TP=-1.0:LRA=9[out]`;
  execFileSync(ffmpeg, ['-y', ...inputs, '-filter_complex', filterComplex, '-map', '[out]', '-c:a', 'libmp3lame', '-b:a', '192k', masterAudio]);

  // 2-Word Capsule Pills
  const globalWords: Array<{ word: string; start: number; end: number }> = [];
  for (const st of shotTimings) {
    const words = st.text.trim().split(/\s+/).filter(Boolean);
    const totalChars = words.reduce((acc: number, w: string) => acc + Math.max(1, w.replace(/[^a-zA-Z0-9]/g, '').length), 0);
    let t = st.start;
    const activeDur = Math.max(0.5, st.duration - 0.12);
    for (const w of words) {
      const charWeight = Math.max(1, w.replace(/[^a-zA-Z0-9]/g, '').length) / Math.max(1, totalChars);
      const wDur = activeDur * charWeight;
      globalWords.push({ word: w, start: Number(t.toFixed(3)), end: Number((t + wDur).toFixed(3)) });
      t += wDur;
    }
  }
  const phrases = groupWordsIntoPhrases(globalWords, 2);
  fs.writeFileSync(path.join(audioDir, 'timings.json'), JSON.stringify({ totalDuration, shotTimings, phrases }, null, 2));

  // Build HyperFrames HTML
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
  <title>${clip.title}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@700;800;900&display=swap" rel="stylesheet">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 1080px; height: 1920px; overflow: hidden; background: #0A0D14; font-family: ${JURAGAN_TOKENS.typography.fontFamilySans}; }
    .stage { position: relative; width: 1080px; height: 1920px; overflow: hidden; }
    .shot-layer { position: absolute; inset: 0; opacity: 0; visibility: hidden; transform-origin: center center; }
    .shot-layer img { width: 100%; height: 100%; object-fit: cover; object-position: center center; display: block; }
    .vignette-bottom { position: absolute; bottom: 0; left: 0; width: 100%; height: 500px; background: linear-gradient(to top, rgba(10, 13, 20, 0.85) 0%, rgba(10, 13, 20, 0) 100%); z-index: 10; pointer-events: none; }
    .captions-wrapper { position: absolute; bottom: 360px; left: 0; width: 100%; display: flex; justify-content: center; align-items: center; z-index: 30; pointer-events: none; text-align: center; }
    .caption-pill { display: none; opacity: 0; background: rgba(14, 18, 24, 0.85); border: 1.5px solid rgba(255, 255, 255, 0.16); border-radius: 999px; padding: 10px 28px; backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); box-shadow: 0 10px 30px rgba(0, 0, 0, 0.75); font-size: 34px; font-weight: 800; line-height: 1.25; color: ${JURAGAN_TOKENS.colors.textLight}; white-space: nowrap; text-align: center; }
    .word-span { display: inline-block; margin: 0 5px; color: rgba(248, 250, 252, 0.88); font-weight: 800; transform-origin: center center; }
  </style>
</head>
<body>
  <div class="stage" id="root" data-composition-id="main" data-width="1080" data-height="1920" data-duration="${totalDuration}">
    ${shotTimings.map((st) => `<div class="shot-layer" id="shot-${st.shot}"><img src="assets/${st.imageFile}" alt="Shot ${st.shot}"></div>`).join('\n    ')}
    <div class="vignette-bottom"></div>
    <div class="captions-wrapper">
      ${phrases.map((p: any) => `<div class="caption-pill" id="cp-${p.id}">${p.words.map((w: any, wIdx: number) => `<span class="word-span" id="w-${p.id}-${wIdx}">${w.word}</span>`).join(' ')}</div>`).join('\n      ')}
    </div>
  </div>
  <script>
    window.__timelines = {};
    const tl = gsap.timeline({ paused: true });
    window.__timelines["main"] = tl; window.__timelines[0] = tl; window.__gsapTimeline = tl; window.__totalDuration = ${totalDuration};
    ${shotTimings.map((st, idx) => {
      const cam = cameraMotions[idx % cameraMotions.length];
      const nextStart = idx < shotTimings.length - 1 ? shotTimings[idx + 1].start : totalDuration;
      return `
    tl.set("#shot-${st.shot}", { visibility: "visible", opacity: 1 }, ${st.start});
    tl.fromTo("#shot-${st.shot}", { scale: ${cam.from.scale}, x: ${cam.from.x}, y: ${cam.from.y} }, { scale: ${cam.to.scale}, x: ${cam.to.x}, y: ${cam.to.y}, duration: ${(nextStart - st.start).toFixed(2)}, ease: "power1.inOut" }, ${st.start});
    ${idx < shotTimings.length - 1 ? `tl.set("#shot-${st.shot}", { visibility: "hidden", opacity: 0 }, ${nextStart});` : ''}`;
    }).join('\n')}
    ${phrases.map((p: any) => `
    tl.set("#cp-${p.id}", { display: "inline-block", opacity: 1 }, ${p.start});
    tl.set("#cp-${p.id}", { display: "none", opacity: 0 }, ${p.end});
    ${p.words.map((w: any, wIdx: number) => `
    tl.set("#w-${p.id}-${wIdx}", { color: "${JURAGAN_TOKENS.colors.goldKaraoke}", fontWeight: "900", scale: 1.06, textShadow: "${JURAGAN_TOKENS.colors.goldGlow}" }, ${w.start});
    tl.set("#w-${p.id}-${wIdx}", { color: "rgba(248, 250, 252, 0.88)", fontWeight: "800", scale: 1.0, textShadow: "none" }, ${w.end});`).join('')}`).join('\n')}
    window.__seekTimeline = function(t) { tl.seek(t); };
    window.__renderFrame = function(t) { tl.seek(t); };
  </script>
</body>
</html>`;

  fs.writeFileSync(path.join(hfDir, 'index.html'), htmlContent);

  const tempVideo = path.join(hfDir, 'raw-render.mp4');
  const finalVideo = path.join(pubDir, `${clip.clipId}.mp4`);

  console.log(`🚀 Rendering HyperFrames (${totalDuration}s @ 30fps)...`);
  await renderHyperframes({ projectDir: hfDir, outputPath: tempVideo, fps: 30, resolution: 'portrait' });
  execFileSync(ffmpeg, ['-y', '-i', tempVideo, '-i', masterAudio, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', finalVideo]);
  console.log(`✅ Done: ${finalVideo}`);

  const mid = (totalDuration / 2).toFixed(2);
  execFileSync(ffmpeg, ['-y', '-ss', '2.5', '-i', finalVideo, '-vframes', '1', '-q:v', '2', path.join(snapsDir, 'hook.jpg')]);
  execFileSync(ffmpeg, ['-y', '-ss', mid, '-i', finalVideo, '-vframes', '1', '-q:v', '2', path.join(snapsDir, 'mid.jpg')]);
  execFileSync(ffmpeg, ['-y', '-ss', Math.max(1, totalDuration - 2.5).toFixed(2), '-i', finalVideo, '-vframes', '1', '-q:v', '2', path.join(snapsDir, 'cta.jpg')]);
}

async function main() {
  const mode = process.argv.includes('--keyframes-only') ? 'keyframes' : process.argv.includes('--render-only') ? 'render' : 'all';
  if (mode === 'all' || mode === 'keyframes') {
    await ensureAllKeyframes();
  }
  if (mode === 'all' || mode === 'render') {
    const longformTimings = JSON.parse(fs.readFileSync(path.join(LONGFORM_DIR, 'audio', 'timings.json'), 'utf-8'));
    for (const clip of CLIP_OPTIONS) {
      await buildAndRenderClip(clip, longformTimings);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
