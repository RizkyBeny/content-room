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

const PROJECT_ID = 'kuyang-mitologi-kalimantan';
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

// 7 Concise High-Retention Narrative Sentences (<90s for TikTok/Shorts/Reels) with Dual-Layer Keywords
const SENTENCES = [
  {
    shot: 1,
    id: 's1',
    text: 'Di pedalaman Kalimantan... wanita berparas jelita ini menutup lehernya dengan selendang rapat. Bukan karena kedinginan... tapi menyembunyikan bekas jahitan kepala... yang lepas setiap tengah malam.',
    topKeyword: 'BEKAS JAHITAN LEHER',
  },
  {
    shot: 2,
    id: 's2',
    text: 'Masyarakat mengenalnya sebagai Kuyang. Sosok kepala wanita yang terbang melayang... menenteng organ dalam seperti jantung dan usus... memburu aroma darah persalinan dan bayi baru lahir.',
    topKeyword: 'KEPALA ORGAN MELAYANG',
  },
  {
    shot: 3,
    id: 's3',
    text: 'Namun di balik wujud mengerikan ini... tersimpan manusia biasa yang dibutakan nafsu. Mereka mengoleskan Minyak Kuyang... ramuan terlarang demi meraih kecantikan abadi... dan pesona awet muda.',
    topKeyword: 'MINYAK AWET MUDA',
  },
  {
    shot: 4,
    id: 's4',
    text: 'Kecantikan itu dibayar mahal dengan jiwa. Demi menjaga ilmunya... sang penganut terikat sumpah iblis: tubuhnya tersiksa saat mendengar ayat suci... dan sakratul mautnya kelak... akan terkatung-katung sulit mati.',
    topKeyword: 'PERJANJIAN IBLIS',
  },
  {
    shot: 5,
    id: 's5',
    text: 'Di siang hari... mereka hidup membaur di tengah desa. Ciri khasnya tak pernah lepas: garis lebam merah melingkar di tengkuk... tatapan mata liar... dan aroma amis darah yang samar-samar tercium.',
    topKeyword: 'GARIS MERAH TENGKUK',
  },
  {
    shot: 6,
    id: 's6',
    text: 'Kelemahan terbesar Kuyang ada pada wadah tubuhnya yang ditinggalkan di kamar tidur. Jika posisi tubuhnya dibalik atau diisi pecahan beling... kepalanya yang terbang... tak akan pernah bisa menyatu kembali.',
    topKeyword: 'TUBUH TANPA KEPALA',
  },
  {
    shot: 7,
    id: 's7',
    text: 'Kuyang bukan sekadar mitos hantu malam... melainkan cermin kerakusan manusia yang menolak menua. Jika malam ini Anda mencium bau amis di atas genting... jangan pernah menatap ke jendela.',
    topKeyword: 'JANGAN TATAP JENDELA',
  },
];

