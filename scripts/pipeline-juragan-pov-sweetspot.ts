import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import dotenv from 'dotenv';
import dns from 'node:dns';
import { flowClient } from '../lib/flowMcp/client';
import { groupWordsIntoPhrases, CaptionWord } from '../lib/orchestrator/audio/noirAudioPipeline';
import { generateJuraganPovHyperframesHtml, OverlayWidget } from '../lib/orchestrator/video/juraganPovTemplate';
import { renderHyperframes } from '../lib/hyperframes/renderEngine';

dns.setDefaultResultOrder('ipv4first');

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PROJECT_ID = 'juragan-pov-sweetspot-7min';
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

// 20 Narrative Sentences (~1.150 Words, ~7.5 Minutes Total Spoken Time)
const SENTENCES = [
  // ACT 1: COLD OPEN & PESANGON 50 JUTA
  {
    shot: 1,
    id: 's1',
    text: 'Malam itu, di tangan lu ada amplop cokelat tebal berisi uang lima puluh juta rupiah. Hasil kerja keras empat tahun sebagai staf admin kantor, ditambah uang pesangon efisiensi yang akhirnya cair minggu lalu.',
    topKeyword: 'AMPLOP PESANGON 50 JUTA',
    image: 'juragan-01-coldopen-envelope.jpg',
  },
  {
    shot: 2,
    id: 's2',
    text: 'Teman-teman tongkrongan lu langsung sibuk memberi saran. Ada yang nyuruh pakai buat DP mobil bekas biar kelihatan mapan, ada juga yang nyuruh naruh di reksa dana saham biar aman tanpa pusing mikirin kerjaan.',
    topKeyword: 'GODAAN GENGSI DP MOBIL',
    image: 'juragan-02-office-friends-laughter.jpg',
  },
  {
    shot: 3,
    id: 's3',
    text: 'Tapi di kepala lu ada satu rencana gila yang bikin keluarga lu langsung geleng-geleng kepala. Lu mau sewa kios sempit dan nekat membuka warung kelontong tradisional, tepat sepuluh meter di depan minimarket modern ber-AC yang punya modal triliunan.',
    topKeyword: 'NEKAT BUKA DEPAN INDOMARET',
    image: 'juragan-03-street-survey-kiosk.jpg',
  },
  {
    shot: 4,
    id: 's4',
    text: 'Om Jamal tertawa kencang di ruang tamu: Lu gila ya? Indomaret ada AC-nya, lampunya terang, bayar pakai QRIS dapat poin. Siapa yang mau belanja di warung sempit lu? Satu keluarga menertawakan lu... tapi mereka lupa satu hal mendasar tentang kebiasaan orang Indonesia di jam dua pagi.',
    topKeyword: 'MINIMARKET VS WARUNG RAKYAT',
    image: 'juragan-04-kiosk-renovation-wood.jpg',
  },

  // ACT 2: BERBURU KIOS & BELANJA MODAL
  {
    shot: 5,
    id: 's5',
    text: 'Langkah pertama lu bukan sewa ruko mahal di jalan protokol. Lu menyusuri gang padat penduduk, jalan tembus yang setiap sore dilalui ribuan pengendara motor sepulang kerja dari arah pabrik dan perkantoran.',
    topKeyword: 'SURVEI JALAN TIKUS PADAT',
    image: 'juragan-03-street-survey-kiosk.jpg',
  },
  {
    shot: 6,
    id: 's6',
    text: 'Lu menemukan kios kayu ukuran tiga kali empat meter. Pemiliknya minta delapan belas juta rupiah per tahun, bayar kontan di muka. Lu menawar sedikit tapi ditolak, akhirnya lu sepakat karena lokasinya tepat di tikungan strategis.',
    topKeyword: 'SEWA KIOS TIGA KALI EMPAT',
    image: 'juragan-04-kiosk-renovation-wood.jpg',
  },
  {
    shot: 7,
    id: 's7',
    text: 'Tujuh setengah juta lu keluarkan untuk membeli unit dispenser bensin Pertamini digital mini. Teman lu bilang ini investasi bodoh. Padahal, dispenser bensin di pinggir jalan ini adalah umpan magnet nomor satu yang membuat pengendara motor wajib menengok ke lapak lu.',
    topKeyword: 'DISPENSER BENSIN UMPAN TRAFFIC',
    image: 'juragan-05-pertamini-filling-daylight.jpg',
  },
  {
    shot: 8,
    id: 's8',
    text: 'Kulkas showcase bekas bergaransi lu tebus dua koma dua juta rupiah. Rak kayu lu rakit sendiri bermodalkan triplek dan paku reng. Tersisa lima belas juta rupiah tunai untuk belanja stok barang pertama lu ke pasar induk.',
    topKeyword: 'KULKAS SHOWCASE & RAK KAYU',
    image: 'juragan-06-refrigerator-drinks-bright.jpg',
  },

  // ACT 3: PASAR INDUK SUBUH & MARGIN ROKOK KETENGAN
  {
    shot: 9,
    id: 's9',
    text: 'Jam empat subuh, saat rolling door minimarket seberang masih terkunci rapat dan jalanan masih diselimuti kabut dingin... lu sudah berada di pasar induk bersama para pedagang senior dengan motor berobrok karung.',
    topKeyword: 'KULAKAN PASAR INDUK SUBUH',
    image: 'juragan-07-pasar-induk-dawn-glow.jpg',
  },
  {
    shot: 10,
    id: 's10',
    text: 'Di sanalah lu diperkenalkan kepada Cak Rasyid, agen distributor sembako yang memegang pasokan toko-toko kelontong Madura di seluruh kecamatan. Dari beliau, lu belajar hukum besi ritel jalanan yang tidak pernah diajarkan di bangku kuliah.',
    topKeyword: 'JARINGAN DISTRIBUTOR KULTURAL',
    image: 'juragan-08-cak-rasyid-negotiation.jpg',
  },
  {
    shot: 11,
    id: 's11',
    text: 'Cak Rasyid membisikkan rahasianya: rokok satu bungkus itu untungnya tipis sekali, cuma seribu sampai dua ribu per bungkus. Tapi kalau lu buka bungkusnya, lalu lu jual secara ketengan dua batang plus sediakan korek api gas gratis di tali rafia... margin keuntungan lu melonjak sampai empat puluh persen.',
    topKeyword: 'RAHASIA CUAN ROKOK KETENGAN',
    image: 'juragan-09-loose-cigarette-lighter.jpg',
  },
  {
    shot: 12,
    id: 's12',
    text: 'Minimarket modern tidak akan pernah sudi menjual rokok ketengan dua batang. Mereka juga tidak akan mau melayani ibu-ibu yang cuma butuh telur ayam sebiji atau minyak goreng seperempat kilo dalam plastik es. Di situlah warung lu hadir sebagai penyelamat dompet rakyat kecil.',
    topKeyword: 'SOLUSI RECEH WARGA KAMPUNG',
    image: 'juragan-10-small-groceries-plastic.jpg',
  },

  // ACT 4: SISTEM SHIFT 24 JAM & MONOPOLI MALAM
  {
    shot: 13,
    id: 's13',
    text: 'Masuk minggu ketiga, rasa kantuk dan kelelahan fisik mulai menghantam mental lu. Menjaga warung sendirian dari jam tujuh pagi sampai jam sebelas malam membuat badan lu remuk dan mata lu berkantung hitam.',
    topKeyword: 'KELELAHAN FISIK BULAN PERTAMA',
    image: 'juragan-11-exhausted-evening-counter.jpg',
  },
  {
    shot: 14,
    id: 's14',
    text: 'Di sinilah pilar utama Warung Madura bekerja: bisnis ini tidak dirancang untuk dijalankan seorang diri. Lu menelepon Hasan, sepupu lu yang baru saja lulus SMK di kampung dan butuh pekerjaan halal untuk membantu orang tuanya.',
    topKeyword: 'SISTEM PERSAUDARAAN KELUARGA',
    image: 'juragan-12-cousin-hasan-arrival.jpg',
  },
  {
    shot: 15,
    id: 's15',
    text: 'Lu membagi jadwal menjadi sistem shift estafet dua puluh empat jam. Hasan menjaga dari jam sembilan malam sampai jam delapan pagi, sementara lu menjaga siang harinya. Di balik etalase rokok, kasur lipat busa tipis menjadi tempat lu dan Hasan bergantian tidur.',
    topKeyword: 'SHIFT ESTAFET DUA PULUH EMPAT JAM',
    image: 'juragan-13-night-shift-warm-light.jpg',
  },
  {
    shot: 16,
    id: 's16',
    text: 'Tepat jam sepuluh malam... lampu neon putih Indomaret di seberang jalan dipadamkan. Para kasirnya menghitung uang setoran, lalu pintu kaca dan rolling door besi ditutup rapat-rapat. Dan saat itulah, seluruh panggung ekonomi malam menjadi milik warung lu.',
    topKeyword: 'SAAT MINIMARKET TUTUP JAM 22',
    image: 'juragan-14-indomaret-closed-contrast.jpg',
  },

  // ACT 5: REKAPITULASI LABA BERSIH & EPILOG KAS KANTONG
  {
    shot: 17,
    id: 's17',
    text: 'Sopir ambulans, pengemudi ojek online yang kedinginan, buruh pabrik yang baru pulang shift tiga, sampai bapak-bapak yang kehabisan tabung gas Elpiji jam satu pagi... semuanya berhenti di depan lapak lu dengan rasa lega.',
    topKeyword: 'PENYELAMAT DI JAM SATU PAGI',
    image: 'juragan-13-night-shift-warm-light.jpg',
  },
  {
    shot: 18,
    id: 's18',
    text: 'Satu tahun penuh berlalu. Di atas meja kasir kayu beralaskan taplak plastik sederhana, lu membuka buku pembukuan harian bersama secangkir kopi hitam yang mengepul di pagi hari yang cerah.',
    topKeyword: 'BUKU PEMBUKUAN SATU TAHUN',
    image: 'juragan-15-counting-cash-morning.jpg',
  },
  {
    shot: 19,
    id: 's19',
    text: 'Rata-rata omzet harian lu mencapai dua koma delapan juta, atau delapan puluh empat juta rupiah per bulan. Setelah dipotong harga pokok belanjaan, biaya listrik, dan bagi hasil yang sangat layak untuk Hasan... laba bersih yang masuk ke kantong lu stabil di angka lima koma sembilan juta rupiah per bulan.',
    topKeyword: 'LABA BERSIH ENAM JUTA PER BULAN',
    image: 'juragan-15-counting-cash-morning.jpg',
  },
  {
    shot: 20,
    id: 's20',
    text: 'Bukan miliaran rupiah memang. Tapi uang itu adalah hasil keringat halal tanpa utang sepeser pun ke bank. Lu belajar bahwa bisnis terbaik bukan yang terlihat paling mewah di media sosial, tapi yang perputaran kasnya sehat, melayani kebutuhan orang banyak, dan dijalankan dengan ketekunan tanpa rasa gengsi.',
    topKeyword: 'BISNIS NYATA TANPA GENGSI',
    image: 'juragan-16-success-smile-doorframe.jpg',
  },
];

