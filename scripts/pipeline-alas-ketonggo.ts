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

const PROJECT_ID = 'perjanjian-darah-alas-ketonggo';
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

// 8 Concise High-Retention Narrative Sentences (<110s for TikTok/Shorts/Reels) with Dual-Layer Keywords
const SENTENCES = [
  {
    shot: 1,
    id: 's1',
    text: 'Semua brankas emasnya... tiba-tiba berubah jadi tanah kuburan dan cacing tanah. Pria kaya baru ini mengira pesugihan Alas Ketonggo menyelamatkan keluarganya... sampai ia sadar: dua boneka jerami berlumur darah di lantai dua... adalah nyawa istri dan putrinya sendiri.',
    topKeyword: 'BRANKAS BERISI TANAH KUBURAN',
  },
  {
    shot: 2,
    id: 's2',
    text: 'Kisah kelam ini bermula dari Herman, seorang kepala keluarga yang terhimpit hutang tiga puluh juta rupiah dan ancaman preman rentenir. Di tengah keputusasaan melihat putrinya kelaparan... sahabat lamanya datang bermobil mewah, menawarkan jalan pintas pesugihan ke hutan keramat Alas Ketonggo di Ngawi.',
    topKeyword: 'HUTANG & RENTENIR KEJAM',
  },
  {
    shot: 3,
    id: 's3',
    text: 'Di tengah kabut pekat hutan belantara... mereka menemui Mbah Dipo, kuncen sepuh berwajah separuh hancur. Lewat kepulan asap kemenyan yang membentuk siluet raksasa bertanduk, perjanjian jahanam pun diteken: kekayaan akan mengalir deras bagai air bah... namun imbalannya adalah darah daging yang paling ia cintai.',
    topKeyword: 'IBLIS BERTANDUK KETONGGO',
  },
  {
    shot: 4,
    id: 's4',
    text: 'Hanya dalam empat puluh hari, kehidupan Herman berputar drastis: bisnis mebelnya meledak hingga ke luar negeri dan sebuah rumah mewah bergaya Victoria berhasil ia beli. Namun ada satu rahasia ganjil: kamar lantai dua disegel pintu baja bersandi... tempat Herman mengantar nampan daging mentah setiap malam Jumat Kliwon.',
    topKeyword: 'KAMAR BAJA LANTAI DUA',
  },
  {
    shot: 5,
    id: 's5',
    text: 'Teror pun merebak: sang putri kecil kerap tertawa sendiri memanggil sosok Paman Tinggi yang mengendus rambut ibunya di balik bayangan. Sang istri yang nekat membobol pintu baja... syok menemukan altar tengkorak berisi dua boneka jerami berbalut rambut mereka... yang tertancap paku berkarat di atas cawan darah berbelatung.',
    topKeyword: 'BONEKA JERAMI & PAKU KARAT',
  },
  {
    shot: 6,
    id: 's6',
    text: 'Pada malam bulan mati di tengah badai petir... rumah megah itu berubah menjadi peti mati raksasa. Sosok bayangan hitam tanpa mata menjulur dari plafon, melilitkan rambut kawat berduri ke leher sang istri... meremukkannya hingga tewas seketika dengan bekas cengkeraman tangan raksasa.',
    topKeyword: 'TUMBAL MALAM BULAN MATI',
  },
  {
    shot: 7,
    id: 's7',
    text: 'Saat jam dinding mati tepat pukul dua dini hari... wajah busuk Mbah Dipo muncul di hadapan Herman. Lantai keramik kamar tiba-tiba mencair menjadi rawa lumpur mendidih... dan meski Herman menarik tangan putrinya sekuat tenaga... kekuatan iblis menyedot sang anak hidup-hidup ke dasar kegelapan abadi.',
    topKeyword: 'PUTRI DITELAN LUMPUR HITAM',
  },
  {
    shot: 8,
    id: 's8',
    text: 'Satu minggu kemudian... seluruh rumah mewah itu musnah, kembali menjadi tumpukan kayu lapuk dan kotoran hewan, sementara brankas emasnya hanya berisi tanah kuburan. Herman ditemukan gila telanjang di lantai kamar mandi... memeluk batu nisan tua dan meratapi kebodohannya... diiringi geraman tawa sang penagih janji darah.',
    topKeyword: 'ILUSI HARTA & SIKSAAN ABADI',
  },
];

