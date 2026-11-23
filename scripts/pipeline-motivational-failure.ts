import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import dotenv from 'dotenv';
import dns from 'node:dns';
import { flowClient } from '../lib/flowMcp/client';
import { groupWordsIntoPhrases, CaptionWord } from '../lib/orchestrator/audio/noirAudioPipeline';
import { generateNoirHyperframesHtml } from '../lib/orchestrator/video/noirVideoTemplate';
import { renderHyperframes } from '../lib/hyperframes/renderEngine';

// Force IPv4 first to prevent Node.js 22 fetch timeout on macOS
dns.setDefaultResultOrder('ipv4first');

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PROJECT_ID = 'failure-is-fuel-motivation';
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

// 5 High-Impact Motivational Sentences in English (~35s for Shorts/Reels/TikTok)
const SENTENCES = [
  {
    shot: 1,
    id: 's1',
    text: 'Most people run from failure. Winners use it as fuel.',
    topKeyword: 'FAILURE IS FUEL',
  },
  {
    shot: 2,
    id: 's2',
    text: 'Success is not perfection. It is stumbling from failure to failure with zero loss of enthusiasm.',
    topKeyword: 'ZERO LOSS OF ENTHUSIASM',
  },
  {
    shot: 3,
    id: 's3',
    text: 'The master has failed more times than the beginner has even tried.',
    topKeyword: 'FAILED MORE TIMES',
  },
  {
    shot: 4,
    id: 's4',
    text: 'Do not fear the fall. Fear spending your entire life never leaving the ground.',
    topKeyword: 'LEAVE THE GROUND',
  },
  {
    shot: 5,
    id: 's5',
    text: 'Your current setback is just preparation for your biggest comeback. Save this for the days you feel like quitting.',
    topKeyword: 'YOUR BIGGEST COMEBACK',
  },
];

// Option B: "The Stoic Peak" - Flow MCP Keyframe Prompts (Cinematic Epic Stoic Style)
const KEYFRAME_PROMPTS: Record<string, string> = {
  'cover-shot-00.jpg':
    "Dramatic high-CTR YouTube Shorts and Instagram Reels vertical 9:16 cover illustration (1080x1920). Epic cinematic shot of a lone wanderer in a dark hooded traveler cloak standing boldly on the jagged edge of a colossal sea cliff against a furious storm. Golden lightning cutting across pitch black clouds in the sky. Bold distressed stencil typography: 'FAILURE IS FUEL' in radiant gold #FFD700, and 'WINNERS USE IT' in pure crisp white. Atmospheric rain mist, anamorphic lens flares, chiaroscuro, full bleed.",
  'stoic-peak-hook-storm.jpg':
    "Cinematic 9:16 vertical (1080x1920). Silhouette of a solitary, athletic wanderer facing gale-force storm winds at the rugged edge of a volcanic summit at twilight. Dark rolling thunderstorm clouds, violent wind whipping his clothes, deep charcoal slate tones #0B0E14 with subtle gold lightning rim light, high contrast, full bleed.",
  'stoic-peak-climb-rain.jpg':
    "Cinematic 9:16 vertical (1080x1920). Extreme close-up of a climber's weathered hand gripping firmly onto wet, jagged black granite rock face during cold mountain rain. Drops of water glistening in dramatic backlight, raw grit, unyielding strength, deep atmospheric depth of field, full bleed.",
  'stoic-peak-master-chisel.jpg':
    "Cinematic 9:16 vertical (1080x1920). A grand, weathered ancient bronze statue of a stoic philosopher-warrior standing tall and unshakeable amidst dark crashing ocean waves and heavy rain. The statue's face carved with solemn wisdom and battle scars, antique bronze glow #C59B27, Hans Zimmer aesthetic, full bleed.",
  'stoic-peak-abyss-clouds.jpg':
    "Cinematic 9:16 vertical (1080x1920). Breathtaking vertigo low-angle perspective looking up from a dizzying cliff edge at a solitary figure leaping forward toward the horizon above an endless sea of dark fog and clouds. Golden dawn light piercing the storm horizon, pure cinematic grandeur, full bleed.",
  'stoic-peak-golden-dawn.jpg':
    "Cinematic 9:16 vertical (1080x1920). The first blindingly radiant rays of golden morning sun breaking violently through heavy dark storm clouds, bathing a massive mountain summit in warm ethereal gold #FFD700. Morning mist rising like smoke, majestic inspirational composition, full bleed.",
  'stoic-peak-triumph-horizon.jpg':
    "Cinematic 9:16 vertical (1080x1920). Wide cinematic shot of a lone triumphant figure standing atop a solitary rock peak looking out over an infinite mountain range under a glorious golden and violet sunrise sky. Soft sunburst hitting the lens, peaceful triumph after a brutal storm, cinematic, full bleed.",
};

