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

const PROJECT_ID = 'terowongan-sasaksaat';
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

// 7 Concise High-Retention Narrative Sentences (<105s for TikTok/Shorts/Reels) with Dual-Layer Keywords (Hook #1: The Red Kebaya Passenger)
const SENTENCES = [
  {
    shot: 1,
    id: 's1',
    text: 'Jika malam ini Anda naik kereta api melintasi perbukitan Cipatat... bersiaplah menembus kegelapan mutlak Terowongan Sasaksaat sepanjang hampir satu kilometer. Di dalam terowongan kereta tertua dan terpanjang yang masih aktif ini... penumpang kerap mendapati sosok perempuan berkebaya merah duduk di kursi kosong... sebelum lenyap tanpa jejak.',
    topKeyword: 'PEREMPUAN KEBAYA MERAH',
  },
  {
    shot: 2,
    id: 's2',
    text: 'Dibangun pada tahun seribu sembilan ratus dua oleh perusahaan kereta api kolonial Belanda, Staatsspoorwegen... terowongan sepanjang sembilan ratus empat puluh sembilan meter ini membelah perut Bukit Cidepong dengan taruhan ribuan nyawa rakyat pribumi.',
    topKeyword: 'MEMBELAH BUKIT CIDEPONG 1902',
  },
  {
    shot: 3,
    id: 's3',
    text: 'Hanya bermodalkan cangkul, linggis, dan penerangan obor di lorong pengap tanpa ventilasi... ratusan pekerja rodi tewas mengenaskan akibat kelelahan, wabah penyakit, hingga tertimbun longsoran batu cadas yang langsung mengubur jasad mereka di dasar terowongan.',
    topKeyword: 'TERTIMBUN HIDUP-HIDUP',
  },
  {
    shot: 4,
    id: 's4',
    text: 'Mitos menyebutkan... sisa-sisa tulang para pekerja paksa masih bersemayam di balik dinding lengkung batu bata. Para masinis dan petugas pemeriksa rel kerap mendengar suara pilu rintihan kesakitan... berpadu dengan denting palu membelah batu yang bergema di tengah keheningan malam.',
    topKeyword: 'DENTING PAHAT DI DINDING BATA',
  },
  {
    shot: 5,
    id: 's5',
    text: 'Bukan hanya suara gaib... sesosok bayangan hitam tinggi besar kerap menampakkan diri melintas di atas rel saat sorot lampu lokomotif membelah kabut terowongan. Bahkan sebagian masyarakat meyakini... medan elektromagnetik dan energi gaib di kilometer sembilan ratus tiga belas ini mampu menciptakan distorsi waktu yang menyesatkan penumpang.',
    topKeyword: 'DISTORSI LORONG WAKTU',
  },
  {
    shot: 6,
    id: 's6',
    text: 'Demi meredam kemarahan penghuni gaib dan menghormati arwah para pekerja yang terlupakan... warga sekitar rutin menggelar ritual sesajen tolak bala setiap satu Suro. Sementara para masinis tak pernah lupa membunyikan semboyan tiga puluh lima... melolongkan klakson panjang sebagai izin melintasi gerbang kegelapan.',
    topKeyword: 'SEMBOYAN TIGA PULUH LIMA',
  },
  {
    shot: 7,
    id: 's7',
    text: 'Terowongan Sasaksaat adalah saksi bisu modernisasi yang dibayar mahal dengan darah dan air mata nenek moyang kita. Saat kereta Anda meluncur membelah pekatnya terowongan ini... pejamkan mata, kirimkan doa untuk mereka yang gugur... dan jangan pernah menantang kegelapan yang menatap Anda kembali.',
    topKeyword: 'JANGAN TANTANG KEGELAPAN',
  },
];