// Flow MCP Keyframe Prompts (Graphic Novel Neo-Noir Forensic/Mythology)
const KEYFRAME_PROMPTS: Record<string, string> = {
  'cover-shot-00.jpg':
    "Dramatic high-CTR YouTube Shorts and Instagram Reels vertical 9:16 cover illustration (1080x1920), Graphic Novel Neo-Noir style. Striking split-face portrait of 35-year-old Javanese man Herman. One side shows an elegant wealthy man in a dark suit with a faint nervous grimace; the other side shows an emaciated madman in pitch darkness clutching an ancient mossy tombstone. In the misty background, an eerie Victorian mansion melting into rotten wood and dry leaves. Bold distressed integrated stencil typography: 'PERJANJIAN DARAH ALAS KETONGGO' in bone white, and 'HARTA DITUKAR NYAWA ANAK ISTRI' in dried crimson ribbon #8B2635. Halftone comic dots, charcoal slate #0D1117, antique bronze highlights #C59B27, full bleed.",
  'alas-ketonggo-asylum-herman.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Inside a grim, grimy isolation cell in a psychiatric hospital. An emaciated Indonesian man Herman sitting naked on cold stained concrete floor, shivering, rocking back and forth while clutching an old moss-covered stone grave marker like an infant. Cold moonlight filtering through high iron bars, stark noir chiaroscuro, charcoal slate tones #0D1117, full bleed.",
  'alas-ketonggo-rotted-safe-worms.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Extreme close-up of an open heavy steel vault door inside an abandoned luxury study room. The interior of the safe is filled with wet red graveyard soil and writhing earthworms instead of paper banknotes or gold bars. Forensic clinical lighting, high contrast ink lines, full bleed.",
  'alas-ketonggo-rentenir-rain.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Gloomy interior of a ramshackle wooden shanty house during heavy monsoon rain. Herman sitting hunched over a scarred wooden table holding an aggressive red-inked loan shark demand letter for 30 million rupiah. In the dim background through a threadbare curtain, a sickly 7-year-old daughter coughing on a thin mattress. Bleak desaturated blue and grey wash, full bleed.",
  'alas-ketonggo-bowo-sedan.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). A gleaming black luxury sedan car idling on a muddy rain-soaked village lane at night. Bowo, a former laborer dressed in an expensive dark suit with a sparkling diamond ring, leaning against the car door, offering a luxury cigarette to Herman with an eerie subtle grin under a flickering street lamp. High contrast chiaroscuro, full bleed.",
  'alas-ketonggo-misty-forest.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Deep inside the ancient sacred forest of Alas Ketonggo in Ngawi at midnight. Gnarled giant banyan trees with hanging aerial roots resembling monstrous claws piercing through thick eerie fog. A winding muddy path illuminated only by distant pale bluish torchlight, mysterious atmosphere, comic hatching, full bleed.",
  'alas-ketonggo-mbah-dipo-shack.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Inside a decrepit wooden shaman shack lit by blue-flamed torches. Mbah Dipo, an ancient Javanese kuncen whose face is half melted from old burns, sitting cross-legged in dark batik sarong. His single piercing eye staring directly into the viewer's soul, thick clouds of kemenyan incense smoke billowing, full bleed.",
  'alas-ketonggo-horned-shadow.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Dense pitch-black smoke rising from an ancient iron brazier in the wooden hut, swirling and forming a massive silhouette of a towering horned demonic entity on the rough wooden wall. Glowing crimson demonic eyes in the darkness, high-drama noir, deep shadows, full bleed.",
  'alas-ketonggo-victorian-mansion.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). A grand, imposing Victorian-style luxury mansion in an elite gated neighborhood at twilight. Expensive European cars parked in the stone driveway, glowing warm interior chandeliers contrasting with an ominous overcast thundercloud sky looming overhead. Sharp graphic novel outlines, full bleed.",
  'alas-ketonggo-steel-door-corridor.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). A dim, claustrophobic second-floor hallway in the mansion late at night. Looking at a reinforced heavy steel blast door fitted with a glowing red digital keycode lock. Cold condensation droplets running down the brushed steel surface, deep psychological tension, full bleed.",
  'alas-ketonggo-shadow-tall-uncle.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Inside a dim living room, an innocent 7-year-old girl sitting cross-legged on a plush carpet, happily talking and smiling toward an empty dark corner. In the reflection of a dark turned-off flat-screen TV behind her mother, a towering, ceiling-high horned demonic figure (Paman Tinggi) looms, bending down to sniff the mother's hair. Terrifying graphic novel noir, full bleed.",
  'alas-ketonggo-voodoo-altar.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Macabre forensic view of a hidden ritual chamber. On a carved dark wooden altar table with skull motifs, two straw voodoo effigy dolls bound with real female human hair and impaled with long rusted iron nails. A tarnished silver chalice filled with black coagulated maggot-filled blood beside an ancient Javanese sacrificial parchment. Harsh overhead flashlight illumination, full bleed.",
  'alas-ketonggo-dead-moon-storm.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). A violent midnight lightning storm battering the mansion. Violent lightning flashes striking outside floor-to-ceiling windows, total electrical blackout inside. The heavy teak entrance doors vibrating violently as unseen hands rattle the locks from outside. Pure dread, expressive comic line art, full bleed.",
  'alas-ketonggo-wife-strangled.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Tragic forensic discovery angle in the mansion living room. The rigid body of the wife lying contorted at an unnatural angle on the cold marble floor, wide terror-stricken eyes staring upward. Dark, massive bruised handprint indentations encircling her broken throat. High contrast chiaroscuro, dry crimson highlights, full bleed.",
  'alas-ketonggo-kyai-vomit-nails.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Dramatic moment at the mansion entrance. A revered elderly Kyai in white peci collapsing to one knee as his wooden prayer beads burst apart across the doorstep. The holy man coughing up thick black blood containing small rusted iron nails, whispering a desperate warning. Expressive comic hatching, deep slate tones, full bleed.",
  'alas-ketonggo-black-mud-floor.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). Inside the locked bedroom at 2:00 AM. The polished ceramic floor has turned into a boiling, bubbling black swamp pit. A frantic 7-year-old girl being dragged down into the black abyss while her father desperately grips her small arms with bulging veins, losing his grip against demonic subterranean force. Tragic climax, full bleed.",
  'alas-ketonggo-rotted-mansion-rubble.jpg':
    "Graphic Novel Neo-Noir vertical 9:16 (1080x1920). One week later: Police detectives entering the abandoned mansion to find the grand luxury furniture decayed into rotten mildewed wood, cobwebs, dry dead leaves, and mounds of animal dung. A surreal aftermath of vanished black magic illusion, full bleed.",
};