// Narrative Beat Plans: 7 unique beats mapped smoothly across 5 sentences (~35s)
const NARRATIVE_BEAT_PLANS: Array<{ images: Array<{ file: string; weight: number }> }> = [
  // Sentence 1 (The Arresting Hook):
  {
    images: [{ file: 'stoic-peak-hook-storm.jpg', weight: 1.0 }],
  },
  // Sentence 2 (Perspective Shift 1 - Stumbling with Enthusiasm):
  {
    images: [
      { file: 'stoic-peak-climb-rain.jpg', weight: 1.0 },
      { file: 'stoic-peak-master-chisel.jpg', weight: 1.1 },
    ],
  },
  // Sentence 3 (Perspective Shift 2 - The Master's Failures):
  {
    images: [{ file: 'stoic-peak-abyss-clouds.jpg', weight: 1.0 }],
  },
  // Sentence 4 (Perspective Shift 3 - Don't Fear the Fall):
  {
    images: [{ file: 'stoic-peak-golden-dawn.jpg', weight: 1.1 }],
  },
  // Sentence 5 (Takeaway & Viral CTA):
  {
    images: [
      { file: 'stoic-peak-triumph-horizon.jpg', weight: 1.0 },
      { file: 'cover-shot-00.jpg', weight: 1.0 },
    ],
  },
];

// Broadcast-standard voice synthesis using Google Gemini TTS Charon with Cinematic Broadcast EQ
async function synthesizeSentence(text: string, idx: number): Promise<{ wavPath: string; durationSec: number }> {
  const charonWavPath = path.join(AUDIO_DIR, `charon-motivational-sentence-${idx}.wav`);

  if (fs.existsSync(charonWavPath) && fs.statSync(charonWavPath).size > 10000) {
    const dur = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      charonWavPath,
    ]).toString().trim();
    console.log(`   [VO ${idx}/5] ✅ Cache Charon Gemini found (${dur}s): ${charonWavPath}`);
    return { wavPath: charonWavPath, durationSec: parseFloat(dur) || 6.0 };
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY not set in .env.local!');

  console.log(`   [VO ${idx}/5] 🎙️ Synthesizing via Gemini TTS Charon (Cinematic Broadcast EQ)...`);
  const models = [
    'gemini-3.8-flash-tts',
    'gemini-3.8-flash-lite-tts',
    'gemini-3.1-flash-tts-preview',
    'gemini-2.5-flash-preview-tts',
  ];

  let rawPcm: Buffer | undefined;
  for (const model of models) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Charon' },
              },
            },
          },
        }),
      });

      if (!res.ok) continue;
      const data = (await res.json()) as any;
      const b64 = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (b64) {
        rawPcm = Buffer.from(b64, 'base64');
        break;
      }
    } catch {
      // try next model
    }
  }

  if (!rawPcm) {
    throw new Error(`Failed to synthesize Charon audio for sentence ${idx}`);
  }

  const tempPcm = path.join(AUDIO_DIR, `.temp-charon-${idx}.pcm`);
  fs.writeFileSync(tempPcm, rawPcm);

  try {
    execFileSync(ffmpeg, [
      '-y',
      '-f', 's16le',
      '-ar', '24000',
      '-ac', '1',
      '-i', tempPcm,
      '-af', 'equalizer=f=85:width_type=o:width=1.8:g=3.8,equalizer=f=3200:width_type=o:width=1.2:g=2.2,highpass=f=70,lowpass=f=8200',
      '-ar', '48000',
      '-ac', '2',
      charonWavPath,
    ]);

    const dur = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      charonWavPath,
    ]).toString().trim();
    const durSec = parseFloat(dur) || 6.0;
    console.log(`   [VO ${idx}/5] ✅ Successfully synthesized (${durSec.toFixed(2)}s)`);
    return { wavPath: charonWavPath, durationSec: durSec };
  } finally {
    if (fs.existsSync(tempPcm)) fs.unlinkSync(tempPcm);
  }
}

