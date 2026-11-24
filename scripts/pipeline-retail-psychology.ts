import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import dotenv from 'dotenv';
import dns from 'node:dns';

dns.setDefaultResultOrder('ipv4first');

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PROJECT_ID = 'arsitektur-psikologi-ritel-10min';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const HF_WORKSPACE = path.join(ROOT_DIR, 'hyperframes-workspace', PROJECT_ID);
const KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes');
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');

fs.mkdirSync(PUBLIC_DIR, { recursive: true });
fs.mkdirSync(HF_WORKSPACE, { recursive: true });
fs.mkdirSync(path.join(HF_WORKSPACE, 'assets'), { recursive: true });
fs.mkdirSync(KEYFRAMES_DIR, { recursive: true });
fs.mkdirSync(AUDIO_DIR, { recursive: true });

function resolveFfmpegBin(): { ffmpeg: string; ffprobe: string } {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  const ffmpeg = fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
  const ffprobe = fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe';
  return { ffmpeg, ffprobe };
}

const { ffmpeg, ffprobe } = resolveFfmpegBin();

// 20 Expressive Narrative Sentences (Juragan POV Street-Smart Voice • 30-50 Kata per Kalimat)
export interface NarrativeSentence {
  shot: number; // 1 to 10 (2 sentences per keyframe)
  sentenceIdx: number; // 1 to 20
  id: string;
  actTitle: string;
  topKeyword: string;
  radarZone: string;
  hudCard?: {
    title: string;
    items: Array<{ label: string; value: string; isBold?: boolean }>;
  };
  text: string;
  imageFile: string;
}