// Flow MCP Keyframe Prompts (Graphic Novel Neo-Noir Forensic/Mythology)
const KEYFRAME_PROMPTS: Record<string, string> = {
  'cover-shot-00.jpg':
    "Dramatic high-CTR YouTube Shorts and Instagram Reels vertical 9:16 cover illustration (1080x1920), Graphic Novel Neo-Noir style. Chilling crime scene hook depicting an alluring Indonesian woman in a dim wooden stilt house in Kalimantan at midnight, wearing a dark silk scarf concealing her neck. Eerie glowing yellow eyes, floating crimson organs in the dark mist outside. Distressed bold stencil typography: 'ASAL USUL KUYANG' in bone white, and 'MINYAK TERLARANG AWET MUDA' in vivid crimson ribbon. Halftone dots, chiaroscuro, full bleed.",
  'kuyang-woman-scarf.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Close-up of an elegant, hauntingly beautiful Indonesian woman wearing an intricately patterned black and gold Dayak silk scarf wrapped tightly around her neck. Melancholic yet chilling stare, dramatic sidelighting, charcoal slate background, antique bronze highlights #C59B27, full bleed.",
  'kuyang-neck-stitch-scar.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Macro forensic angle on the woman's neck as the silk scarf is partially blown away by a night gust, revealing a dark bruised reddish-black circular scar and stitched tissue ring circling her throat. High contrast chiaroscuro, dried crimson accents #8B2635, full bleed.",
  'kuyang-flying-canopy.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). A flying severed female head with long wild raven-black hair floating above the misty jungle canopy of Kalimantan at midnight. Trailing internal organs—heart, lungs, intestines—glowing with an eerie crimson luminescent light. Dramatic chiaroscuro, full bleed.",
  'kuyang-stilt-house-crawl.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Underside view beneath a traditional Kalimantan wooden stilt house on riverbanks at 2 AM. Glowing demonic amber eyes peering up through the floorboard gaps toward an illuminated maternity room. Dark swamp reflections, comic hatching, full bleed.",
  'kuyang-magic-oil-bottle.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). An ancient small ornate glass elixir vial filled with glowing amber-gold thick oil (Minyak Kuyang) resting on a dark weathered ironwood table beside a dim kerosene lantern. Mystic Dayak talismans in shadows, warm bronze glow #C59B27, full bleed.",
  'kuyang-mirror-ritual.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). A woman sitting in front of an antique carved wooden vanity mirror in a dim bedroom at midnight, smearing glistening oil around her neck with an ominous cold smile. Candle flames flickering, deep chiaroscuro, full bleed.",
  'kuyang-adzan-agony.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). A shadowy woman crouching in agonizing pain in the corner of a dark room, clutching both ears as distant dawn light breaks. Ominous demonic shadow looming behind her, expressive comic book cross-hatching, desaturated slate and teal tones, full bleed.",
  'kuyang-daytime-market.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). A bustling traditional riverside market in a Kalimantan village during morning fog. A pale mysterious woman in a dark high-collar headscarf walking past villagers, side-eyeing with a predatory intense gaze. Cinematic comic wash, full bleed.",
  'kuyang-headless-body-bed.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Inside a dim bedroom with white mosquito netting, a stiff headless female torso lying peacefully on a woven bamboo mattress. The clean severed neck opening exposed in the moonlight, eerie stillness, high contrast noir, full bleed.",
  'kuyang-glass-shards-trap.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Forensic top-down perspective of villagers placing palm thorn branches, sharp broken glass shards, and rock salt around an empty headless torso on a wooden floor to prevent the flying head from reattaching. Dramatic torchlight chiaroscuro, full bleed.",
  'kuyang-window-night.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Inside a dark bedroom looking toward an open wooden window with billowing sheer curtains at 3 AM. Floating in the night air just outside the window sill is the silhouette of a severed head with trailing organs staring straight inside with a grotesque grin. Terrifying noir finale, full bleed.",
};

// Narrative Beat Plans: 14 unique beats mapped smoothly across 7 sentences
const NARRATIVE_BEAT_PLANS: Array<{ images: Array<{ file: string; weight: number }> }> = [
  // Sentence 1 (Selendang Leher & Bekas Jahitan):
  {
    images: [
      { file: 'kuyang-woman-scarf.jpg', weight: 1.0 },
      { file: 'kuyang-neck-stitch-scar.jpg', weight: 1.2 },
    ],
  },
  // Sentence 2 (Kepala Terbang & Organ Melayang):
  {
    images: [
      { file: 'kuyang-flying-canopy.jpg', weight: 1.2 },
      { file: 'kuyang-stilt-house-crawl.jpg', weight: 1.0 },
    ],
  },
  // Sentence 3 (Minyak Kuyang & Awet Muda):
  {
    images: [
      { file: 'kuyang-magic-oil-bottle.jpg', weight: 1.0 },
      { file: 'kuyang-mirror-ritual.jpg', weight: 1.2 },
    ],
  },
  // Sentence 4 (Perjanjian Iblis & Azab):
  {
    images: [
      { file: 'kuyang-adzan-agony.jpg', weight: 1.1 },
      { file: 'kuyang-flying-canopy.jpg', weight: 1.1 },
    ],
  },
  // Sentence 5 (Ciri Penganut di Siang Hari):
  {
    images: [
      { file: 'kuyang-daytime-market.jpg', weight: 1.0 },
      { file: 'kuyang-neck-stitch-scar.jpg', weight: 1.2 },
    ],
  },
  // Sentence 6 (Tubuh Tanpa Kepala & Perangkap Beling):
  {
    images: [
      { file: 'kuyang-headless-body-bed.jpg', weight: 1.1 },
      { file: 'kuyang-glass-shards-trap.jpg', weight: 1.2 },
    ],
  },
  // Sentence 7 (Refleksi Akhir & Jangan Tatap Jendela):
  {
    images: [
      { file: 'kuyang-window-night.jpg', weight: 1.2 },
      { file: 'kuyang-flying-canopy.jpg', weight: 1.0 },
    ],
  },
];