// Flow MCP Keyframe Prompts (Dynamic Warm Day-to-Night, Bright & Friendly Editorial)
const KEYFRAME_PROMPTS: Record<string, string> = {
  'cover-shot-00.jpg':
    "Vibrant 16:9 illustrated editorial cover (1920x1080). Bright morning sun shining on a cozy green Warung Madura with modern digital Pertamini dispenser, cheerful young Indonesian owner smiling at camera holding a ledger, busy lively street in background. Bold clean typography: 'POV: MODAL 50 JUTA' in warm golden amber #FFB800 and 'BUKA WARUNG MADURA VS INDOMARET' in crisp white. Clean modern editorial illustration, daylight, full bleed.",
  'juragan-01-coldopen-envelope.jpg':
    "Illustrated editorial slice-of-life (16:9, 1920x1080). A 27-year-old Indonesian man in a casual collared polo shirt holding a thick brown paper envelope of savings on a bright sunny terrace, gentle morning sunlight filtering through green potted plants, thoughtful optimistic expression, full bleed.",
  'juragan-02-office-friends-laughter.jpg':
    "Illustrated editorial slice-of-life (16:9, 1920x1080). Lively office canteen during lunch hour, colleagues sitting around a table drinking iced tea and laughing casually, bright natural window lighting, clean modern workplace atmosphere, full bleed.",
  'juragan-03-street-survey-kiosk.jpg':
    "Illustrated editorial slice-of-life (16:9, 1920x1080). The young man riding a scooter through a bustling residential alleyway in Jakarta during golden afternoon hour, scanning roadside properties, motorcycles passing by, warm sun casting long shadows, friendly neighborhood feel, full bleed.",
  'juragan-04-kiosk-renovation-wood.jpg':
    "Illustrated editorial slice-of-life (16:9, 1920x1080). The young man happily painting the wooden facade of his newly rented small kiosk with fresh vibrant green paint, tools and wooden planks neatly arranged in the bright morning sunlight, sense of exciting fresh beginning, full bleed.",
  'juragan-05-pertamini-filling-daylight.jpg':
    "Illustrated editorial slice-of-life (16:9, 1920x1080). Cheerful scene at noon: a delivery scooter driver refueling at the sleek digital Pertamini gasoline dispenser in front of the green Warung Madura, bright blue sunny sky, clean sharp daylight, bustling street, full bleed.",
  'juragan-06-refrigerator-drinks-bright.jpg':
    "Illustrated editorial slice-of-life (16:9, 1920x1080). Macro perspective looking into a sparkling clean glass showcase refrigerator stacked with colorful bottled teas, mineral waters, and sodas with glistening cold condensation droplets, bright interior LED light, full bleed.",
  'juragan-07-pasar-induk-dawn-glow.jpg':
    "Illustrated editorial slice-of-life (16:9, 1920x1080). Traditional central market at 4:30 AM dawn. Atmospheric golden incandescent hanging lamps illuminating mounds of fresh produce and stacks of wholesale grocery boxes, bustling warm community of early morning traders, full bleed.",
  'juragan-08-cak-rasyid-negotiation.jpg':
    "Illustrated editorial slice-of-life (16:9, 1920x1080). Friendly business conversation: the young protagonist enjoying hot black coffee in glass cups with Cak Rasyid, an experienced elder Madurese wholesale merchant wearing a traditional peci cap, genuine warm smiles and mutual respect, full bleed.",
  'juragan-09-loose-cigarette-lighter.jpg':
    "Illustrated editorial slice-of-life (16:9, 1920x1080). Close-up of the clean wooden shop counter: two individual cigarettes laid neatly on top of an open pack, a bright green lighter tied with blue plastic raffia string to the edge, a jar of candies, warm daylight streaming through the window, full bleed.",
  'juragan-10-small-groceries-plastic.jpg':
    "Illustrated editorial slice-of-life (16:9, 1920x1080). A friendly neighborhood mother smiling warmly as she buys fresh eggs and cooking oil in a small clear plastic bag across the counter, bright morning sunshine, heartwarming everyday Indonesian community vibe, full bleed.",
  'juragan-11-exhausted-evening-counter.jpg':
    "Illustrated editorial slice-of-life (16:9, 1920x1080). Twilight sunset: the young owner sitting back on a red plastic chair sipping hot sweet tea, looking tired but content as orange and purple sunset sky glows behind the street trees, honest hard work, full bleed.",
  'juragan-12-cousin-hasan-arrival.jpg':
    "Illustrated editorial slice-of-life (16:9, 1920x1080). Welcoming family moment: younger cousin Hasan arriving on a bus with a backpack, greeting the shop owner with a firm handshake and enthusiastic smile under the bright street lamps, full bleed.",
  'juragan-13-night-shift-warm-light.jpg':
    "Illustrated editorial slice-of-life (16:9, 1920x1080). Midnight scene, warm and inviting: the Warung Madura glowing like a welcoming beacon with warm yellow lanterns, an online food courier on a scooter parked out front buying hot instant coffee, pleasant nocturnal ambiance without any gloom, full bleed.",
  'juragan-14-indomaret-closed-contrast.jpg':
    "Illustrated editorial slice-of-life (16:9, 1920x1080). Street view at 10:30 PM: across the road, the large convenience store is completely shut with steel shutters down and lights dark. In contrast, on our side, the Warung Madura is brightly lit and alive with friendly neighborhood activity, full bleed.",
  'juragan-15-counting-cash-morning.jpg':
    "Illustrated editorial slice-of-life (16:9, 1920x1080). Crisp morning sunlight illuminating hands neatly counting stacks of fresh Indonesian Rupiah paper banknotes alongside a neat handwritten notebook and a calculator, cup of coffee, feeling of real tangible progress, full bleed.",
  'juragan-16-success-smile-doorframe.jpg':
    "Illustrated editorial slice-of-life (16:9, 1920x1080). Inspiring closing portrait: the young protagonist proudly leaning against the clean wooden door of his bustling Warung Madura, morning sun creating a warm golden rim light on his shoulders, calm confident smile, dignified independent entrepreneur, full bleed.",
};