// Flow MCP Keyframe Prompts (Graphic Novel Neo-Noir Forensic/Mythology)
const KEYFRAME_PROMPTS: Record<string, string> = {
  'cover-shot-00.jpg':
    "Dramatic high-CTR YouTube Shorts and Instagram Reels vertical 9:16 cover illustration (1080x1920), Graphic Novel Neo-Noir style. Pitch black arched brick portal of Sasaksaat railway tunnel nestled in misty jungle hills of West Java. Blinding dual high-beam headlights of approaching train piercing thick nocturnal fog. Phantom silhouette of woman in dark crimson kebaya sitting on the rails, and shadows of colonial forced laborers holding crowbars in the background. Bold distressed stencil typography: 'TEROWONGAN SASAKSAAT' in bone white, and 'MISTERI KEBAYA MERAH 913M' in vivid crimson ribbon #8B2635. Halftone comic dots, charcoal slate #0D1117, antique bronze #C59B27, full bleed.",
  'sasaksaat-tunnel-mouth-twilight.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). The imposing arched red-brick portal of Sasaksaat railway tunnel nestled in dense jungle slopes of West Java at foggy twilight. Weathered colonial masonry plaque carved with '1902-1903', dark gaping tunnel void, damp steel tracks reflecting dim twilight sky, chiaroscuro sidelighting, full bleed.",
  'sasaksaat-red-kebaya-cabin.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Interior of a dimly lit vintage passenger train coach hurtling through the pitch black tunnel. Through the dark window reflections, a spectral woman wearing a dark crimson Sundanese kebaya and batik sarong sits motionless on an empty velvet seat, pale face cast in shadow, eerie atmosphere, full bleed.",
  'sasaksaat-colonial-engineers-1902.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). 1902 Dutch colonial railway engineers of Staatsspoorwegen wearing white tropical uniforms and pith helmets holding blueprint schematics at the muddy excavation site of Mount Cidepong, stern unyielding expressions under stormy skies, dramatic comic inking, full bleed.",
  'sasaksaat-forced-laborers-chiseling.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Scores of emaciated Javanese forced laborers drenched in sweat and mud, swinging heavy iron crowbars and sledgehammers against jagged black stone deep inside the unventilated, smoky tunnel shaft, dim flickering oil torches, high contrast noir, full bleed.",
  'sasaksaat-tunnel-cave-in-tragedy.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Catastrophic tunnel cave-in: heavy stone boulders and wet clay crumbling from the ceiling, wooden timber shoring collapsing, workers caught in falling debris and flying stone shards, dramatic kinetic dust and orange spark washes, full bleed.",
  'sasaksaat-brick-wall-entombed-bones.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Close-up low-angle view of damp, mossy curved brick masonry inside Sasaksaat tunnel. A cold cyan flashlight beam reveals subtle ghostly contours and handprints etched into the brickwork, suggesting spirits entombed within the structure, eerie cold teal shadows, full bleed.",
  'sasaksaat-track-inspector-lantern.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). A lone Indonesian railway track walker (PPJ) wearing high-vis vest and cap, walking between glistening steel rails deep inside the 913-meter curved tunnel at 2 AM, holding a warm glowing yellow kerosene inspection lantern, heavy claustrophobic dread, full bleed.",
  'sasaksaat-giant-shadow-tracks.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). A towering 3-meter tall shadowy demonic entity with faint glowing eyes standing directly between the dual steel tracks inside the dark curved brick tunnel, illuminated by the blinding high-beam headlights of an approaching diesel locomotive, dramatic chiaroscuro, full bleed.",
  'sasaksaat-time-distortion-vortex.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Surreal dimensional time-slip distortion inside the tunnel: the spectral transparent silhouette of a 1910s steam locomotive phasing right through a modern diesel train, ghostly antique pocket clocks and swirling glowing emerald fog along the rails, full bleed.",
  'sasaksaat-goat-offering-ritual.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Traditional Satu Suro spiritual ritual (ruwatan sesajen) at the dark entrance of Sasaksaat tunnel: Sundanese village elders in traditional black beskap and blangkon placing offerings on banana leaves, incense smoke rising into the damp mountain air, full bleed.",
  'sasaksaat-train-horn-blast.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Powerful front angle of modern Indonesian locomotive blasting its loud horn (Semboyan 35), blinding twin searchlights slicing through thick nocturnal mountain fog and monsoon drizzle right as it enters the gaping black portal of the tunnel, full bleed.",
  'sasaksaat-passenger-praying-window.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Emotional close-up inside the passenger car: a young passenger pressing hands together in quiet prayer against the train window, eyes wide with apprehension as strange shadowy reflections flicker across the glass in the pitch black tunnel, full bleed.",
  'sasaksaat-tunnel-exit-daylight.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Cinematic view from inside the dark arched tunnel looking forward toward the blinding white portal of exit daylight, emerald green terraced hills of West Java framed by the old brick arch, symbol of survival and emergence, warm golden rays, full bleed.",
};