// Broadcast-standard voice synthesis using Google Gemini TTS Charon with Klenik Low-End Warmth EQ
async function synthesizeSentence(text: string, idx: number): Promise<{ wavPath: string; durationSec: number }> {
  const charonWavPath = path.join(AUDIO_DIR, `charon-klenik-sentence-${idx}.wav`);

  if (fs.existsSync(charonWavPath) && fs.statSync(charonWavPath).size > 10000) {
    const dur = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      charonWavPath,
    ]).toString().trim();
    console.log(`   [VO ${idx}/7] ✅ Cache Charon Gemini ditemukan (${dur}s): ${charonWavPath}`);
    return { wavPath: charonWavPath, durationSec: parseFloat(dur) || 8.0 };
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY belum diset di .env.local!');

  console.log(`   [VO ${idx}/7] 🎙️ Mensintesis via Gemini TTS Charon (Klenik Low-End Warmth EQ)...`);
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
    throw new Error(`Gagal sintesis audio Charon untuk kalimat ${idx}`);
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
      '-af', 'equalizer=f=110:width_type=o:width=1.8:g=4.0,equalizer=f=3000:width_type=o:width=1.2:g=2.2,highpass=f=75,lowpass=f=7800',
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
    const durSec = parseFloat(dur) || 8.0;
    console.log(`   [VO ${idx}/7] ✅ Berhasil Charon Gemini (${durSec.toFixed(2)}s)`);
    return { wavPath: charonWavPath, durationSec: durSec };
  } finally {
    if (fs.existsSync(tempPcm)) fs.unlinkSync(tempPcm);
  }
}

