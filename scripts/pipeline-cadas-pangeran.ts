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

const PROJECT_ID = 'misteri-cadas-pangeran';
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

// 7 Concise High-Retention Narrative Sentences (<95s for TikTok/Shorts/Reels) with Dual-Layer Keywords (Hook #2: The 5,000 Souls in the Ravine)
const SENTENCES = [
  {
    shot: 1,
    id: 's1',
    text: 'Di bawah aspal mulus Cadas Pangeran yang Anda lewati malam ini... terbaring lima ribu jasad pekerja paksa yang mati membelah batu cadas dengan tangan kosong. Jika melintas saat kabut turun... jangan pernah membalas suara denting linggis dari dasar jurang.',
    topKeyword: 'JASAD DI DASAR JURANG',
  },
  {
    shot: 2,
    id: 's2',
    text: 'Tahun seribu delapan ratus delapan, Gubernur Jenderal Herman Willem Daendels memaksa ribuan rakyat Sumedang membelah bukit batu cadas hitam tanpa alat memadai... demi mengejar ambisi proyek Jalan Raya Pos seribu kilometer.',
    topKeyword: 'KERJA RODI DAENDELS',
  },
  {
    shot: 3,
    id: 's3',
    text: 'Hanya bermodalkan linggis dan tangan kosong... ribuan pekerja tewas mengenaskan akibat kelaparan, hantaman batu, dan terjatuh ke jurang curam... hingga Daendels terpaksa mendatangkan meriam artileri perang untuk menghancurkan cadas purba yang membatu.',
    topKeyword: 'LIMA RIBU NYAWA MELAYANG',
  },
  {
    shot: 4,
    id: 's4',
    text: 'Melihat rakyatnya disiksa tanpa ampun... bupati Sumedang, Pangeran Kusumadinata Kesembilan atau Pangeran Kornel, turun langsung ke medan kerja rodi. Dengan gagah berani, ia menantang Daendels secara terang-terangan... siap menumpahkan darah demi membela martabat warganya.',
    topKeyword: 'KEBERANIAN PANGERAN KORNEL',
  },
  {
    shot: 5,
    id: 's5',
    text: 'Jejak kelam itu meninggalkan makam-makam massal tak bernama di sepanjang bibir tebing. Para sesepuh percaya... tertanam pusaka Sunda yang memancarkan tiga aura gaib penjaga cadas: siluman macan putih, ular raksasa, dan kera siluman penunggu jurang.',
    topKeyword: 'TIGA AURA PUSAKA GAIB',
  },
  {
    shot: 6,
    id: 's6',
    text: 'Hingga hari ini, pengendara yang melintasi jalur atas pada tengah malam... kerap mencium aroma bunga melati bercampur anyir darah... diiringi suara denting linggis dan rintihan pekerja paksa yang bergema dari dasar jurang berkabut.',
    topKeyword: 'DENTING LINGGIS TENGAH MALAM',
  },
  {
    shot: 7,
    id: 's7',
    text: 'Cadas Pangeran bukan sekadar kelokan jalan eksotis di Jawa Barat... melainkan monumen abadi pengorbanan darah para pahlawan tak bernama. Jika malam ini Anda melintas di antara tebing batu dan jurang mautnya... bunyikan klakson, tundukkan kepala... dan jaga lisan Anda.',
    topKeyword: 'JAGA LISAN DI CADAS PANGERAN',
  },
];