export const SENTENCES: NarrativeSentence[] = [
  // SHOT 1: STRUK KHILAF DIMAS (Sentences 1 & 2)
  {
    shot: 1,
    sentenceIdx: 1,
    id: 's1',
    actTitle: 'BABAK 1: THE GRUEN EFFECT',
    topKeyword: 'NIAT BELI AIR 4K JADI 70K',
    radarZone: 'PARKIRAN & PINTU MASUK',
    hudCard: {
      title: 'STRUK KHILAF DIMAS',
      items: [
        { label: 'Air Mineral 600ml', value: 'Rp 4.000' },
        { label: 'Kripik Kentang BBQ', value: 'Rp 14.500' },
        { label: 'Permen Karet Mint', value: 'Rp 8.500' },
        { label: 'Cokelat Promo Tebus', value: 'Rp 16.000' },
        { label: 'TOTAL DI KASIR', value: 'Rp 71.000', isBold: true },
      ],
    },
    text: 'Pernah nggak lu ngalamin kejadian konyol kayak gini? Niat awal masuk ke minimarket cuma mau beli sebotol air mineral dingin seharga empat ribu perak karena haus sehabis jalan kaki.',
    imageFile: 'scene-01-coldopen-receipt.jpg',
  },
  {
    shot: 1,
    sentenceIdx: 2,
    id: 's2',
    actTitle: 'BABAK 1: THE GRUEN EFFECT',
    topKeyword: 'JEBAKAN STRUK KASIR',
    radarZone: 'KASIR UTAMA',
    text: 'Tapi begitu keluar dari pintu kaca, di tangan lu ada kantong kresek penuh chiki, wafer cokelat, permen mint, dan pas ngecek struk kasir... total belanjaan lu tembus tujuh puluh ribu rupiah! Gimana ceritanya, bro?',
    imageFile: 'scene-01-coldopen-receipt.jpg',
  },

  // SHOT 2: ARSITEKTUR PSIKOLOGI & THE GRUEN EFFECT (Sentences 3 & 4)
  {
    shot: 2,
    sentenceIdx: 3,
    id: 's3',
    actTitle: 'BABAK 1: FENOMENA THE GRUEN EFFECT',
    topKeyword: 'ARSITEKTUR PIKIRAN RITEL',
    radarZone: 'BLUEPRINT AREA TOKO',
    hudCard: {
      title: 'ANATOMI MANIPULASI RITEL',
      items: [
        { label: 'Tahun Ditemukan', value: '1956' },
        { label: 'Penemu Teori', value: 'Victor Gruen' },
        { label: 'Tingkat Impulsive Buying', value: '+68%' },
        { label: 'Target Manipulasi', value: 'Pikiran Bawah Sadar', isBold: true },
      ],
    },
    text: 'Lu jangan langsung ngerasa bersalah dan ngatain diri sendiri boros. Fenomena ini bukan karena lu nggak punya iman finansial, tapi karena otak lu baru aja kena jebakan bernama The Gruen Effect.',
    imageFile: 'scene-02-insider-supervisor-blueprint.jpg',
  },
  {
    shot: 2,
    sentenceIdx: 4,
    id: 's4',
    actTitle: 'BABAK 1: ILMUWAN RITEL MODERN',
    topKeyword: 'MANIPULASI RUANG RITEL',
    radarZone: 'PANGGUNG BISNIS RITEL',
    text: 'Konsep ini dirancang oleh arsitek Austria bernama Victor Gruen sejak tahun 1956. Intinya, setiap jengkal lantai, lampu, dan rak di dalam toko dirancang ilmiah untuk bikin otak lu sedikit terdistraksi dan lupa sama tujuan awal lu masuk.',
    imageFile: 'scene-02-insider-supervisor-blueprint.jpg',
  },

  // SHOT 3: DECOMPRESSION ZONE (Sentences 5 & 6)
  {
    shot: 3,
    sentenceIdx: 5,
    id: 's5',
    actTitle: 'BABAK 2: DECOMPRESSION ZONE',
    topKeyword: 'ZONA TRANSISI AWAL',
    radarZone: 'AREA 1-2 METER PERTAMA',
    hudCard: {
      title: 'ZONA DEKOMPRESI MASUK',
      items: [
        { label: 'Jarak dari Pintu', value: '1,5 Meter' },
        { label: 'Fungsi Utama', value: 'Kalibrasi Pupil & AC' },
        { label: 'Penjualan Barang Penting', value: '0% (Dilarang)' },
        { label: 'Status Pengunjung', value: 'Mata Melambat', isBold: true },
      ],
    },
    text: 'Coba lu perhatiin pas baru pertama kali melangkah masuk ngelewatin pintu otomatis. Area satu sampai dua meter pertama itu selalu dibiarkan lapang dan bersih dari barang-barang penting. Ini disebut Decompression Zone.',
    imageFile: 'scene-03-decompression-zone.jpg',
  },
  {
    shot: 3,
    sentenceIdx: 6,
    id: 's6',
    actTitle: 'BABAK 2: TRANSISI REFLEKS MATA',
    topKeyword: 'ADAPTASI CAHAYA & SUHU AC',
    radarZone: 'FOYER PINTU GESER',
    text: 'Tujuannya sederhana: mata lu butuh waktu beberapa detik buat beradaptasi dari teriknya matahari jalanan ke lampu toko, sambil kulit lu dimanjakan oleh hembusan AC dingin. Begitu ritme jalan lu melambat, jebakan sebenarnya baru dimulai.',
    imageFile: 'scene-03-decompression-zone.jpg',
  },

  // SHOT 4: ANCHOR PRODUCTS & ALUR BELOK KANAN (Sentences 7 & 8)
  {
    shot: 4,
    sentenceIdx: 7,
    id: 's7',
    actTitle: 'BABAK 2: ANCHOR PRODUCTS',
    topKeyword: 'KENAPA AIR SELALU DI BELAKANG?',
    radarZone: 'SUDUT KULKAS BELAKANG',
    hudCard: {
      title: 'LOGIKA ANCHOR PRODUCTS',
      items: [
        { label: 'Produk Jangkar', value: 'Air Mineral & Susu' },
        { label: 'Posisi Kulkas', value: 'Ujung Paling Belakang' },
        { label: 'Jarak Tempuh Wajib', value: '15 - 25 Meter' },
        { label: 'Paparan Promo Rak', value: '100% Maksimal', isBold: true },
      ],
    },
    text: 'Pernah mikir nggak, kenapa kulkas air mineral dingin dan susu segar selalu ditaruh di pojok paling belakang toko? Kenapa nggak ditaruh di sebelah pintu kasir biar praktis?',
    imageFile: 'scene-04-anchor-products-refrigerator.jpg',
  },
  {
    shot: 4,
    sentenceIdx: 8,
    id: 's8',
    actTitle: 'BABAK 2: LABIRIN TRAFIK TOKO',
    topKeyword: 'POLA LAWAN ARAH JARUM JAM',
    radarZone: 'LORONG UTAMA PRODUK',
    text: 'Dalam dunia ritel, barang-barang pokok yang pasti dicari orang disebut Anchor Products. Toko sengaja naruh produk ini di titik paling jauh, supaya lu terpaksa menyusuri lorong labirin rak dan terpapar puluhan godaan promo diskon.',
    imageFile: 'scene-04-anchor-products-refrigerator.jpg',
  },

  // SHOT 5: EYE-LEVEL IS BUY-LEVEL & LISTING FEE (Sentences 9 & 10)
  {
    shot: 5,
    sentenceIdx: 9,
    id: 's9',
    actTitle: 'BABAK 3: EYE-LEVEL IS BUY-LEVEL',
    topKeyword: 'TANAH EMAS RAK 140 CM',
    radarZone: 'RAK TENGAH DEWASA',
    hudCard: {
      title: 'TARIF SEWA RAK (LISTING FEE)',
      items: [
        { label: 'Tinggi Rak Emas', value: '120 - 150 cm' },
        { label: 'Biaya Sewa / SKU', value: 'Puluhan Juta / Bln' },
        { label: 'Margin Brand Besar', value: 'Tinggi & Premium' },
        { label: 'Peluang Terjual', value: '3x Lebih Cepat', isBold: true },
      ],
    },
    text: 'Sekarang perhatiin susunan raknya. Ada aturan keramat di dunia ritel: Eye-Level is Buy-Level! Rak dengan ketinggian antara seratus dua puluh sampai seratus lima puluh sentimeter itu adalah tanah emas paling mahal.',
    imageFile: 'scene-05-eye-level-shelf-war.jpg',
  },
  {
    shot: 5,
    sentenceIdx: 10,
    id: 's10',
    actTitle: 'BABAK 3: PERANG SEWA LISTING FEE',
    topKeyword: 'PERANG BRAND KORPORAT',
    radarZone: 'RAK GONDOLA EMAS',
    text: 'Brand korporat raksasa rela membayar biaya sewa rak gila-gilaan bernama Listing Fee sampai puluhan juta rupiah per produk hanya agar barang mereka sejajar tepat dengan garis pandang mata orang dewasa saat berdiri.',
    imageFile: 'scene-05-eye-level-shelf-war.jpg',
  },

  // SHOT 6: RAK KETINGGIAN ANAK & BARANG MURAH TERSEMBUNYI (Sentences 11 & 12)
  {
    shot: 6,
    sentenceIdx: 11,
    id: 's11',
    actTitle: 'BABAK 3: MANIPULASI PANDANGAN ANAK',
    topKeyword: 'RAK RENDAH 70 CM',
    radarZone: 'RAK BAWAH ANAK-ANAK',
    hudCard: {
      title: 'TAKTIK TARGETING KELUARGA',
      items: [
        { label: 'Target Tinggi', value: '60 - 80 cm' },
        { label: 'Isi Produk', value: 'Sereal & Cokelat Lucu' },
        { label: 'Desain Kemasan', value: 'Mata Karakter Nunduk' },
        { label: 'Efek Psikologis', value: 'Anak Merengek Minta', isBold: true },
      ],
    },
    text: 'Terus kenapa sereal gambar kartun warna-warni, biskuit lucu, dan mainan selalu ditaruh di rak bawah setinggi enam puluh sentimeter? Karena itu sejajar tepat dengan tinggi mata anak kecil saat digandeng orang tuanya!',
    imageFile: 'scene-06-kids-shelf-low-angle.jpg',
  },
  {
    shot: 6,
    sentenceIdx: 12,
    id: 's12',
    actTitle: 'BABAK 3: BARANG HEMAT DISEMBUNYIKAN',
    topKeyword: 'BARANG EKONOMIS DI ATAS/BAWAH',
    radarZone: 'SUDUT PALING DASAR',
    text: 'Sebaliknya, produk ukuran ekonomis atau merek alternatif yang harganya jauh lebih murah sengaja ditaruh di rak paling bawah atau paling atas, memaksa lu harus jongkok atau jinjit kalau beneran mau berhemat.',
    imageFile: 'scene-06-kids-shelf-low-angle.jpg',
  },

  // SHOT 7: MANIPULASI SENSORIK & PENCAHAYAAN (Sentences 13 & 14)
  {
    shot: 7,
    sentenceIdx: 13,
    id: 's13',
    actTitle: 'BABAK 4: MANIPULASI SENSORIK',
    topKeyword: 'SUHU & LAMPU KHUSUS',
    radarZone: 'LORONG UTAMA PRODUK',
    hudCard: {
      title: 'SENSORIK & AMBIENCE TOKO',
      items: [
        { label: 'Lampu Lorong', value: 'Cool White (Fokus/Alert)' },
        { label: 'Lampu Roti & Buah', value: 'Warm Golden (Segar)' },
        { label: 'Aroma Toko', value: 'Wangi Kopi & Pastry' },
        { label: 'Pengaruh Otak', value: 'Merangsang Lapar', isBold: true },
      ],
    },
    text: 'Bukan cuma mata yang dimanipulasi, semua indera sensorik lu ikut diserang. Di area roti dan buah, lampunya dibuat berwarna kuning hangat supaya makanannya kelihatan matang dan menggiurkan selera.',
    imageFile: 'scene-07-fluorescent-lighting-hallway.jpg',
  },
  {
    shot: 7,
    sentenceIdx: 14,
    id: 's14',
    actTitle: 'BABAK 4: ILUSI KESEGARAN',
    topKeyword: 'AROMA KOPI & MUSIK TEMPO',
    radarZone: 'AREA MAKANAN SIAP SAJI',
    text: 'Sementara di lorong belanja, lampunya sengaja dibuat putih terang benderang dengan suhu dingin agar otak lu tetap terjaga. Ditambah aroma wangi kopi atau roti panggang yang diam-diam memicu rasa lapar di kepala lu.',
    imageFile: 'scene-07-fluorescent-lighting-hallway.jpg',
  },

  // SHOT 8: ANTREAN KASIR & DECISION FATIGUE (Sentences 15 & 16)
  {
    shot: 8,
    sentenceIdx: 15,
    id: 's15',
    actTitle: 'BABAK 4: JEBAKAN ANTREAN KASIR',
    topKeyword: 'TITIK LEMAH TERAKHIR',
    radarZone: 'ANTREAN KASIR UTAMA',
    hudCard: {
      title: 'ANATOMI KASIR (POINT OF SALE)',
      items: [
        { label: 'Kondisi Otak', value: 'Decision Fatigue' },
        { label: 'Barang Umpan', value: 'Permen, Baterai, Cokelat' },
        { label: 'Taktik Kasir', value: 'Tebus Murah Tambah 5K' },
        { label: 'Konversi Pembelian', value: '+35% Impulsif', isBold: true },
      ],
    },
    text: 'Dan jebakan terakhir yang paling mematikan ada di meja kasir. Pas lu berdiri mengantre, otak lu udah lelah mengambil ratusan keputusan memilih barang. Dalam sains psikologi, kondisi ini disebut Decision Fatigue.',
    imageFile: 'scene-08-cashier-queue-trap.jpg',
  },
  {
    shot: 8,
    sentenceIdx: 16,
    id: 's16',
    actTitle: 'BABAK 4: IMPULSE BUYING FINAL',
    topKeyword: 'PROMO TEBUS MURAH',
    radarZone: 'MEJA SCANNER KASIR',
    text: 'Di momen daya tahan mental lu melemah inilah, rak kasir menyodorkan permen kecil, cokelat batangan, baterai, dan kasir menawarkan: Mau sekalian tebus murah minyak gorengnya, kak? Tanpa sadar, keranjang lu bertambah lagi!',
    imageFile: 'scene-08-cashier-queue-trap.jpg',
  },

  // SHOT 9: CARA BELANJA BIJAK (Sentences 17 & 18)
  {
    shot: 9,
    sentenceIdx: 17,
    id: 's17',
    actTitle: 'BABAK 5: STRATEGI LAWAN GRUEN EFFECT',
    topKeyword: '3 ATURAN EMAS BELANJA',
    radarZone: 'BLUEPRINT PERTAHANAN DOMPET',
    hudCard: {
      title: '3 ATURAN EMAS BELANJA BIJAK',
      items: [
        { label: 'Aturan 1', value: 'Tulis Catatan Belanja Tegas' },
        { label: 'Aturan 2', value: 'Bawa Uang Pas / Batasi Saldo' },
        { label: 'Aturan 3', value: 'Langsung Menuju Target' },
        { label: 'Hasil Nyata', value: 'Hemat Rp 500K / Bulan', isBold: true },
      ],
    },
    text: 'Terus gimana caranya supaya dompet kita nggak gampang bocor halus tiap kali mampir ke minimarket? Ada tiga aturan emas yang wajib lu terapin mulai hari ini.',
    imageFile: 'scene-09-three-golden-rules.jpg',
  },
  {
    shot: 9,
    sentenceIdx: 18,
    id: 's18',
    actTitle: 'BABAK 5: PERTAHANAN FINANSIAL',
    topKeyword: 'JALAN LURUS MENUJU TARGET',
    radarZone: 'PINTU MASUK STRATEGIS',
    text: 'Pertama, selalu tulis daftar belanjaan sebelum masuk dan patuhi tanpa kompromi. Kedua, batasi saldo e-wallet lu. Dan ketiga, jalan lurus langsung ke rak tujuan tanpa pernah noleh ke kiri kanan lorong diskon!',
    imageFile: 'scene-09-three-golden-rules.jpg',
  },

  // SHOT 10: KESIMPULAN & OUTRO INTERAKTIF (Sentences 19 & 20)
  {
    shot: 10,
    sentenceIdx: 19,
    id: 's19',
    actTitle: 'BABAK 5: KESIMPULAN PERSPEKTIF',
    topKeyword: 'SENI SAINS BISNIS MODERN',
    radarZone: 'PINTU KELUAR MINIMARKET',
    hudCard: {
      title: 'KESIMPULAN ORANG DALAM',
      items: [
        { label: 'Perspektif Bisnis', value: 'Sains & Seni Ritel Brilian' },
        { label: 'Perspektif Konsumen', value: 'Wajib Sadar & Kritis' },
        { label: 'Nilai Edukasi', value: 'Kuasai Psikologi Uang' },
        { label: 'Status Dompet', value: 'Aman & Terkendali', isBold: true },
      ],
    },
    text: 'Ingat ya bro, minimarket itu bukan tempat jahat. Ini adalah keajaiban sains bisnis dan arsitektur pemasaran modern yang sangat jenius dan layak kita pelajari cara kerjanya.',
    imageFile: 'scene-10-confident-exit-outro.jpg',
  },
  {
    shot: 10,
    sentenceIdx: 20,
    id: 's20',
    actTitle: 'BABAK 5: INTERAKSI KOMENTAR',
    topKeyword: 'BARANG KHILAF FAVORIT LU?',
    radarZone: 'PARKIRAN MINIMARKET',
    text: 'Sekarang gua mau tanya ke lu semua: barang apa yang paling sering bikin lu khilaf tanpa rencana tiap kali masuk ke minimarket? Tulis cerita pengalaman lu di kolom komentar di bawah!',
    imageFile: 'scene-10-confident-exit-outro.jpg',
  },
];