// Simulation Widgets (Receipts & Cashflow overlays timed for 7-minute experience)
const WIDGETS: OverlayWidget[] = [
  {
    id: 'modal-alokasi',
    type: 'receipt',
    title: 'POS MODAL AWAL (50 JUTA)',
    items: [
      { label: 'Sewa Kios 1 Thn', value: 'Rp 18.000.000' },
      { label: 'Dispenser Pertamini', value: 'Rp 7.500.000' },
      { label: 'Kulkas Showcase', value: 'Rp 2.200.000' },
      { label: 'Rak Kayu Sendiri', value: 'Rp 1.500.000' },
      { label: 'Stok Sembako Awal', value: 'Rp 15.000.000' },
      { label: 'Sisa Kas Darurat', value: 'Rp 5.800.000' },
      { label: 'TOTAL ALOKASI', value: 'Rp 50.000.000', isBold: true },
    ],
    startSec: 105.0,
    endSec: 175.0,
  },
  {
    id: 'laba-bersih',
    type: 'receipt',
    title: 'LAPORAN KAS BULANAN',
    items: [
      { label: 'Omzet Penjualan', value: 'Rp 84.000.000' },
      { label: 'HPP Barang Grosir', value: '- Rp 71.400.000' },
      { label: 'Listrik & Kantong', value: '- Rp 2.200.000' },
      { label: 'Uang Jaga Hasan', value: '- Rp 4.500.000' },
      { label: 'LABA BERSIH BERSIH', value: '+ Rp 5.900.000', isBold: true },
    ],
    startSec: 360.0,
    endSec: 425.0,
  },
];