// Flow MCP Keyframe Prompts (Graphic Novel Neo-Noir Forensic/Mythology)
const KEYFRAME_PROMPTS: Record<string, string> = {
  'cover-shot-00.jpg':
    "Dramatic high-CTR YouTube Shorts and Instagram Reels vertical 9:16 cover illustration (1080x1920), Graphic Novel Neo-Noir style. Dark misty asphalt road of Cadas Pangeran curving along a sheer black cliff edge over a deep misty chasm. In the foggy ravine below, phantom silhouettes of forced laborers holding crowbars in the shadows. Above the cliffs, the resolute silhouette of Pangeran Kornel defying colonial officers. Bold distressed stencil typography: 'MISTERI CADAS PANGERAN' in bone white, and '5.000 JASAD DI DASAR JURANG' in vivid crimson ribbon #8B2635. Halftone comic dots, charcoal slate #0D1117, antique bronze #C59B27, full bleed.",
  'cadas-handshake-standoff.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Iconic historic confrontation: Regent Pangeran Kornel in royal dark Sundanese attire shaking hands with Governor-General Daendels using his LEFT HAND, while his right hand firmly clutches the ornate hilt of his keris dagger tucked in his golden belt. Chiaroscuro sidelighting, antique bronze sheen #C59B27, full bleed.",
  'cadas-daendels-officer.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). 1808 Dutch colonial governor-general Herman Willem Daendels mounted on a black stallion horse in military uniform, pointing his silver-tipped cane sternly at the rocky cliffs, cold ruthless expression under dark stormy skies, dramatic chiaroscuro, full bleed.",
  'cadas-laborers-climbing-cliff.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Hundreds of emaciated Javanese forced laborers hanging from rattan ropes against sheer black basalt rock walls of Cadas Pangeran, desperately chiseling rock with heavy iron crowbars under pouring torrential monsoon rain, high contrast noir, full bleed.",
  'cadas-cannon-blast-rock.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Heavy 19th-century bronze colonial cannons brought by the Dutch firing with immense explosive muzzle flash and clouds of white smoke into the granite mountain cliff, stone shrapnel flying through the air, dramatic action comic wash, full bleed.",
  'cadas-ravine-mass-corpses.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Low angle view looking up from the foggy, shadow-drenched bottom of the deep Cadas Pangeran ravine. Fallen broken crowbars and somber silhouettes of fallen workers in the damp rocky riverbed, eerie cold teal and slate lighting, full bleed.",
  'cadas-pangeran-kornel-defiance.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Heroic portrait of Pangeran Kornel standing at the edge of the construction cliff with a defiant stern glare, wind whipping his dark batik headdress, his hand ready to unsheathe his weapon to defend his people, majestic comic inking, full bleed.",
  'cadas-mass-graves-memorial.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Ancient weathered roadside stone markers and mossy mass graves of unnamed forced laborers hidden among dense bamboo clusters along the winding mountain pass, dim lantern glow, desaturated noir tones, full bleed.",
  'cadas-three-beasts-auras.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Three supernatural spirit beasts manifesting as ethereal glowing auras above the dark Cadas cliff: a ferocious glowing White Tiger, a colossal Giant Python coiled on the rocks, and a White Mystical Ape in the canopy. Mystic amber and jade glow #C59B27, full bleed.",
  'cadas-upper-road-fog.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). The narrow original upper road (Jalur Atas) of Cadas Pangeran carved into the rock wall at midnight. Wet glistening asphalt, sheer rock face looming overhead on the left, sheer abyss on the right, dense nocturnal fog, headlights cutting through mist, full bleed.",
  'cadas-cantilever-lower-road.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Vertigo night perspective of the modern lower road (Jalur Bawah) built on cantilever concrete stilts hovering over the dark canyon abyss. Glowing yellow streetlights reflecting on wet road surface, deep abyss below, full bleed.",
  'cadas-ghostly-worker-crowbar.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Spectral silhouette of a 19th-century laborer holding a crowbar standing silently behind the steel road barrier in thick midnight mountain fog, glowing faint eyes, chilling psychological dread, full bleed.",
  'cadas-car-honking-fog.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). A lone black car driving through the curving S-bends of Cadas Pangeran at twilight, headlights cutting through mountain mist, driver honking horn respectfully as a traditional tribute to the mountain spirits, full bleed.",
  'cadas-monument-twilight.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). The iconic bronze statue monument of Pangeran Kornel and Daendels shaking hands on the roadside of Cadas Pangeran at dusk. Dramatic violet and orange sunset sky, historic solemn tribute, full bleed.",
};