// Narrative Beat Plans: 14 unique beats mapped smoothly across 7 sentences
const NARRATIVE_BEAT_PLANS: Array<{ images: Array<{ file: string; weight: number }> }> = [
  // Sentence 1 (Perempuan Kebaya Merah & Terowongan 913m):
  {
    images: [
      { file: 'sasaksaat-tunnel-mouth-twilight.jpg', weight: 1.1 },
      { file: 'sasaksaat-red-kebaya-cabin.jpg', weight: 1.1 },
    ],
  },
  // Sentence 2 (Sejarah Staatsspoorwegen 1902):
  {
    images: [
      { file: 'sasaksaat-colonial-engineers-1902.jpg', weight: 1.0 },
      { file: 'sasaksaat-forced-laborers-chiseling.jpg', weight: 1.2 },
    ],
  },
  // Sentence 3 (Tragedi Kuli Paksa & Runtuhan):
  {
    images: [
      { file: 'sasaksaat-tunnel-cave-in-tragedy.jpg', weight: 1.2 },
      { file: 'sasaksaat-brick-wall-entombed-bones.jpg', weight: 1.0 },
    ],
  },
  // Sentence 4 (Rintihan & Denting Pahat di Dinding):
  {
    images: [
      { file: 'sasaksaat-track-inspector-lantern.jpg', weight: 1.1 },
      { file: 'sasaksaat-brick-wall-entombed-bones.jpg', weight: 1.0 },
    ],
  },
  // Sentence 5 (Bayangan Hitam & Distorsi Waktu):
  {
    images: [
      { file: 'sasaksaat-giant-shadow-tracks.jpg', weight: 1.2 },
      { file: 'sasaksaat-time-distortion-vortex.jpg', weight: 1.1 },
    ],
  },
  // Sentence 6 (Ritual Ruwatan & Semboyan 35):
  {
    images: [
      { file: 'sasaksaat-goat-offering-ritual.jpg', weight: 1.1 },
      { file: 'sasaksaat-train-horn-blast.jpg', weight: 1.1 },
    ],
  },
  // Sentence 7 (Pesan Penutup & Etika):
  {
    images: [
      { file: 'sasaksaat-passenger-praying-window.jpg', weight: 1.0 },
      { file: 'sasaksaat-tunnel-exit-daylight.jpg', weight: 1.2 },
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
  console.log('  🎭 PIPELINE MASTER: MISTERI TEROWONGAN SASAKSAAT 913M');
  console.log('     (Charon Gemini VO • Dual-Layer Typography • Flow MCP • HyperFrames)');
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
      const fallbackSrc = path.join(ROOT_DIR, 'public', 'renders', 'misteri-cadas-pangeran', 'keyframes', 'cover-shot-00.jpg');
      if (fs.existsSync(fallbackSrc)) {
        fs.copyFileSync(fallbackSrc, destPub);
        fs.copyFileSync(fallbackSrc, destHf);
      }
    }
  }

  // 2. Synthesize 7 Narrative Sentences with Charon Gemini VO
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
    currentCursor = end + 0.40; // 400ms atmospheric breathing pause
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

  // 3. Assemble Narrative-Synchronized Visual Beats (14 Unique Shots + Opening Cover)
  console.log('\n3. Membangun Narrative-Synchronized Visual Beats (14 Unique Shots + Opening Cover)...');
  const shotTimings: Array<{
    shot: number;
    startSec: number;
    endSec: number;
    durationSec: number;
    imageFile: string;
  }> = [];

  const shotImages: Array<{ shot: number; imagePath: string }> = [];
  const coverDuration = 1.20;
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
    title: 'MISTERI TEROWONGAN SASAKSAAT 913M',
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
    { sec: '16.0', name: 'preview-16s-staatsspoorwegen.jpg' },
    { sec: '30.0', name: 'preview-30s-kuli-rodi.jpg' },
    { sec: '45.0', name: 'preview-45s-dinding-bata.jpg' },
    { sec: '58.0', name: 'preview-58s-bayangan-hitam.jpg' },
    { sec: '72.0', name: 'preview-72s-sesajen-klakson.jpg' },
    { sec: '86.0', name: 'preview-86s-cahaya-keluar.jpg' },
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
  <title>MISTERI TEROWONGAN SASAKSAAT 913M (Review Portal)</title>
  <style>
    :root {
      --bg: #0D1117;
      --card: #161B22;
      --border: #30363D;
      --gold: #C59B27;
      --crimson: #8B2635;
      --text: #F0F6FC;
      --muted: #8B949E;
    }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      padding: 32px 16px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .container {
      max-width: 1040px;
      width: 100%;
    }
    .header {
      border-bottom: 2px solid var(--gold);
      padding-bottom: 16px;
      margin-bottom: 24px;
    }
    .header h1 {
      font-size: 26px;
      letter-spacing: 1.5px;
      margin: 0 0 8px 0;
      color: var(--gold);
      text-transform: uppercase;
    }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      background: var(--crimson);
      color: white;
      margin-right: 8px;
    }
    .grid {
      display: grid;
      grid-template-columns: 420px 1fr;
      gap: 32px;
      margin-top: 24px;
    }
    @media (max-width: 860px) {
      .grid { grid-template-columns: 1fr; }
    }
    .video-card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      padding: 16px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    video {
      width: 100%;
      max-width: 380px;
      height: auto;
      aspect-ratio: 9/16;
      border-radius: 8px;
      box-shadow: 0 12px 36px rgba(0,0,0,0.8);
      background: #000;
    }
    .details {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .panel {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 20px;
    }
    .panel h2 {
      font-size: 16px;
      color: var(--gold);
      margin: 0 0 14px 0;
      text-transform: uppercase;
      letter-spacing: 1px;
      border-bottom: 1px solid var(--border);
      padding-bottom: 8px;
    }
    .copy-box {
      background: #090D13;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 14px;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 13px;
      color: #7EE787;
      white-space: pre-wrap;
      word-break: break-word;
      position: relative;
    }
    .copy-btn {
      position: absolute;
      top: 10px;
      right: 10px;
      background: var(--gold);
      color: #000;
      border: none;
      padding: 5px 12px;
      border-radius: 4px;
      cursor: pointer;
      font-weight: 700;
      font-size: 11px;
    }
    .copy-btn:hover {
      background: #dfb235;
    }
    .gallery {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
      gap: 10px;
      margin-top: 12px;
    }
    .gallery img {
      width: 100%;
      aspect-ratio: 9/16;
      object-fit: cover;
      border-radius: 6px;
      border: 1px solid var(--border);
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div style="margin-bottom: 8px;">
        <span class="badge">BROADCAST 9:16</span>
        <span class="badge" style="background:#1F6FEB;">CHARON GEMINI VO</span>
        <span class="badge" style="background:#238636;">14 FLOW MCP BEATS</span>
      </div>
      <h1>Misteri Terowongan Sasaksaat 913 Meter</h1>
      <p style="color:var(--muted); margin:0; font-size:14px;">
        Urban Legend Kereta Api Terpanjang di Indonesia • Kebaya Merah & Distorsi Lorong Waktu • 1080x1920 @ 30fps
      </p>
    </div>

    <div class="grid">
      <div class="video-card">
        <video controls playsinline preload="metadata">
          <source src="./${PROJECT_ID}-final.mp4" type="video/mp4">
          Browser Anda tidak mendukung tag video.
        </video>
        <div style="margin-top: 14px; text-align: center; width: 100%;">
          <a href="./${PROJECT_ID}-final.mp4" download style="display:block; padding:10px; background:var(--gold); color:#000; text-decoration:none; font-weight:700; border-radius:6px; font-size:13px; text-transform:uppercase;">
            ⬇️ Download Master MP4 (${totalDuration.toFixed(1)}s)
          </a>
        </div>
      </div>

      <div class="details">
        <div class="panel">
          <h2>📱 Instagram Reels & TikTok Distribution Kit</h2>
          <div style="margin-bottom:12px;">
            <strong style="font-size:12px; color:var(--muted); text-transform:uppercase;">Judul / Cover Hook:</strong>
            <div class="copy-box" style="margin-top:6px;">
              <button class="copy-btn" onclick="navigator.clipboard.writeText(this.nextElementSibling.innerText)">COPY</button>
              <span>JANGAN PERNAH MENOLEH KE KURSI KOSONG DI TEROWONGAN INI... 🔴🚂</span>
            </div>
          </div>
          <div>
            <strong style="font-size:12px; color:var(--muted); text-transform:uppercase;">Caption Rekomendasi (High Retention & SEO):</strong>
            <div class="copy-box" style="margin-top:6px;">
              <button class="copy-btn" onclick="navigator.clipboard.writeText(this.nextElementSibling.innerText)">COPY</button>
              <span>Pernah naik kereta malam rute Jakarta-Bandung dan melintasi Terowongan Sasaksaat? 🚂

Membelah perut Bukit Cidepong sepanjang hampir 1 kilometer, terowongan kereta aktif tertua dan terpanjang di Indonesia ini dibangun tahun 1902 dengan taruhan ratusan nyawa pekerja rodi.

Dari penampakan sosok wanita berkebaya merah, suara denting palu di balik dinding bata tebal, hingga misteri distorsi lorong waktu... Terowongan Sasaksaat menyimpan rahasia kelam yang tak pernah padam.

Kalo kamu melintas malam ini... berani gak noleh ke kursi kosong di sebelahmu? Tulis pengalaman mistismu di kolom komentar! 👇

#TerowonganSasaksaat #MisteriKeretaApi #KisahHoror #UrbanLegendIndonesia #CeritaMisteri #SejarahKelam #BandungBarat #HororIndonesia #MisteriNusantara</span>
            </div>
          </div>
        </div>

        <div class="panel">
          <h2>🔍 Verifikasi Frame Snapshots</h2>
          <div class="gallery">
            <img src="./preview-01s-hook.jpg" alt="Hook Frame">
            <img src="./preview-16s-staatsspoorwegen.jpg" alt="Staatsspoorwegen Frame">
            <img src="./preview-30s-kuli-rodi.jpg" alt="Kuli Rodi Frame">
            <img src="./preview-45s-dinding-bata.jpg" alt="Dinding Bata Frame">
            <img src="./preview-58s-bayangan-hitam.jpg" alt="Bayangan Hitam Frame">
            <img src="./preview-72s-sesajen-klakson.jpg" alt="Sesajen Klakson Frame">
            <img src="./preview-86s-cahaya-keluar.jpg" alt="Cahaya Keluar Frame">
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

  fs.writeFileSync(path.join(PUBLIC_DIR, 'index.html'), portalHtml, 'utf-8');
  console.log(`✅ Review Portal & Social Kit Tersimpan: ${path.join(PUBLIC_DIR, 'index.html')}`);

  console.log('\n========================================================================');
  console.log(`🎉 PRODUKSI BERHASIL 100%!`);
  console.log(`📁 Master Video : ${finalVideoPath}`);
  console.log(`📁 Review Portal: ${path.join(PUBLIC_DIR, 'index.html')}`);
  console.log('========================================================================\n');
}

main().catch((err) => {
  console.error('\n❌ Fatal Error Pipeline:', err);
  process.exit(1);
});