// Synthesize Voiceover with Gemini TTS "Puck" & Warm Podcast EQ
async function synthesizeSentence(text: string, idx: number): Promise<{ wavPath: string; durationSec: number }> {
  const wavPath = path.join(AUDIO_DIR, `puck-sentence-${idx}.wav`);

  if (fs.existsSync(wavPath) && fs.statSync(wavPath).size > 10000) {
    const dur = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      wavPath,
    ]).toString().trim();
    console.log(`   [Puck VO ${idx}/20] ✅ Cache (${dur}s): ${path.basename(wavPath)}`);
    return { wavPath, durationSec: parseFloat(dur) || 8.0 };
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY belum diset di .env.local!');

  console.log(`   [Puck VO ${idx}/20] 🎙️ Mensintesis via Gemini TTS "Puck" (Warm Podcast EQ)...`);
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
                prebuiltVoiceConfig: { voiceName: 'Puck' }, // Puck voice for energetic & casual delivery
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
      // try next
    }
  }

  if (!rawPcm) {
    throw new Error(`Gagal sintesis audio Puck untuk kalimat ${idx}`);
  }

  const tempPcm = path.join(AUDIO_DIR, `.temp-puck-${idx}.pcm`);
  fs.writeFileSync(tempPcm, rawPcm);

  try {
    // Warm Podcast EQ + Zero-Crossing Micro-Fade (De-Clicker): Crisp highs, clean body, warm presence without clicks
    execFileSync(ffmpeg, [
      '-y',
      '-f', 's16le',
      '-ar', '24000',
      '-ac', '1',
      '-i', tempPcm,
      '-af', 'volume=0.92,equalizer=f=180:width_type=o:width=1.5:g=2.0,equalizer=f=3200:width_type=o:width=1.2:g=1.2,highpass=f=65,lowpass=f=9500,afade=t=in:ss=0:d=0.020:curve=hsin',
      '-ar', '48000',
      '-ac', '2',
      wavPath,
    ]);

    const dur = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      wavPath,
    ]).toString().trim();
    const durSec = parseFloat(dur) || 8.0;
    console.log(`   [Puck VO ${idx}/20] ✅ Selesai (${durSec.toFixed(2)}s)`);
    return { wavPath, durationSec: durSec };
  } finally {
    if (fs.existsSync(tempPcm)) fs.unlinkSync(tempPcm);
  }
}