// Narrative Beat Plans: 16 unique beats mapped smoothly across 8 sentences
const NARRATIVE_BEAT_PLANS: Array<{ images: Array<{ file: string; weight: number }> }> = [
  // Sentence 1 (Brankas Emas Berubah Tanah Kuburan):
  {
    images: [
      { file: 'alas-ketonggo-asylum-herman.jpg', weight: 1.0 },
      { file: 'alas-ketonggo-rotted-safe-worms.jpg', weight: 1.2 },
    ],
  },
  // Sentence 2 (Hutang Rentenir & Mobil Bowo):
  {
    images: [
      { file: 'alas-ketonggo-rentenir-rain.jpg', weight: 1.0 },
      { file: 'alas-ketonggo-bowo-sedan.jpg', weight: 1.1 },
    ],
  },
  // Sentence 3 (Alas Ketonggo & Mbah Dipo Siluet Tanduk):
  {
    images: [
      { file: 'alas-ketonggo-misty-forest.jpg', weight: 1.0 },
      { file: 'alas-ketonggo-mbah-dipo-shack.jpg', weight: 1.0 },
      { file: 'alas-ketonggo-horned-shadow.jpg', weight: 1.2 },
    ],
  },
  // Sentence 4 (Rumah Mewah & Kamar Baja):
  {
    images: [
      { file: 'alas-ketonggo-victorian-mansion.jpg', weight: 1.0 },
      { file: 'alas-ketonggo-steel-door-corridor.jpg', weight: 1.2 },
    ],
  },
  // Sentence 5 (Paman Tinggi & Altar Boneka Paku):
  {
    images: [
      { file: 'alas-ketonggo-shadow-tall-uncle.jpg', weight: 1.1 },
      { file: 'alas-ketonggo-voodoo-altar.jpg', weight: 1.2 },
    ],
  },
  // Sentence 6 (Malam Bulan Mati & Kematian Istri):
  {
    images: [
      { file: 'alas-ketonggo-dead-moon-storm.jpg', weight: 1.0 },
      { file: 'alas-ketonggo-wife-strangled.jpg', weight: 1.2 },
    ],
  },
  // Sentence 7 (Kyai Muntah Paku & Putri Ditelan Lumpur):
  {
    images: [
      { file: 'alas-ketonggo-kyai-vomit-nails.jpg', weight: 1.0 },
      { file: 'alas-ketonggo-black-mud-floor.jpg', weight: 1.3 },
    ],
  },
  // Sentence 8 (Rumah Membusuk & Gila Memeluk Nisan):
  {
    images: [
      { file: 'alas-ketonggo-rotted-mansion-rubble.jpg', weight: 1.0 },
      { file: 'alas-ketonggo-asylum-herman.jpg', weight: 1.2 },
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
    console.log(`   [VO ${idx}/8] ✅ Cache Charon Gemini ditemukan (${dur}s): ${charonWavPath}`);
    return { wavPath: charonWavPath, durationSec: parseFloat(dur) || 8.0 };
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY belum diset di .env.local!');

  console.log(`   [VO ${idx}/8] 🎙️ Mensintesis via Gemini TTS Charon (Klenik Low-End Warmth EQ)...`);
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
    console.log(`   [VO ${idx}/8] ✅ Berhasil Charon Gemini (${durSec.toFixed(2)}s)`);
    return { wavPath: charonWavPath, durationSec: durSec };
  } finally {
    if (fs.existsSync(tempPcm)) fs.unlinkSync(tempPcm);
  }
}

async function main() {
  console.log('========================================================================');
  console.log('  🎭 PIPELINE MASTER: PERJANJIAN DARAH ALAS KETONGGO');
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
      const fallbackSrc = path.join(ROOT_DIR, 'public', 'renders', 'kuyang-mitologi-kalimantan', 'keyframes', 'cover-shot-00.jpg');
      if (fs.existsSync(fallbackSrc)) {
        fs.copyFileSync(fallbackSrc, destPub);
        fs.copyFileSync(fallbackSrc, destHf);
      }
    }
  }

  // 2. Synthesize 8 Narrative Sentences with Charon Gemini VO
  console.log('\n2. Mensintesis 8 Kalimat Voice Over (Charon Gemini TTS + Klenik Low-End Warmth EQ)...');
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
    console.log(`   [Kalimat ${i + 1}/8] (${res.durationSec.toFixed(2)}s) -> Timing: ${start}s - ${end}s | Top: "${s.topKeyword}"`);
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

  // 3. Assemble Narrative-Synchronized Visual Beats
  console.log('\n3. Membangun Narrative-Synchronized Visual Beats (16 Unique Shots + Opening Cover)...');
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
    title: 'PERJANJIAN DARAH ALAS KETONGGO',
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
    { sec: '16.0', name: 'preview-16s-rentenir.jpg' },
    { sec: '30.0', name: 'preview-30s-mbah-dipo.jpg' },
    { sec: '45.0', name: 'preview-45s-kamar-baja.jpg' },
    { sec: '58.0', name: 'preview-58s-altar-paku.jpg' },
    { sec: '72.0', name: 'preview-72s-kematian-istri.jpg' },
    { sec: '86.0', name: 'preview-86s-putri-lumpur.jpg' },
    { sec: '98.0', name: 'preview-98s-gila-nisan.jpg' },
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
  <title>PERJANJIAN DARAH ALAS KETONGGO (Review Portal)</title>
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
      <span class="badge">PROVEN ARCHITECTURE • 100% STYLE RYAN JOMBANG / BOM BALI</span>
      <h1>PERJANJIAN DARAH ALAS KETONGGO</h1>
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
            <div class="stat-value">${totalDuration.toFixed(1)}s (<110s Shorts)</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Voice Engine</div>
            <div class="stat-value">Gemini Charon (Klenik EQ)</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Visual Artboards</div>
            <div class="stat-value">16 Beats (Flow MCP)</div>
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
          <textarea id="ig-caption" readonly>Kekayaan instan berlumur darah... Semua emas di brankasnya tiba-tiba berubah menjadi tanah kuburan dan cacing tanah! 🩸🏚️