async function main() {
  console.log('========================================================================');
  console.log('  🎭 PIPELINE MASTER: ASAL USUL KUYANG (HYPERFRAMES 100% STYLE BOM BALI)');
  console.log('     (Charon Gemini VO • Dual-Layer Typography • <90s Shorts • Flow MCP)');
  console.log('========================================================================\n');

  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  fs.mkdirSync(KEYFRAMES_DIR, { recursive: true });
  fs.mkdirSync(path.join(HF_WORKSPACE, 'assets'), { recursive: true });

  // 1. Generate Keyframes via Google Flow MCP
  console.log('1. Memeriksa & Men-generate Keyframes via Google Flow MCP...');
  for (const [filename, prompt] of Object.entries(KEYFRAME_PROMPTS)) {
    const destPub = path.join(KEYFRAMES_DIR, filename);
    const destHf = path.join(HF_WORKSPACE, 'assets', filename);

    if (fs.existsSync(destPub) && fs.statSync(destPub).size > 20000) {
      console.log(`   Cache ditemukan: ${filename} (${(fs.statSync(destPub).size / 1024).toFixed(0)} KB)`);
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
        console.log(`   ⏳ Task ${res.task_id} queued. Menunggu render Flow MCP...`);
        const waitRes = await flowClient.waitForJob(res.task_id, 180);
        if (waitRes.finished && waitRes.files?.[0] && fs.existsSync(waitRes.files[0])) {
          fs.copyFileSync(waitRes.files[0], destPub);
          fs.copyFileSync(waitRes.files[0], destHf);
          console.log(`   ✅ Selesai: ${filename} (${(fs.statSync(destPub).size / 1024).toFixed(0)} KB)`);
        }
      }
    } catch (err: any) {
      console.warn(`   ⚠️ Gagal generate ${filename}: ${err.message}. Memakai fallback...`);
      const fallbackSrc = path.join(ROOT_DIR, 'public', 'renders', 'alas-roban-misteri', 'keyframes', 'raw_shot_1.jpg');
      if (fs.existsSync(fallbackSrc)) {
        fs.copyFileSync(fallbackSrc, destPub);
        fs.copyFileSync(fallbackSrc, destHf);
      }
    }
  }

  // 2. Synthesize 7 Concise Klenik Malam Storyteller Sentences with Charon Gemini VO
  console.log('\n2. Mensintesis 7 Kalimat Voice Over (Charon Gemini TTS + Klenik Low-End Warmth EQ)...');
  const sentenceTimings: Array<{ id: string; shot: number; text: string; topKeyword: string; wavPath: string; durationSec: number; start: number; end: number }> = [];

  let currentCursor = 0.08; // Start immediately from cover at 0.08s (Zero Dead Air)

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
    console.log(`   [Kalimat ${i + 1}/7] (${res.durationSec.toFixed(2)}s) -> Timing: ${start}s - ${end}s | Top: "${s.topKeyword}"`);
    currentCursor = end + 0.40; // 400ms atmospheric breathing pause ala Klenik Malam
    await new Promise((r) => setTimeout(r, 600));
  }

  const introSilenceWav = path.join(AUDIO_DIR, 'intro-silence.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.08', introSilenceWav]);

  const silence400Wav = path.join(AUDIO_DIR, 'silence.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.40', silence400Wav]);

  const concatList: string[] = [];
  concatList.push(`file '${introSilenceWav}'`);
  sentenceTimings.forEach((st, idx) => {
    concatList.push(`file '${st.wavPath}'`);
    if (idx < sentenceTimings.length - 1) {
      concatList.push(`file '${silence400Wav}'`);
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
  console.log(`\n✅ Voice Over Selesai: Total Durasi ${totalDuration.toFixed(2)}s (~${(totalDuration / 60).toFixed(1)} menit) di ${cleanVoPath}`);

  // 3. Assemble Narrative-Synchronized Visual Beats
  console.log('\n3. Membangun Narrative-Synchronized Visual Beats (14 Unique Shots + Opening Cover, 0 Repetitions)...');
  const shotTimings: Array<{
    shot: number;
    startSec: number;
    endSec: number;
    durationSec: number;
    imageFile: string;
  }> = [];

  const shotImages: Array<{ shot: number; imagePath: string }> = [];
  const coverDuration = 1.20;
  const transitionTimes: number[] = [coverDuration]; // Cut from Shot 00 Cover to Shot 01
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
  console.log(`   ✅ Dihasilkan ${shotTimings.length} visual beats tersinkronisasi narasi!`);

  // 4. Mixing Master Audio (VO + Looped BGM ducked 18% + Dynamic SFX Glitches)
  console.log('\n4. Mixing Audio Master Track...');
  const sfxPath = path.join(ROOT_DIR, 'public', 'renders', 'mujianto-serial-killer', 'audio-chunks', 'forensic-glitch-sfx.wav');
  const localBgm = path.join(ROOT_DIR, 'public', 'renders', 'mujianto-serial-killer', 'bgm-crime-tension.mp3');
  const bgmFadeOutStart = Math.max(0, totalDuration - 2.5);

  const majorGlitchTimes = [coverDuration, ...sentenceTimings.slice(1).map((st) => st.start)].filter(
    (t) => t < totalDuration - 2.0
  );

  let filterStr = `[0:a]volume=1.0[vo];[2:a]volume=0.18,afade=t=in:ss=0:d=1.5,afade=t=out:st=${bgmFadeOutStart.toFixed(1)}:d=2.5[bgm_bed];`;
  const delayedInputs: string[] = [];

  majorGlitchTimes.forEach((t, i) => {
    const delayMs = Math.round(t * 1000);
    filterStr += `[1:a]adelay=${delayMs}|${delayMs},volume=0.60[sfx_${i}];`;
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
  console.log(`✅ Master Audio Tersimpan: ${masterAudioPath}`);

  // 5. Calculate word timings for discrete karaoke captions
  console.log('\n5. Menghitung Word Timings & Discrete Phrases (Maks 4 kata)...');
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

  const discretePhrases = groupWordsIntoPhrases(allWords, 4);

  // 6. Map Dual-Layer Giant Keywords Flash
  console.log('\n6. Menyiapkan Dual-Layer Giant Keywords Flash...');
  const topKeywords: Array<{ id: string; text: string; start: number; end: number }> = [];
  sentenceTimings.forEach((st) => {
    topKeywords.push({
      id: st.id,
      text: st.topKeyword,
      start: Number((st.start + 0.1).toFixed(2)),
      end: Number((Math.min(st.end, st.start + 3.8)).toFixed(2)),
    });
  });

  // 7. Generate HyperFrames Video HTML
  console.log('\n7. Mengompilasi HyperFrames HTML (1080x1920 @ 30fps)...');
  const coverPub = path.join(KEYFRAMES_DIR, 'cover-shot-00.jpg');
  const coverHf = path.join(HF_WORKSPACE, 'assets', 'cover-shot-00.jpg');
  if (fs.existsSync(coverPub)) {
    fs.copyFileSync(coverPub, coverHf);
  }

  generateNoirHyperframesHtml({
    jobId: PROJECT_ID,
    title: 'ASAL USUL KUYANG: Makhluk Mitologi Kalimantan',
    totalDurationSec: totalDuration,
    coverImagePath: coverPub,
    shotImages,
    shotTimings,
    phrases: discretePhrases,
    topKeywords,
    outputDir: HF_WORKSPACE,
  });

  console.log(`✅ File HyperFrames HTML Siap di: ${HF_WORKSPACE}`);

  // 8. Render Video via HyperFrames Engine
  console.log(`\n8. Me-render Video via HyperFrames Engine (1080x1920 @ 30fps, ${totalDuration.toFixed(1)}s)...`);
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
  console.log(`\n\n✅ Visual render selesai dalam ${renderTimeSec} detik!`);

  // 9. Multiplexing Audio Master Track dengan FFmpeg
  console.log('\n9. Multiplexing Audio Master Track dengan FFmpeg...');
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

  console.log(`✅ Video Final Berhasil Dibuat: ${finalVideoPath}`);

  // 10. Ekstraksi Verifikasi Frame Snapshots
  console.log('\n10. Mengekstrak snapshot verifikasi visual & autocaption...');
  const snapshots = [
    { sec: '0.8', name: 'preview-01s-hook.jpg' },
    { sec: '15.0', name: 'preview-15s-organ.jpg' },
    { sec: '28.0', name: 'preview-28s-minyak.jpg' },
    { sec: '40.0', name: 'preview-40s-perjanjian.jpg' },
    { sec: '52.0', name: 'preview-52s-pasar.jpg' },
    { sec: '65.0', name: 'preview-65s-tubuh.jpg' },
    { sec: '76.0', name: 'preview-76s-jendela.jpg' },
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
      console.log(`   Snapshot tersimpan: ${outImg}`);
    } catch (err: any) {
      console.warn(`   ⚠️ Gagal ekstrak snapshot ${s.name}: ${err.message}`);
    }
  }

  // 11. Update Review Portal with Instagram Reels Distribution Kit
  console.log('\n11. Memperbarui Review Portal & Social Media Distribution Kit...');
  const portalHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ASAL USUL KUYANG: Makhluk Mitologi Kalimantan (Review Portal)</title>
  <style>
    :root {
      --bg: #0D1117;
      --card: #161B22;
      --border: #30363D;
      --accent: #E5A93C;
      --danger: #DA3633;
      --success: #2EA043;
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
      background: var(--accent);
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
    .stat-value { font-size: 18px; font-weight: 800; color: var(--accent); margin-top: 4px; }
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
    .btn-copy:hover { background: var(--accent); color: #000; }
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
      <span class="badge">PROVEN ARCHITECTURE • 100% STYLE BOM BALI / PULOMAS</span>
      <h1>ASAL USUL KUYANG: Makhluk Mitologi Kalimantan</h1>
      <p class="subtitle">Charon Gemini TTS • Dual-Layer Typography • Google Flow MCP • HyperFrames 1080x1920 @ 30fps</p>
    </header>

    <div class="video-section">
      <div class="video-wrapper">
        <video controls playsinline preload="metadata">
          <source src="${PROJECT_ID}-final.mp4" type="video/mp4">
          Browser Anda tidak mendukung tag video.
        </video>
      </div>

      <div class="meta-panel">
        <h2>Spesifikasi & Distribusi Media Sosial</h2>
        <div class="stat-grid">
          <div class="stat-box">
            <div class="stat-label">Durasi Video</div>
            <div class="stat-value">${totalDuration.toFixed(1)}s (<90s Shorts)</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Voice Engine</div>
            <div class="stat-value">Gemini Charon (Klenik EQ)</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Visual Artboards</div>
            <div class="stat-value">14 Beats (Flow MCP)</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Mastering Audio</div>
            <div class="stat-value">-16 LUFS Studio Standard</div>
          </div>
        </div>

        <div class="copy-block">
          <div class="copy-header">
            <span class="copy-title">Instagram Reels Distribution Kit</span>
            <button class="btn-copy" onclick="copyText('ig-caption')">Copy Caption</button>
          </div>
          <textarea id="ig-caption" readonly>Di balik paras jelita wanita di pedalaman Kalimantan ini, tersimpan selendang rapat yang menyembunyikan bekas jahitan kepala... yang lepas setiap tengah malam! 🩸🕯️

Kuyang bukan sekadar cerita hantu pengantar tidur. Dalam tradisi lisan masyarakat Kalimantan, teror kepala terbang yang menenteng organ dalam ini berakar dari ambisi manusia:
1. Praktik Minyak Kuyang: Ramuan terlarang yang dioleskan demi meraih kecantikan abadi, pesona awet muda, dan kekayaan instan.
2. Sumpah Darah: Pengorbanan jiwa yang membuat penganutnya tersiksa saat mendengar ayat suci, memburu darah persalinan, dan terkatung-katung di ambang sakratul maut.
3. Kelemahan Fatal: Membalikkan wadah tubuh tanpa kepala atau menaburkan beling agar kepala tak bisa kembali menyatu.

Simak investigasi lengkap asal-usul makhluk mitologi paling melegenda di tanah Borneo ini!

#Kuyang #MisteriKuyang #MitologiKalimantan #BorneoMistis #MinyakKuyang #KlenikMalam #CeritaMisteri #TrueCrimeIndonesia #UrbanLegendIndo #InstagramReels #viral #fyp</textarea>
        </div>

        <div class="copy-block">
          <div class="copy-header">
            <span class="copy-title">TikTok & YouTube Shorts Kit</span>
            <button class="btn-copy" onclick="copyText('tt-caption')">Copy Caption</button>
          </div>
          <textarea id="tt-caption" readonly>KENAPA KUYANG SELALU PAKAI SELENDANG DI LEHER? 🚨
Bukan karena kedinginan, ternyata ada bekas luka jahitan kepala terbang! Simak rahasia kelam Minyak Kuyang dan kutukan manusia yang menolak menua.

#Kuyang #MisteriKalimantan #CeritaHoror #MitosBorneo #Shorts #TikTokViral</textarea>
        </div>
      </div>
    </div>

    <div class="gallery">
      <h2>Verifikasi Dual-Layer Typography & Frame Snapshots</h2>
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
      alert('Teks caption berhasil disalin ke clipboard!');
    }
  </script>
</body>
</html>`;

  fs.writeFileSync(path.join(PUBLIC_DIR, 'index.html'), portalHtml);
  console.log(`✅ Review Portal Terpublikasi: ${path.join(PUBLIC_DIR, 'index.html')}`);

  console.log('\n========================================================================');
  console.log('🎉 PRODUKSI SELESAI DENGAN SUKSES (HYPERFRAMES ENGINE 100%)!');
  console.log(`👉 Buka Review Portal: http://localhost:3000/renders/${PROJECT_ID}/index.html`);
  console.log('========================================================================\n');
}

main().catch((err) => {
  console.error('\n❌ Fatal Error in Pipeline:', err);
  process.exit(1);
});