// Narrative Beat Plans: 14 unique beats mapped smoothly across 7 sentences
const NARRATIVE_BEAT_PLANS: Array<{ images: Array<{ file: string; weight: number }> }> = [
  // Sentence 1 (5.000 Jasad di Dasar Jurang & Denting Linggis):
  {
    images: [
      { file: 'cadas-ravine-mass-corpses.jpg', weight: 1.1 },
      { file: 'cadas-ghostly-worker-crowbar.jpg', weight: 1.1 },
    ],
  },
  // Sentence 2 (Kerja Rodi Daendels 1808):
  {
    images: [
      { file: 'cadas-daendels-officer.jpg', weight: 1.0 },
      { file: 'cadas-laborers-climbing-cliff.jpg', weight: 1.2 },
    ],
  },
  // Sentence 3 (Meriam Artileri & 5.000 Korban):
  {
    images: [
      { file: 'cadas-cannon-blast-rock.jpg', weight: 1.2 },
      { file: 'cadas-ravine-mass-corpses.jpg', weight: 1.0 },
    ],
  },
  // Sentence 4 (Keberanian Pangeran Kornel & Salaman Kiri):
  {
    images: [
      { file: 'cadas-pangeran-kornel-defiance.jpg', weight: 1.2 },
      { file: 'cadas-handshake-standoff.jpg', weight: 1.1 },
    ],
  },
  // Sentence 5 (Makam Massal & Tiga Siluman Pusaka):
  {
    images: [
      { file: 'cadas-mass-graves-memorial.jpg', weight: 1.0 },
      { file: 'cadas-three-beasts-auras.jpg', weight: 1.2 },
    ],
  },
  // Sentence 6 (Misteri Jalur Atas & Kabut Cadas):
  {
    images: [
      { file: 'cadas-upper-road-fog.jpg', weight: 1.1 },
      { file: 'cadas-car-honking-fog.jpg', weight: 1.1 },
    ],
  },
  // Sentence 7 (Jalur Melayang & Monumen Akhir):
  {
    images: [
      { file: 'cadas-cantilever-lower-road.jpg', weight: 1.0 },
      { file: 'cadas-monument-twilight.jpg', weight: 1.2 },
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
  console.log('  🎭 PIPELINE MASTER: MISTERI CADAS PANGERAN SUMEDANG');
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
      const fallbackSrc = path.join(ROOT_DIR, 'public', 'renders', 'pasar-setan-gunung-lawu', 'keyframes', 'cover-shot-00.jpg');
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
    title: 'MISTERI CADAS PANGERAN SUMEDANG',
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
    { sec: '16.0', name: 'preview-16s-daendels.jpg' },
    { sec: '30.0', name: 'preview-30s-meriam.jpg' },
    { sec: '45.0', name: 'preview-45s-kornel.jpg' },
    { sec: '58.0', name: 'preview-58s-siluman.jpg' },
    { sec: '72.0', name: 'preview-72s-denting-linggis.jpg' },
    { sec: '86.0', name: 'preview-86s-monumen.jpg' },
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
  <title>MISTERI CADAS PANGERAN (Review Portal)</title>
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
      <span class="badge">PROVEN ARCHITECTURE • 100% STYLE KUYANG / BOM BALI</span>
      <h1>MISTERI CADAS PANGERAN SUMEDANG</h1>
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
            <div class="stat-value">${totalDuration.toFixed(1)}s (<100s Shorts)</div>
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
          <textarea id="ig-caption" readonly>Salaman dengan tangan kiri sambil menggenggam hulu keris di depan jenderal Belanda paling kejam! ⚔️🩸

Cadas Pangeran bukan sekadar jalur aspal eksotis penghubung Bandung-Sumedang:
1. Tragedi Kerja Rodi 1808: Ambisi Daendels membangun Jalan Raya Pos memaksa rakyat membelah bukit cadas hitam dengan linggis dan tangan kosong hingga meriam perang didatangkan.
2. Lima Ribu Nyawa Melayang: Ribuan pekerja tewas kelaparan dan terhempas ke jurang maut tanpa upah.
3. Keberanian Pangeran Kornel: Menentang Daendels secara terang-terangan dengan jabat tangan kiri demi menghentikan penindasan rakyatnya.
4. Tiga Siluman Pusaka: Mitos macan putih, ular raksasa, dan suara denting linggis gaib yang masih kerap terdengar di tengah kabut pekat jalur atas.

Pernahkah Anda melintasi Cadas Pangeran di malam hari? Ceritakan pengalaman mistis Anda di kolom komentar!

#CadasPangeran #Sumedang #MisteriCadasPangeran #PangeranKornel #Daendels #JalanRayaPos #SejarahKelam #CeritaHoror #KlenikMalam #UrbanLegendIndo #InstagramReels #viral #fyp</textarea>
        </div>

        <div class="copy-block">
          <div class="copy-header">
            <span class="copy-title">TikTok & YouTube Shorts Kit</span>
            <button class="btn-copy" onclick="copyText('tt-caption')">Copy Caption</button>
          </div>
          <textarea id="tt-caption" readonly>JANGAN LUPA KLAKSON SAAT LEWAT CADAS PANGERAN! 🚨
Di balik tebing batu ini tersimpan 5.000 jasad pekerja rodi Daendels dan aksi heroik Pangeran Kornel menantang maut dengan keris di tangan. Simak kisah lengkapnya!

#Shorts #CadasPangeran #SumedangMistis #SejarahIndonesia #MisteriJawaBarat #TikTokViral</textarea>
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