Kisah nyata pesugihan di hutan keramat Alas Ketonggo, Ngawi:
1. Jeratan Hutang & Pesugihan: Terdesak hutang rentenir, Herman meneken perjanjian darah di hadapan kuncen berwajah separuh hancur. Syaratnya mutlak: darah daging yang paling dicintai.
2. Kamar Baja Terlarang: Rumah mewah terbeli, namun pintu lantai dua disegel baja untuk menyajikan nampan daging mentah setiap malam Jumat Kliwon.
3. Tumbal Bertubi-tubi: Sang istri tewas dengan leher tercengkeram tangan raksasa di malam bulan mati, disusul sang putri semata wayang yang ditelan rawa lumpur hitam tepat jam dua dini hari.
4. Akhir Tragis: Seluruh harta mewah lenyap menjadi kayu lapuk, sang miliarder ditemukan telanjang memeluk batu nisan di sel rumah sakit jiwa.

Simak investigasi misteri perjanjian darah paling mengerikan di tanah Jawa!

#AlasKetonggo #PesugihanAlasKetonggo #MisteriJawa #CeritaHoror #CeritaHantu #KlenikMalam #KisahNyataHoror #HororIndonesia #TrueCrimeIndonesia #UrbanLegendIndo #InstagramReels #viral #fyp</textarea>
        </div>

        <div class="copy-block">
          <div class="copy-header">
            <span class="copy-title">TikTok & YouTube Shorts Kit</span>
            <button class="btn-copy" onclick="copyText('tt-caption')">Copy Caption</button>
          </div>
          <textarea id="tt-caption" readonly>JANGAN PERNAH MINTA KAYA KE ALAS KETONGGO! 🚨
Semua emas dan mobil mewah pria ini lenyap dalam semalam, digantikan tanah kuburan dan cacing. Simak kronologi tumbal anak istri dan kutukan abadi sang miliarder palsu.

#Shorts #AlasKetonggo #CeritaMisteri #Pesugihan #HororViral #TikTokHoror</textarea>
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