// Synthesize Voiceover with Gemini TTS "Puck" & Warm Podcast EQ
async function synthesizeSentence(
  sentence: NarrativeSentence
): Promise<{ wavPath: string; durationSec: number }> {
  const wavPath = path.join(AUDIO_DIR, `puck-sentence-${sentence.sentenceIdx}.wav`);

  if (fs.existsSync(wavPath) && fs.statSync(wavPath).size > 10000) {
    const dur = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      wavPath,
    ]).toString().trim();
    console.log(`   [Puck VO ${sentence.sentenceIdx}/20] ✅ Cache (${dur}s): ${path.basename(wavPath)}`);
    return { wavPath, durationSec: parseFloat(dur) || 8.0 };
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY belum diset di .env.local!');

  console.log(`   [Puck VO ${sentence.sentenceIdx}/20] 🎙️ Sintesis Gemini TTS Puck: "${sentence.text.slice(0, 40)}..."`);
  const models = [
    'gemini-3.8-flash-tts',
    'gemini-3.8-flash-lite-tts',
    'gemini-3.1-flash-tts-preview',
    'gemini-2.5-flash-preview-tts',
  ];

  let rawPcm: Buffer | undefined;
  for (let attempt = 0; attempt < 3; attempt++) {
    for (const model of models) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: sentence.text }] }],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Puck' },
                  },
                },
              },
            }),
          }
        );

        if (!res.ok) {
          const errTxt = await res.text().catch(() => '');
          if (res.status === 429) {
            console.log(`   ⏳ Rate limit pada ${model}, menunggu 2.5s...`);
            await new Promise((r) => setTimeout(r, 2500));
          }
          continue;
        }

        const data = await res.json();
        const audioPart = data.candidates?.[0]?.content?.parts?.find(
          (p: any) => p.inlineData && p.inlineData.mimeType?.includes('audio')
        );
        if (audioPart) {
          rawPcm = Buffer.from(audioPart.inlineData.data, 'base64');
          break;
        }
      } catch (err: any) {
        console.warn(`   ⚠️ Model ${model} error: ${err.message}`);
      }
    }
    if (rawPcm) break;
    console.log(`   🔁 Percobaan ulang ke-${attempt + 1} untuk kalimat ${sentence.sentenceIdx}...`);
    await new Promise((r) => setTimeout(r, 2000));
  }

  if (!rawPcm) {
    throw new Error(`Gagal sintesis audio Puck untuk kalimat ${sentence.sentenceIdx}`);
  }

  const tempPcm = path.join(AUDIO_DIR, `.temp-puck-${sentence.sentenceIdx}.pcm`);
  fs.writeFileSync(tempPcm, rawPcm);

  try {
    // Warm Podcast EQ + Zero-Crossing Micro-Fade (De-Clicker): Crisp highs, clean body, warm presence without clicks
    execFileSync(ffmpeg, [
      '-y',
      '-f', 's16le',
      '-ar', '24000',
      '-ac', '1',
      '-i', tempPcm,
      '-af',
      'volume=0.92,equalizer=f=180:width_type=o:width=1.5:g=2.0,equalizer=f=3200:width_type=o:width=1.2:g=1.2,highpass=f=65,lowpass=f=9500,afade=t=in:ss=0:d=0.020:curve=hsin',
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
    console.log(`   [Puck VO ${sentence.sentenceIdx}/20] ✅ Selesai (${durSec.toFixed(2)}s)`);
    return { wavPath, durationSec: durSec };
  } finally {
    if (fs.existsSync(tempPcm)) fs.unlinkSync(tempPcm);
  }
}

// Track 2: Concurrent Voiceover Synthesis (20 Sentences) & Mixing with Smooth Jazz BGM
export async function runAudioTrack(): Promise<{
  sentenceTimings: Array<{
    shot: number;
    sentenceIdx: number;
    id: string;
    text: string;
    topKeyword: string;
    radarZone: string;
    hudCard?: any;
    imageFile: string;
    wavPath: string;
    durationSec: number;
    start: number;
    end: number;
  }>;
  totalDuration: number;
  masterAudioPath: string;
}> {
  console.log('\n========================================================================');
  console.log('🎙️ [Track 2 - Audio] Mensintesis 20 Kalimat Puck (Juragan POV Intonasi)...');
  console.log('========================================================================');

  // Synthesize sequentially with gentle pause to prevent rate-limits
  const sentenceResults: Array<{ wavPath: string; durationSec: number }> = [];
  for (const s of SENTENCES) {
    const res = await synthesizeSentence(s);
    sentenceResults.push(res);
    await new Promise((r) => setTimeout(r, 400));
  }

  const sentenceTimings: Array<{
    shot: number;
    sentenceIdx: number;
    id: string;
    text: string;
    topKeyword: string;
    radarZone: string;
    hudCard?: any;
    imageFile: string;
    wavPath: string;
    durationSec: number;
    start: number;
    end: number;
  }> = [];

  let currentCursor = 0.12;

  for (let i = 0; i < SENTENCES.length; i++) {
    const s = SENTENCES[i];
    const res = sentenceResults[i];
    const start = Number(currentCursor.toFixed(2));
    const end = Number((currentCursor + res.durationSec).toFixed(2));
    sentenceTimings.push({
      shot: s.shot,
      sentenceIdx: s.sentenceIdx,
      id: s.id,
      text: s.text,
      topKeyword: s.topKeyword,
      radarZone: s.radarZone,
      hudCard: s.hudCard,
      imageFile: s.imageFile,
      wavPath: res.wavPath,
      durationSec: res.durationSec,
      start,
      end,
    });
    // 350ms breathing pause between sentences
    currentCursor = end + 0.35;
  }

  const totalDuration = Number(currentCursor.toFixed(2));

  // Generate silence spacers
  const introSilenceWav = path.join(AUDIO_DIR, 'intro-silence.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.12', introSilenceWav]);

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

  const concatTxt = path.join(AUDIO_DIR, 'concat_sentences.txt');
  fs.writeFileSync(concatTxt, concatList.join('\n'));

  const cleanVoPath = path.join(AUDIO_DIR, 'clean-vo.mp3');
  execFileSync(ffmpeg, [
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', concatTxt,
    '-c:a', 'libmp3lame',
    '-q:a', '2',
    cleanVoPath,
  ]);

  // Mix with Smooth Jazz BGM (-22 dB ducked)
  const bgmPath = path.join(PUBLIC_DIR, 'bgm-smooth-jazz.mp3');
  const masterAudioPath = path.join(PUBLIC_DIR, 'master-audio.mp3');

  if (fs.existsSync(bgmPath)) {
    console.log('🎵 [Mixing] Menyatukan Voiceover Puck + Smooth Jazz BGM (-22 dB ducked)...');
    execFileSync(ffmpeg, [
      '-y',
      '-i', cleanVoPath,
      '-stream_loop', '-1',
      '-i', bgmPath,
      '-filter_complex',
      `[1:a]volume=0.08,atrim=0:${totalDuration}[bgm];[0:a]volume=1.0[vo];[vo][bgm]amix=inputs=2:duration=first:dropout_transition=2,volume=1.15[out]`,
      '-map', '[out]',
      '-c:a', 'libmp3lame',
      '-b:a', '192k',
      masterAudioPath,
    ]);
  } else {
    fs.copyFileSync(cleanVoPath, masterAudioPath);
  }

  // Glitch Scan
  console.log('🔍 [Glitch Scan] Memeriksa sampel audio untuk 0 glitches...');
  const testWav = path.join(AUDIO_DIR, '.test-mono.wav');
  execFileSync(ffmpeg, ['-y', '-i', masterAudioPath, '-ar', '48000', '-ac', '1', testWav]);
  const audioBuffer = fs.readFileSync(testWav);
  let glitchCount = 0;
  for (let i = 44; i < audioBuffer.length - 2; i += 2) {
    const s1 = audioBuffer.readInt16LE(i);
    const s2 = audioBuffer.readInt16LE(i + 2);
    if (Math.abs(s2 - s1) > 20000) {
      glitchCount++;
    }
  }
  if (fs.existsSync(testWav)) fs.unlinkSync(testWav);

  console.log(`✅ [Audio Result] Durasi: ${totalDuration}s (~${(totalDuration / 60).toFixed(1)} menit), Glitch: ${glitchCount}`);

  return { sentenceTimings, totalDuration, masterAudioPath };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runAudioTrack().catch((err) => {
    console.error('Audio pipeline failed:', err);
    process.exit(1);
  });
}
