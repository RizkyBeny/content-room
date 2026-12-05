import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { JURAGAN_TOKENS, groupWordsIntoPhrases } from '../lib/templates/juraganPovConfig';

const ROOT_DIR = process.cwd();
const LONGFORM_DIR = path.join(ROOT_DIR, 'public', 'renders', 'juragan-gerobakan-viral');
const REELS_DIR = path.join(ROOT_DIR, 'public', 'renders', 'reels-gerobakan-viral');
const AUDIO_DIR = path.join(REELS_DIR, 'audio');
const KEYFRAMES_DIR = path.join(REELS_DIR, 'keyframes');
const SFX_DIR = path.join(LONGFORM_DIR, 'audio', 'sfx');

fs.mkdirSync(AUDIO_DIR, { recursive: true });
fs.mkdirSync(KEYFRAMES_DIR, { recursive: true });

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

const SELECTED_SCENES: Array<{
  longformScene: number;
  sfx: 'whoosh' | 'pop' | 'cash' | 'none';
  visualPrompt: string;
}> = [
  {
    longformScene: 4,
    sfx: 'whoosh',
    visualPrompt: `${RAKA_CHAR}, standing firmly on a bustling Indonesian night sidewalk beside a glowing wooden nasi goreng cart, looking straight at camera with a knowing expression and one hand gesturing toward an office worker passing by. ${STYLE_TAIL}`,
  },
  {
    longformScene: 16,
    sfx: 'pop',
    visualPrompt: `Empty modern cafe shophouse interior at night seen vertically, warm pendant lights flickering off, broken AC unit dripping on tiled floor, a frustrated cafe owner standing on the floor holding a "SEWA 20 JT" invoice. ${STYLE_TAIL}`,
  },
  {
    longformScene: 17,
    sfx: 'none',
    visualPrompt: `Vertical shot of a tired young barista standing behind a tall espresso counter on wooden shop flooring, surrounded by stacked utility bills and electricity meter glowing red. ${STYLE_TAIL}`,
  },
  {
    longformScene: 18,
    sfx: 'whoosh',
    visualPrompt: `${RAKA_CHAR}, standing confidently on wet asphalt beside a humble glowing wooden street food cart under a warm tungsten bulb, smiling slightly and pointing down at the clean simple cart wheels. ${STYLE_TAIL}`,
  },
  {
    longformScene: 19,
    sfx: 'cash',
    visualPrompt: `Close-medium vertical shot of a street vendor counting crisp Indonesian Rupiah banknotes beside a compact wooden cart on dark street pavement, warm amber lantern light reflecting on coins and cash. ${STYLE_TAIL}`,
  },
  {
    longformScene: 21,
    sfx: 'pop',
    visualPrompt: `Dramatic vertical shot of a street chef standing firmly in front of a roaring wok fire at night, thick aromatic smoke rising past his squinted eyes, glowing orange embers and steel spatula in motion. ${STYLE_TAIL}`,
  },
  {
    longformScene: 22,
    sfx: 'whoosh',
    visualPrompt: `Heavy tropical rain pouring at night over a blue plastic tarpaulin street food stall, water splashing on dark asphalt street, vendor standing in raincoat cooking while loyal customers wait under umbrellas. ${STYLE_TAIL}`,
  },
  {
    longformScene: 26,
    sfx: 'cash',
    visualPrompt: `${RAKA_CHAR}, standing grounded on a night street holding an open small notebook showing clean handwritten daily profit tally, warm golden streetlamp illuminating his confident expression. ${STYLE_TAIL}`,
  },
  {
    longformScene: 27,
    sfx: 'pop',
    visualPrompt: `Vertical shot of a weary Indonesian office worker in a crumpled white shirt sitting on the edge of a cramped boarding room bed, staring at an empty wallet and kos rent receipt on the tiled floor. ${STYLE_TAIL}`,
  },
  {
    longformScene: 28,
    sfx: 'whoosh',
    visualPrompt: `${RAKA_CHAR}, standing proudly on the sidewalk in front of a thriving busy street food cart with warm golden light and happy customers queued along the pavement. ${STYLE_TAIL}`,
  },
  {
    longformScene: 29,
    sfx: 'pop',
    visualPrompt: `${RAKA_CHAR}, medium-full portrait standing firmly on dark city street pavement under dramatic amber backlight, leaning slightly forward toward camera with a challenging raised-eyebrow expression. ${STYLE_TAIL}`,
  },
  {
    longformScene: 30,
    sfx: 'none',
    visualPrompt: `${RAKA_CHAR}, standing grounded on a lively night culinary street, giving a warm friendly point toward the camera as if inviting viewers to comment, glowing food carts in the background. ${STYLE_TAIL}`,
  },
];