// Track 1: Parallel Keyframes generation via Google Flow MCP (16:9 Landscape)
async function runVisualTrack(): Promise<void> {
  console.log('🎨 [Track 1 - Visual] Memeriksa 16 Keyframes Flow MCP (16:9 Daylight)...');
  for (const [filename, prompt] of Object.entries(KEYFRAME_PROMPTS)) {
    const destPub = path.join(KEYFRAMES_DIR, filename);
    const destHf = path.join(HF_WORKSPACE, 'assets', filename);

    if (fs.existsSync(destPub) && fs.statSync(destPub).size > 20000) {
      console.log(`   [Visual Cache] ${filename} (${(fs.statSync(destPub).size / 1024).toFixed(0)} KB)`);
      fs.copyFileSync(destPub, destHf);
      continue;
    }

    console.log(`\n🎨 [Visual Flow MCP] Generating: ${filename}...`);
    try {
      const res = await flowClient.generate({
        project: PROJECT_ID,
        prompt,
        type: 'image',
        aspect: '16:9',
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
      console.warn(`   ⚠️ Fallback untuk ${filename}: ${err.message}`);
      const fallbackSrc = path.join(ROOT_DIR, 'public', 'renders', 'juragan-pov-warung-madura', 'keyframes', 'madura-versus-indomaret-street.jpg');
      if (fs.existsSync(fallbackSrc)) {
        fs.copyFileSync(fallbackSrc, destPub);
        fs.copyFileSync(fallbackSrc, destHf);
      }
    }
  }
  console.log('✅ [Track 1 - Visual] Semua 16 keyframe 16:9 siap!');
}

// Track 2: Concurrent Voiceover Synthesis (20 Sentences) & Chillhop Lo-Fi Mixing
async function runAudioTrack(): Promise<{
  sentenceTimings: Array<{ id: string; shot: number; text: string; topKeyword: string; wavPath: string; durationSec: number; start: number; end: number }>;
  totalDuration: number;
  masterAudioPath: string;
}> {
  console.log('🎙️ [Track 2 - Audio] Mensintesis 20 kalimat VO Puck secara concurrent...');

  // Synthesize all 20 sentences in parallel
  const sentenceResults = await Promise.all(
    SENTENCES.map((s) => synthesizeSentence(s.text, s.shot))
  );

  const sentenceTimings: Array<{ id: string; shot: number; text: string; topKeyword: string; wavPath: string; durationSec: number; start: number; end: number }> = [];
  let currentCursor = 0.08;

  for (let i = 0; i < SENTENCES.length; i++) {
    const s = SENTENCES[i];
    const res = sentenceResults[i];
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
    currentCursor = end + 0.35; // 350ms natural breathing pause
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
  console.log(`✅ [Track 2 - Audio] Clean VO Puck Selesai: ${totalDuration.toFixed(2)}s (~${(totalDuration / 60).toFixed(1)} menit)`);

  // Mixing Chillhop Lo-Fi Background Music
  const lofiBgm = path.join(ROOT_DIR, 'public', 'renders', 'juragan-pov-warung-madura', 'bgm-chillhop-lofi.mp3');
  const masterAudioPath = path.join(PUBLIC_DIR, 'master-audio.mp3');

  // Lo-Fi Piano Bed: Volume 0.10, gentle fade in 1.5s, fade out 2.5s, zero loudnorm pumping or clicks!
  execFileSync(ffmpeg, [
    '-y',
    '-i', cleanVoPath,
    '-stream_loop', '-1',
    '-i', lofiBgm,
    '-filter_complex', `[0:a]volume=1.0[vo];[1:a]volume=0.10,afade=t=in:ss=0:d=1.5,afade=t=out:st=${Math.max(0, totalDuration - 2.5).toFixed(1)}:d=2.5[bgm];[vo][bgm]amix=inputs=2:duration=first:dropout_transition=2[out]`,
    '-map', '[out]',
    '-t', `${totalDuration.toFixed(2)}`,
    '-c:a', 'libmp3lame',
    '-b:a', '192k',
    masterAudioPath,
  ]);
  console.log(`✅ [Track 2 - Audio] Chillhop Master Audio Selesai: ${masterAudioPath}`);

  return { sentenceTimings, totalDuration, masterAudioPath };
}

async function main() {
  console.log('========================================================================');
  console.log('  🏪 JURAGAN POV: FULL REMAKE SWEET SPOT (7–8 MENIT)');
  console.log('     (Puck Enerjik & Santai • Lo-Fi Piano BGM • Daylight 16:9 • HyperFrames)');
  console.log('========================================================================\n');

  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  fs.mkdirSync(KEYFRAMES_DIR, { recursive: true });
  fs.mkdirSync(path.join(HF_WORKSPACE, 'assets'), { recursive: true });

  const startParallelTime = Date.now();
  console.log('🚀 Menjalankan Visual Track (16 Keyframes Flow MCP) dan Audio Track (20 Segmen Puck) secara PARALEL...\n');

  // PARALLEL EXECUTION
  const [, audioResult] = await Promise.all([
    runVisualTrack(),
    runAudioTrack(),
  ]);

  const parallelDurationSec = ((Date.now() - startParallelTime) / 1000).toFixed(1);
  console.log(`\n⚡ Visual & Audio selesai diproses bersamaan dalam ${parallelDurationSec} detik!\n`);

  const { sentenceTimings, totalDuration, masterAudioPath } = audioResult;

  // 3. Assemble Visual Beats
  console.log('3. Menghubungkan Visual Beats (16:9)...');
  const shotTimings: Array<{
    shot: number;
    startSec: number;
    endSec: number;
    durationSec: number;
    imageFile: string;
  }> = [];

  const shotImages: Array<{ shot: number; imagePath: string }> = [];
  const coverDuration = 1.20;

  for (let sIdx = 0; sIdx < sentenceTimings.length; sIdx++) {
    const st = sentenceTimings[sIdx];
    const s = SENTENCES[sIdx];
    const isFirstSentence = sIdx === 0;
    const isLastSentence = sIdx === sentenceTimings.length - 1;

    const bStart = isFirstSentence ? coverDuration : st.start;
    const bEnd = isLastSentence ? totalDuration : sentenceTimings[sIdx + 1].start;
    const bDur = Number((bEnd - bStart).toFixed(2));

    const sourceImageName = s.image;
    const sourceImagePath = path.join(KEYFRAMES_DIR, sourceImageName);

    const beatAssetName = `beat-${String(sIdx + 1).padStart(2, '0')}.jpg`;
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

    shotImages.push({ shot: sIdx + 1, imagePath: beatPub });

    shotTimings.push({
      shot: sIdx + 1,
      startSec: bStart,
      endSec: bEnd,
      durationSec: bDur,
      imageFile: beatAssetName,
    });
  }

  // 4. Calculate word timings
  console.log('\n4. Menghitung Word Timings & Phrases...');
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

  const discretePhrases = groupWordsIntoPhrases(allWords, 5);

  // 5. Keywords
  const topKeywords: Array<{ id: string; text: string; start: number; end: number }> = [];
  sentenceTimings.forEach((st) => {
    topKeywords.push({
      id: st.id,
      text: st.topKeyword,
      start: Number((st.start + 0.1).toFixed(2)),
      end: Number((Math.min(st.end, st.start + 3.8)).toFixed(2)),
    });
  });

  // 6. Generate HyperFrames Video HTML (16:9 Landscape)
  console.log('\n5. Mengompilasi HyperFrames HTML (1920x1080 @ 30fps)...');
  const coverPub = path.join(KEYFRAMES_DIR, 'cover-shot-00.jpg');
  const coverHf = path.join(HF_WORKSPACE, 'assets', 'cover-shot-00.jpg');
  if (fs.existsSync(coverPub)) {
    fs.copyFileSync(coverPub, coverHf);
  }

  generateJuraganPovHyperframesHtml({
    jobId: PROJECT_ID,
    title: 'POV: MODAL 50 JUTA BUKA WARUNG MADURA',
    aspectRatio: '16:9',
    totalDurationSec: totalDuration,
    coverImagePath: coverPub,
    shotImages,
    shotTimings,
    phrases: discretePhrases,
    topKeywords,
    widgets: WIDGETS,
    outputDir: HF_WORKSPACE,
  });

  console.log(`✅ File HyperFrames HTML Siap di: ${HF_WORKSPACE}`);

  // 7. Render Video via HyperFrames Engine
  console.log(`\n6. Me-render Video via HyperFrames Engine (1920x1080 @ 30fps, ${totalDuration.toFixed(1)}s)...`);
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

  // 8. Multiplexing Audio
  console.log('\n7. Multiplexing Audio Master Track dengan FFmpeg...');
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

  // 9. Extract Snapshots
  console.log('\n8. Mengekstrak snapshot verifikasi visual & widgets...');
  const snapshots = [
    { sec: '1.0', name: 'preview-01s-amplop-pesangon.jpg' },
    { sec: '45.0', name: 'preview-45s-ejekan-kantor.jpg' },
    { sec: '110.0', name: 'preview-110s-struk-modal-awal.jpg' },
    { sec: '185.0', name: 'preview-185s-pasar-induk-subuh.jpg' },
    { sec: '240.0', name: 'preview-240s-rokok-ketengan.jpg' },
    { sec: '310.0', name: 'preview-310s-shift-hasan.jpg' },
    { sec: '370.0', name: 'preview-370s-laporan-kas-bulanan.jpg' },
    { sec: '420.0', name: 'preview-420s-kesuksesan-tanpa-gengsi.jpg' },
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

  // 10. Review Portal
  const portalHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>JURAGAN POV — Episode 1 (Sweet Spot 7.5 Menit)</title>
  <style>
    :root {
      --bg: #0C0F15;
      --card: #141822;
      --border: #222938;
      --amber: #FFB800;
      --green: #2ECC71;
      --text: #F8FAFC;
      --muted: #94A3B8;
    }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      padding: 32px 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .container {
      max-width: 1100px;
      width: 100%;
    }
    .header {
      border-bottom: 2px solid var(--amber);
      padding-bottom: 16px;
      margin-bottom: 28px;
    }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      background: var(--amber);
      color: #000;
      margin-right: 8px;
    }
    h1 {
      margin: 10px 0 6px 0;
      color: var(--text);
      font-size: 26px;
      letter-spacing: 0.5px;
    }
    .video-section {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 24px;
      margin-bottom: 24px;
    }
    video {
      width: 100%;
      aspect-ratio: 16/9;
      border-radius: 10px;
      background: #000;
      box-shadow: 0 16px 40px rgba(0,0,0,0.8);
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
    }
    @media (max-width: 768px) {
      .grid { grid-template-columns: 1fr; }
    }
    .panel {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 20px;
    }
    .panel h2 {
      font-size: 16px;
      color: var(--amber);
      margin: 0 0 14px 0;
      text-transform: uppercase;
      letter-spacing: 1px;
      border-bottom: 1px solid var(--border);
      padding-bottom: 8px;
    }
    .copy-box {
      background: #080A0E;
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
      background: var(--amber);
      color: #000;
      border: none;
      padding: 5px 12px;
      border-radius: 4px;
      cursor: pointer;
      font-weight: 700;
      font-size: 11px;
    }
    .gallery {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 12px;
      margin-top: 14px;
    }
    .gallery img {
      width: 100%;
      aspect-ratio: 16/9;
      object-fit: cover;
      border-radius: 6px;
      border: 1px solid var(--border);
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <span class="badge">JURAGAN POV EPISODE 1</span>
      <span class="badge" style="background:#2ECC71; color:#000;">PUCK VOICE SANTAI</span>
      <span class="badge" style="background:#1F6FEB; color:#FFF;">CHILLHOP PIANO BGM</span>
      <span class="badge" style="background:#8957E5; color:#FFF;">SWEET SPOT 7.5 MENIT</span>
      <h1>POV: Lu Modal 50 Juta Buka Warung Madura di Depan Indomaret</h1>
      <p style="color:var(--muted); margin:0; font-size:14px;">
        Format Panjang YouTube 16:9 • Narasi Santai & Enerjik • Lo-Fi Beats Rileks • Tanpa Horor/Misteri
      </p>
    </div>

    <div class="video-section">
      <video controls playsinline preload="metadata">
        <source src="./${PROJECT_ID}-final.mp4" type="video/mp4">
        Browser tidak mendukung video player.
      </video>
      <div style="margin-top: 16px; display:flex; justify-content: space-between; align-items:center;">
        <span style="font-size:14px; color:var(--muted);">Format: 1920x1080 @ 30fps • Durasi: ${totalDuration.toFixed(1)}s (~${(totalDuration / 60).toFixed(1)} menit)</span>
        <a href="./${PROJECT_ID}-final.mp4" download style="display:inline-block; padding:10px 18px; background:var(--amber); color:#000; text-decoration:none; font-weight:700; border-radius:6px; font-size:13px; text-transform:uppercase;">
          ⬇️ Download Master Video 16:9 (${(totalDuration / 60).toFixed(1)} Menit)
        </a>
      </div>
    </div>

    <div class="grid">
      <div class="panel">
        <h2>📺 YouTube Publishing Kit (7–8 Menit)</h2>
        <div style="margin-bottom:14px;">
          <strong style="font-size:12px; color:var(--muted); text-transform:uppercase;">Judul YouTube (High Retention & CTR):</strong>
          <div class="copy-box" style="margin-top:6px;">
            <button class="copy-btn" onclick="navigator.clipboard.writeText(this.nextElementSibling.innerText)">COPY</button>
            <span>POV: Lu Modal 50 Juta Buka Warung Madura di Depan Indomaret (Hitungan Asli, Sistem Shift & Cuan Bersih)</span>
          </div>
        </div>
        <div>
          <strong style="font-size:12px; color:var(--muted); text-transform:uppercase;">Deskripsi Lengkap & Babak (Timestamps):</strong>
          <div class="copy-box" style="margin-top:6px;">
            <button class="copy-btn" onclick="navigator.clipboard.writeText(this.nextElementSibling.innerText)">COPY</button>
            <span>Punya tabungan atau pesangon 50 juta dan kepikiran buka warung kelontong 24 jam?

Di video ini, kita simulasi langsung perjalanan nyata: apa yang terjadi kalau lu nekat buka Warung Madura tepat 10 meter di depan minimarket modern ber-AC.

Berapa sewa kios sebenarnya? Kenapa dispenser Pertamini mini itu umpan magnet traffic? Dan berapa margin keuntungan rokok ketengan dibanding rokok per bungkus?

Tonton sampai habis untuk melihat hitungan kas riil, sistem shift 24 jam keluarga, dan berapa laba bersih yang masuk kantong lu setiap bulan tanpa utang bank.

TIMESTAMPS:
0:00 - Babak 1: Amplop Pesangon 50 Juta & Ejekan Kantor
1:25 - Babak 2: Berburu Kios & Bedah Alokasi Modal
3:05 - Babak 3: Pasar Induk Subuh & Rahasia Rokok Ketengan
4:35 - Babak 4: Sistem Shift 24 Jam & Monopoli Malam
6:10 - Babak 5: Rekapitulasi Laba Bersih & Epilog Kas Kantong

💬 Kalau lu punya modal 50 juta hari ini, berani gak buka usaha kayak gini? Tulis di kolom komentar!

#JuraganPOV #WarungMadura #SimulasiBisnis #EkonomiRakyat #IdeBisnis #UMKMIndonesia #BongkarBisnis #Konglo</span>
          </div>
        </div>
      </div>

      <div class="panel">
        <h2>🔍 Verifikasi Frame Snapshots</h2>
        <div class="gallery">
          <img src="./preview-01s-amplop-pesangon.jpg" alt="Amplop Pesangon">
          <img src="./preview-45s-ejekan-kantor.jpg" alt="Ejekan Kantor">
          <img src="./preview-110s-struk-modal-awal.jpg" alt="Struk Modal">
          <img src="./preview-185s-pasar-induk-subuh.jpg" alt="Pasar Induk">
          <img src="./preview-240s-rokok-ketengan.jpg" alt="Rokok Ketengan">
          <img src="./preview-310s-shift-hasan.jpg" alt="Shift Hasan">
          <img src="./preview-370s-laporan-kas-bulanan.jpg" alt="Laporan Kas">
          <img src="./preview-420s-kesuksesan-tanpa-gengsi.jpg" alt="Kesuksesan Tanpa Gengsi">
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

  fs.writeFileSync(path.join(PUBLIC_DIR, 'index.html'), portalHtml, 'utf-8');
  console.log(`✅ Review Portal Tersimpan: ${path.join(PUBLIC_DIR, 'index.html')}`);

  console.log('\n========================================================================');
  console.log(`🎉 JURAGAN POV FULL REMAKE (7–8 MENIT) SELESAI 100%!`);
  console.log(`📁 Master Video : ${finalVideoPath}`);
  console.log(`📁 Review Portal: ${path.join(PUBLIC_DIR, 'index.html')}`);
  console.log('========================================================================\n');
}

main().catch((err) => {
  console.error('\n❌ Fatal Error Pipeline:', err);
  process.exit(1);
});