async function main() {
  console.log('========================================================================');
  console.log('  🔥 PIPELINE MASTER: FAILURE IS FUEL (STOIC PEAK MOTIVATIONAL SHORT)');
  console.log('     (English Charon VO • Kinetic Typography • Flow MCP • HyperFrames)');
  console.log('========================================================================\n');

  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  fs.mkdirSync(KEYFRAMES_DIR, { recursive: true });
  fs.mkdirSync(path.join(HF_WORKSPACE, 'assets'), { recursive: true });

  // 1. Generate Keyframes via Google Flow MCP
  console.log('1. Checking & Generating Keyframes via Google Flow MCP...');
  for (const [filename, prompt] of Object.entries(KEYFRAME_PROMPTS)) {
    const destPub = path.join(KEYFRAMES_DIR, filename);
    const destHf = path.join(HF_WORKSPACE, 'assets', filename);

    if (fs.existsSync(destPub) && fs.statSync(destPub).size > 20000) {
      console.log(`   Cache found: ${filename} (${(fs.statSync(destPub).size / 1024).toFixed(0)} KB)`);
      fs.copyFileSync(destPub, destHf);
      continue;
    }

    console.log(`\n🎨 Generating via Flow MCP: ${filename}...`);
    try {
      const res = await flowClient.generate({
        project: PROJECT_ID,
        prompt,
        type: 'image',
        aspect: '9:16',
        max_credits: 0,
      });

      if (res.task_id) {
        console.log(`   ⏳ Task ${res.task_id} queued. Waiting for Flow MCP render...`);
        const waitRes = await flowClient.waitForJob(res.task_id, 180);
        if (waitRes.finished && waitRes.files?.[0] && fs.existsSync(waitRes.files[0])) {
          fs.copyFileSync(waitRes.files[0], destPub);
          fs.copyFileSync(waitRes.files[0], destHf);
          console.log(`   ✅ Done: ${filename} (${(fs.statSync(destPub).size / 1024).toFixed(0)} KB)`);
        }
      }
    } catch (err: any) {
      console.warn(`   ⚠️ Generation failed for ${filename}: ${err.message}. Using fallback...`);
      const fallbackSrc = path.join(ROOT_DIR, 'public', 'renders', 'pasar-setan-gunung-lawu', 'keyframes', 'cover-shot-00.jpg');
      if (fs.existsSync(fallbackSrc)) {
        fs.copyFileSync(fallbackSrc, destPub);
        fs.copyFileSync(fallbackSrc, destHf);
      }
    }
  }

  // 2. Synthesize 5 Motivational Sentences with Charon Gemini VO in English
  console.log('\n2. Synthesizing 5 Voice Over Sentences (Charon Gemini TTS + Broadcast EQ)...');
  const sentenceTimings: Array<{ id: string; shot: number; text: string; topKeyword: string; wavPath: string; durationSec: number; start: number; end: number }> = [];

  let currentCursor = 0.08; // Start immediately at 0.08s (Zero Dead Air)

  for (let i = 0; i < SENTENCES.length; i++) {
    const s = SENTENCES[i];
    const res = await synthesizeSentence(s.text, s.shot);
    const start = Number(currentCursor.toFixed(2));
    const end = Number((currentCursor + res.durationSec).toFixed(2));
    sentenceTimings.push({
      id: s.id,
      shot: s.shot,
      text: s.text,
      topKeyword: s.topKeyword,
      wavPath: res.wavPath,
      durationSec: res.durationSec,
      start,
      end,
    });
    console.log(`   [Sentence ${i + 1}/5] (${res.durationSec.toFixed(2)}s) -> Timing: ${start}s - ${end}s | Top: "${s.topKeyword}"`);
    currentCursor = end + 0.35; // 350ms punchy breathing pause for high-impact motivational flow
    await new Promise((r) => setTimeout(r, 600));
  }

  const introSilenceWav = path.join(AUDIO_DIR, 'intro-silence.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.08', introSilenceWav]);

  const silence350Wav = path.join(AUDIO_DIR, 'silence.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.35', silence350Wav]);

  const concatList: string[] = [];
  concatList.push(`file '${introSilenceWav}'`);
  sentenceTimings.forEach((st, idx) => {
    concatList.push(`file '${st.wavPath}'`);
    if (idx < sentenceTimings.length - 1) {
      concatList.push(`file '${silence350Wav}'`);
    }
  });

  const concatTxt = path.join(AUDIO_DIR, 'concat_vo.txt');
  fs.writeFileSync(concatTxt, concatList.join('\n'));

  const cleanVoPath = path.join(AUDIO_DIR, 'clean-vo.mp3');
  execFileSync(ffmpeg, [
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', concatTxt,
    '-c:a', 'libmp3lame',
    '-b:a', '192k',
    cleanVoPath,
  ]);

  const totalDurationStr = execFileSync(ffprobe, [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    cleanVoPath,
  ]).toString().trim();

  const totalDuration = parseFloat(totalDurationStr);
  console.log(`\n✅ Voice Over Complete: Total Duration ${totalDuration.toFixed(2)}s at ${cleanVoPath}`);

  // 3. Assemble Narrative-Synchronized Visual Beats (7 Visual Beats + Opening Cover)
  console.log('\n3. Building Narrative-Synchronized Visual Beats (7 Unique Shots + Opening Cover)...');
  const shotTimings: Array<{
    shot: number;
    startSec: number;
    endSec: number;
    durationSec: number;
    imageFile: string;
  }> = [];

  const shotImages: Array<{ shot: number; imagePath: string }> = [];
  const coverDuration = 1.00;
  const transitionTimes: number[] = [coverDuration];
  let globalShotCounter = 1;

  for (let sIdx = 0; sIdx < sentenceTimings.length; sIdx++) {
    const st = sentenceTimings[sIdx];
    const plan = NARRATIVE_BEAT_PLANS[sIdx];
    const isFirstSentence = sIdx === 0;
    const isLastSentence = sIdx === sentenceTimings.length - 1;

    const windowStart = isFirstSentence ? coverDuration : st.start;
    const windowEnd = isLastSentence ? totalDuration : sentenceTimings[sIdx + 1].start;
    const windowDur = windowEnd - windowStart;

    const totalWeight = plan.images.reduce((acc, img) => acc + img.weight, 0);
    let subCursor = windowStart;

    for (let imgIdx = 0; imgIdx < plan.images.length; imgIdx++) {
      const imgInfo = plan.images[imgIdx];
      const isLastImageInSentence = imgIdx === plan.images.length - 1;
      const imgDur = (imgInfo.weight / totalWeight) * windowDur;

      const bStart = Number(subCursor.toFixed(2));
      const bEnd = (isLastSentence && isLastImageInSentence)
        ? totalDuration
        : Number((subCursor + imgDur).toFixed(2));
      const bDur = Number((bEnd - bStart).toFixed(2));

      const sourceImageName = imgInfo.file;
      const sourceImagePath = path.join(KEYFRAMES_DIR, sourceImageName);

      const beatAssetName = `beat-${String(globalShotCounter).padStart(2, '0')}.jpg`;
      const beatPub = path.join(KEYFRAMES_DIR, beatAssetName);
      const beatHf = path.join(HF_WORKSPACE, 'assets', beatAssetName);

      if (fs.existsSync(sourceImagePath)) {
        fs.copyFileSync(sourceImagePath, beatPub);
        fs.copyFileSync(sourceImagePath, beatHf);
      } else {
        const fallbackSrc = path.join(KEYFRAMES_DIR, 'cover-shot-00.jpg');
        if (fs.existsSync(fallbackSrc)) {
          fs.copyFileSync(fallbackSrc, beatPub);
          fs.copyFileSync(fallbackSrc, beatHf);
        }
      }

      shotImages.push({ shot: globalShotCounter, imagePath: beatPub });

      shotTimings.push({
        shot: globalShotCounter,
        startSec: bStart,
        endSec: bEnd,
        durationSec: bDur,
        imageFile: beatAssetName,
      });

      if (bStart > 0.1 && !transitionTimes.includes(bStart)) {
        transitionTimes.push(bStart);
      }

      subCursor = bEnd;
      globalShotCounter++;
    }
  }

  transitionTimes.sort((a, b) => a - b);
  console.log(`   ✅ Assembled ${shotTimings.length} visual beats synced to narration!`);

  // 4. Mixing Master Audio (VO + Swelling Motivational Instrumental Track + Dynamic Impact SFX)
  console.log('\n4. Mixing Master Audio Track...');
  const sfxPath = path.join(ROOT_DIR, 'public', 'renders', 'mujianto-serial-killer', 'audio-chunks', 'forensic-glitch-sfx.wav');
  const localBgm = path.join(ROOT_DIR, 'public', 'renders', 'mujianto-serial-killer', 'bgm-crime-tension.mp3');
  const bgmFadeOutStart = Math.max(0, totalDuration - 2.0);

  const majorGlitchTimes = [coverDuration, ...sentenceTimings.slice(1).map((st) => st.start)].filter(
    (t) => t < totalDuration - 1.5
  );

  let filterStr = `[0:a]volume=1.0[vo];[2:a]volume=0.20,afade=t=in:ss=0:d=1.0,afade=t=out:st=${bgmFadeOutStart.toFixed(1)}:d=2.0[bgm_bed];`;
  const delayedInputs: string[] = [];

  majorGlitchTimes.forEach((t, i) => {
    const delayMs = Math.round(t * 1000);
    filterStr += `[1:a]adelay=${delayMs}|${delayMs},volume=0.50[sfx_${i}];`;
    delayedInputs.push(`[sfx_${i}]`);
  });

  filterStr += `[vo][bgm_bed]${delayedInputs.join('')}amix=inputs=${majorGlitchTimes.length + 2}:dropout_transition=0,loudnorm=I=-16:TP=-1.5:LRA=11[out]`;

  const masterAudioPath = path.join(PUBLIC_DIR, 'master-audio.mp3');
  execFileSync(ffmpeg, [
    '-y',
    '-i', cleanVoPath,
    '-i', sfxPath,
    '-stream_loop', '-1',
    '-i', localBgm,
    '-filter_complex', filterStr,
    '-map', '[out]',
    '-t', `${totalDuration.toFixed(2)}`,
    '-c:a', 'libmp3lame',
    '-b:a', '192k',
    masterAudioPath,
  ]);
  console.log(`✅ Master Audio Mixed: ${masterAudioPath}`);

  // 5. Calculate word timings for discrete kinetic captions
  console.log('\n5. Calculating Word Timings & Discrete Kinetic Phrases (Max 3-4 words)...');
  const allWords: CaptionWord[] = [];
  sentenceTimings.forEach((st) => {
    const rawWords = st.text.split(/\s+/).filter(Boolean);
    const weights = rawWords.map((w) => Math.max(2, w.length) + (/[.,;]/.test(w) ? 3 : 0));
    const totalW = weights.reduce((a, b) => a + b, 0);
    const available = st.durationSec;
    let wordCursor = st.start;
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

  const discretePhrases = groupWordsIntoPhrases(allWords, 3);

  // 6. Map Dual-Layer Giant Keywords Flash
  console.log('\n6. Setting up Dual-Layer Giant Keywords Flash...');
  const topKeywords: Array<{ id: string; text: string; start: number; end: number }> = [];
  sentenceTimings.forEach((st) => {
    topKeywords.push({
      id: st.id,
      text: st.topKeyword,
      start: Number((st.start + 0.08).toFixed(2)),
      end: Number((Math.min(st.end, st.start + 3.2)).toFixed(2)),
    });
  });

  // 7. Generate HyperFrames Video HTML
  console.log('\n7. Compiling HyperFrames HTML (1080x1920 @ 30fps)...');
  const coverPub = path.join(KEYFRAMES_DIR, 'cover-shot-00.jpg');
  const coverHf = path.join(HF_WORKSPACE, 'assets', 'cover-shot-00.jpg');
  if (fs.existsSync(coverPub)) {
    fs.copyFileSync(coverPub, coverHf);
  }

  generateNoirHyperframesHtml({
    jobId: PROJECT_ID,
    title: 'FAILURE IS FUEL: The Stoic Mindset',
    totalDurationSec: totalDuration,
    coverImagePath: coverPub,
    shotImages,
    shotTimings,
    phrases: discretePhrases,
    topKeywords,
    outputDir: HF_WORKSPACE,
  });

  console.log(`✅ HyperFrames HTML Ready at: ${HF_WORKSPACE}`);

  // 8. Render Video via HyperFrames Engine
  console.log(`\n8. Rendering Video via HyperFrames Engine (1080x1920 @ 30fps, ${totalDuration.toFixed(1)}s)...`);
  const tempVideoPath = path.join(PUBLIC_DIR, 'temp-visual-timeline.mp4');
  const finalVideoPath = path.join(PUBLIC_DIR, `${PROJECT_ID}-final.mp4`);

  const startTime = Date.now();
  await renderHyperframes({
    projectDir: HF_WORKSPACE,
    outputPath: tempVideoPath,
    fps: 30,
    onProgress: (p) => process.stdout.write(p),
  });

  const renderTimeSec = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n\n✅ Visual render completed in ${renderTimeSec} seconds!`);

  // 9. Multiplexing Audio Master Track with FFmpeg
  console.log('\n9. Multiplexing Audio Master Track with FFmpeg...');
  execFileSync(ffmpeg, [
    '-y',
    '-i', tempVideoPath,
    '-i', masterAudioPath,
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    finalVideoPath,
  ]);

  if (fs.existsSync(tempVideoPath)) {
    fs.unlinkSync(tempVideoPath);
  }

  console.log(`✅ Final Video Produced: ${finalVideoPath}`);

  // 10. Extract Verification Frame Snapshots
  console.log('\n10. Extracting visual & kinetic typography verification snapshots...');
  const snapshots = [
    { sec: '0.8', name: 'preview-01s-hook.jpg' },
    { sec: '6.5', name: 'preview-06s-enthusiasm.jpg' },
    { sec: '14.0', name: 'preview-14s-master-failed.jpg' },
    { sec: '21.0', name: 'preview-21s-leave-ground.jpg' },
    { sec: '28.0', name: 'preview-28s-comeback-cta.jpg' },
  ];

  for (const s of snapshots) {
    const outImg = path.join(PUBLIC_DIR, s.name);
    try {
      execFileSync(ffmpeg, [
        '-y',
        '-ss', s.sec,
        '-i', finalVideoPath,
        '-vframes', '1',
        '-q:v', '2',
        outImg,
      ]);
      console.log(`   Snapshot saved: ${outImg}`);
    } catch (err: any) {
      console.warn(`   ⚠️ Failed to extract snapshot ${s.name}: ${err.message}`);
    }
  }

  // 11. Update Review Portal with Multichannel Social Media Distribution Kit
  console.log('\n11. Generating Interactive Review Portal & Distribution Kit...');
  const portalHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FAILURE IS FUEL (Review Portal)</title>
  <style>
    :root {
      --bg: #0D1117;
      --card: #161B22;
      --border: #30363D;
      --accent: #E5A93C;
      --gold: #FFD700;
      --text: #C9D1D9;
      --text-muted: #8B949E;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      padding: 40px 20px;
    }
    .container { max-width: 1100px; margin: 0 auto; }
    header { margin-bottom: 32px; border-bottom: 1px solid var(--border); padding-bottom: 20px; }
    .badge {
      display: inline-block;
      background: var(--gold);
      color: #000;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 1.5px;
      padding: 4px 10px;
      border-radius: 4px;
      text-transform: uppercase;
      margin-bottom: 10px;
    }
    h1 { font-size: 28px; color: #FFF; margin-bottom: 6px; }
    .subtitle { font-size: 14px; color: var(--text-muted); }
    .video-section {
      display: grid;
      grid-template-columns: 420px 1fr;
      gap: 32px;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 24px;
      margin-bottom: 40px;
    }
    @media (max-width: 900px) {
      .video-section { grid-template-columns: 1fr; }
    }
    .video-wrapper {
      position: relative;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 12px 32px rgba(0,0,0,0.6);
      background: #000;
      aspect-ratio: 9/16;
    }
    video { width: 100%; height: 100%; object-fit: cover; display: block; }
    .meta-panel h2 { font-size: 18px; color: #FFF; margin-bottom: 16px; border-bottom: 1px solid var(--border); padding-bottom: 8px; }
    .stat-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 24px; }
    .stat-box { background: #0D1117; padding: 12px; border-radius: 6px; border: 1px solid var(--border); }
    .stat-label { font-size: 11px; color: var(--text-muted); text-transform: uppercase; }
    .stat-value { font-size: 18px; font-weight: 800; color: var(--gold); margin-top: 4px; }
    .copy-block { margin-bottom: 20px; }
    .copy-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .copy-title { font-size: 13px; font-weight: 700; color: #FFF; }
    .btn-copy {
      background: #21262D;
      border: 1px solid var(--border);
      color: var(--text);
      font-size: 11px;
      padding: 4px 10px;
      border-radius: 4px;
      cursor: pointer;
      transition: all 0.2s;
    }
    .btn-copy:hover { background: var(--gold); color: #000; }
    textarea {
      width: 100%;
      height: 120px;
      background: #0D1117;
      border: 1px solid var(--border);
      color: var(--text);
      font-family: monospace;
      font-size: 12px;
      padding: 10px;
      border-radius: 6px;
      resize: vertical;
    }
    .gallery { margin-top: 40px; }
    .gallery h2 { font-size: 20px; color: #FFF; margin-bottom: 20px; }
    .grid-snapshots { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 14px; }
    .snap-card { background: var(--card); border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
    .snap-card img { width: 100%; aspect-ratio: 9/16; object-fit: cover; display: block; }
    .snap-label { font-size: 11px; text-align: center; padding: 6px; color: var(--text-muted); }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <span class="badge">PROVEN SHORT-FORM ARCHITECTURE • THE STOIC PEAK</span>
      <h1>FAILURE IS FUEL: The Stoic Mindset</h1>
      <p class="subtitle">English Charon VO • Kinetic Typography • Google Flow MCP • HyperFrames 1080x1920 @ 30fps</p>
    </header>

    <div class="video-section">
      <div class="video-wrapper">
        <video controls playsinline preload="metadata">
          <source src="${PROJECT_ID}-final.mp4" type="video/mp4">
          Your browser does not support HTML5 video.
        </video>
      </div>

      <div class="meta-panel">
        <h2>Specifications & Social Media Kit</h2>
        <div class="stat-grid">
          <div class="stat-box">
            <div class="stat-label">Video Duration</div>
            <div class="stat-value">${totalDuration.toFixed(1)}s (Ideal <40s)</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Voiceover</div>
            <div class="stat-value">Gemini Charon (Trailer EQ)</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Visual Artboards</div>
            <div class="stat-value">7 Beats (Flow MCP)</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Mastering Loudness</div>
            <div class="stat-value">-16 LUFS Broadcast</div>
          </div>
        </div>

        <div class="copy-block">
          <div class="copy-header">
            <span class="copy-title">Instagram Reels & TikTok Kit</span>
            <button class="btn-copy" onclick="copyText('ig-caption')">Copy Caption</button>
          </div>
          <textarea id="ig-caption" readonly>Most people run from failure. Winners use it as fuel. 🔥

When you stumble, remember this:
1. "Success is stumbling from failure to failure with zero loss of enthusiasm."
2. "The master has failed more times than the beginner has even tried."
3. "Don't fear the fall; fear spending your whole life never leaving the ground."

Your current setback is not the end of your story—it is just the preparation for your biggest comeback.

💾 Save this video to rewatch the next time you feel like quitting.
↗️ Send this to someone who needs a reminder of what they’re capable of today.

#Motivation #Mindset #SuccessMindset #Discipline #FailureIsFuel #ComebackStronger #DailyMotivation #Stoicism #PersonalGrowth #ReelsViral #Shorts #FYP</textarea>
        </div>

        <div class="copy-block">
          <div class="copy-header">
            <span class="copy-title">YouTube Shorts Kit</span>
            <button class="btn-copy" onclick="copyText('tt-caption')">Copy Caption</button>
          </div>
          <textarea id="tt-caption" readonly>Most People Run From Failure. Winners Use It As Fuel. ⚡

Failure isn't the opposite of success—it's the foundation of it. Dismantle your fear of falling and turn every setback into fuel for your biggest comeback.

Subscribe for daily mindset resets and high-performance perspectives.

#Shorts #Motivation #Success #MindsetShift #OvercomingFailure #QuotesToLiveBy</textarea>
        </div>
      </div>
    </div>

    <div class="gallery">
      <h2>Kinetic Typography & Frame Snapshots</h2>
      <div class="grid-snapshots">
        ${snapshots
          .map(
            (s) => `
        <div class="snap-card">
          <img src="${s.name}" alt="${s.name}">
          <div class="snap-label">${s.sec}s</div>
        </div>`
          )
          .join('')}
      </div>
    </div>
  </div>

  <script>
    function copyText(id) {
      const el = document.getElementById(id);
      el.select();
      navigator.clipboard.writeText(el.value);
      alert('Caption copied to clipboard!');
    }
  </script>
</body>
</html>`;

  fs.writeFileSync(path.join(PUBLIC_DIR, 'index.html'), portalHtml);
  console.log(`✅ Review Portal Published: ${path.join(PUBLIC_DIR, 'index.html')}`);

  console.log('\n========================================================================');
  console.log('🎉 PRODUCTION COMPLETED SUCCESSFULLY (HYPERFRAMES ENGINE 100%)!');
  console.log(`👉 Open Review Portal: http://localhost:3000/renders/${PROJECT_ID}/index.html`);
  console.log('========================================================================\n');
}

main().catch((err) => {
  console.error('\n❌ Fatal Error in Pipeline:', err);
  process.exit(1);
});