async function main() {
  const longformTimings = JSON.parse(
    fs.readFileSync(path.join(LONGFORM_DIR, 'audio', 'timings.json'), 'utf-8')
  );

  // Clear old floating keyframes so Flow MCP generates fresh grounded 9:16 art
  for (const f of fs.readdirSync(KEYFRAMES_DIR)) {
    if (f.endsWith('.jpg')) fs.unlinkSync(path.join(KEYFRAMES_DIR, f));
  }

  const scenes: any[] = [];
  const shotTimings: any[] = [];
  let cursor = 0.12;

  SELECTED_SCENES.forEach((sel, idx) => {
    const shotNum = idx + 1;
    const lf = longformTimings.sceneTimings.find((s: any) => s.scene === sel.longformScene);
    if (!lf) throw new Error(`Longform scene ${sel.longformScene} not found`);
    if (!fs.existsSync(lf.wavPath)) throw new Error(`Missing WAV: ${lf.wavPath}`);

    const imageFile = `shot-${String(shotNum).padStart(2, '0')}.jpg`;
    const start = Number(cursor.toFixed(2));
    const end = Number((cursor + lf.durationSec).toFixed(2));

    scenes.push({
      shot: shotNum,
      longformScene: sel.longformScene,
      segment: lf.act,
      voText: lf.voText,
      sfx: sel.sfx,
      visualPrompt: sel.visualPrompt,
    });

    shotTimings.push({
      shot: shotNum,
      longformScene: sel.longformScene,
      segment: lf.act,
      text: lf.voText,
      sfx: sel.sfx,
      imageFile,
      start,
      end,
      duration: lf.durationSec,
      wavPath: lf.wavPath,
    });

    cursor = end + 0.14;
  });

  const totalDuration = Number(cursor.toFixed(2));

  const storyboard = {
    projectId: 'reels-gerobakan-viral',
    title: 'Gaji Kantoran Kalah: Omzet Gerobak Kaki Lima',
    winnerHook: {
      id: 4,
      archetype: 'Fakta Kontras (Longform Exact VO)',
      hookText: scenes[0].voText,
      totalScore: 96,
    },
    scenes,
  };
  fs.writeFileSync(path.join(REELS_DIR, 'storyboard.json'), JSON.stringify(storyboard, null, 2));

  // Build exact master-audio.mp3 from longform Puck WAVs
  const introWav = path.join(AUDIO_DIR, 'intro-120.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.12', introWav]);
  const gapWav = path.join(AUDIO_DIR, 'gap-140.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.14', gapWav]);

  const concatList = [`file '${introWav}'`];
  shotTimings.forEach((st, idx) => {
    concatList.push(`file '${st.wavPath}'`);
    if (idx < shotTimings.length - 1) concatList.push(`file '${gapWav}'`);
  });
  const concatTxt = path.join(AUDIO_DIR, 'concat-longform.txt');
  fs.writeFileSync(concatTxt, concatList.join('\n'));

  const cleanVo = path.join(AUDIO_DIR, 'clean-vo.mp3');
  execFileSync(ffmpeg, ['-y', '-f', 'concat', '-safe', '0', '-i', concatTxt, '-c:a', 'libmp3lame', '-q:a', '2', cleanVo]);

  const sfxMap: Record<string, string> = {
    whoosh: path.join(SFX_DIR, 'soft-whoosh.wav'),
    pop: path.join(SFX_DIR, 'pop-chime.wav'),
    cash: path.join(SFX_DIR, 'cash-ping.wav'),
  };
  const bgmSource = path.join(ROOT_DIR, 'public', 'renders', 'minimarket-vs-warung-kelontong', 'audio-14shots', 'bgm-chillhop-lofi.mp3');
  const masterAudio = path.join(REELS_DIR, 'master-audio.mp3');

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

  // Build 2-Word Capsule Pills
  const globalWords: Array<{ word: string; start: number; end: number }> = [];
  for (const st of shotTimings) {
    const words = st.text.trim().split(/\s+/).filter(Boolean);
    const totalChars = words.reduce((acc: number, w: string) => acc + Math.max(1, w.replace(/[^a-zA-Z0-9]/g, '').length), 0);
    let t = st.start;
    const activeDur = Math.max(0.5, st.duration - 0.12);
    for (const w of words) {
      const charWeight = Math.max(1, w.replace(/[^a-zA-Z0-9]/g, '').length) / Math.max(1, totalChars);
      const wDur = activeDur * charWeight;
      globalWords.push({
        word: w,
        start: Number(t.toFixed(3)),
        end: Number((t + wDur).toFixed(3)),
      });
      t += wDur;
    }
  }
  const phrases = groupWordsIntoPhrases(globalWords, 2);

  fs.writeFileSync(
    path.join(AUDIO_DIR, 'timings.json'),
    JSON.stringify({ totalDuration, shotTimings, phrases }, null, 2)
  );

  console.log(`✅ Prepared 12 exact longform VO scenes! Total duration: ${totalDuration}s | 2-Word Pills: ${phrases.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
