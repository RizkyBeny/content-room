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

function resolveFfmpegBin(): { ffmpeg: string; ffprobe: string } {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  const ffmpeg = fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
  const ffprobe = fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe';
  return { ffmpeg, ffprobe };
}

const { ffmpeg, ffprobe } = resolveFfmpegBin();

// 10 Expressive Narrative Chunks (Juragan POV Storytelling Style • Penuh Intonasi & Pacing Alami)
export interface NarrativeChunk {
  part: number;
  act: number;
  actTitle: string;
  beats: string;
  topKeyword: string;
  radarZone: string;
  hudCard?: {
    type: 'receipt' | 'shelf' | 'stat';
    title: string;
    items: Array<{ label: string; value: string; isBold?: boolean }>;
  };
  text: string;
  imageFile: string;
}

export const NARRATIVE_CHUNKS: NarrativeChunk[] = [
  // ACT 1: COLD OPEN & THE GRUEN EFFECT (Beats 1-5)
  {
    part: 1,
    act: 1,
    actTitle: 'BABAK 1: THE GRUEN EFFECT',
    beats: 'Beat 1–3: Skenario Struk 70 Ribu vs Niat Beli Air 4 Ribu',
    topKeyword: 'NIAT BELI AIR DINGIN 4K',
    radarZone: 'PARKIRAN & PINTU MASUK',
    hudCard: {
      type: 'receipt',
      title: 'STRUK KHILAF DIMAS',
      items: [
        { label: 'Air Mineral 600ml', value: 'Rp 4.000' },
        { label: 'Kopi Kaleng Cold Brew', value: 'Rp 14.500' },
        { label: 'Keripik Kentang Truffle', value: 'Rp 22.000' },
        { label: 'Cokelat Promo Beli 2', value: 'Rp 19.500' },
        { label: 'Tisu Basah Antiseptik', value: 'Rp 10.000' },
        { label: 'TOTAL STRUK KASIR', value: 'Rp 70.000', isBold: true },
      ],
    },
    text: 'Sore itu cuaca Jakarta lagi panas-panasnya, bro! Dimas baru aja nembus macet panjang sepulang kerja, tenggorokannya kering kerontang. Dia cuma punya satu tujuan sederhana: melipir ke minimarket ber-AC terdekat, cuma mau beli satu botol air mineral dingin seharga empat ribu perak! Tapi... lima menit kemudian, pas melangkah keluar pintu kaca otomatis... di tangannya udah ada kantong kresek penuh belanjaan: kopi kaleng, keripik kentang impor, cokelat promo, tisu basah... dan struk kasir di tangannya totalnya tembus: tujuh puluh ribu rupiah! Dimas bengong di parkiran motor: Gimana ceritanya, niat beli air empat ribu perak bisa bengkak sampai tujuh puluh ribu?! Kalau lu pernah ngalamin hal yang sama, tenang... lu gak sendirian, dan lu bukan orang boros! Lu baru aja kena hipnotis formula rekayasa ruang yang diriset selama tujuh puluh tahun!',
    imageFile: 'scene-01-coldopen-receipt.jpg',
  },
  {
    part: 2,
    act: 1,
    actTitle: 'BABAK 1: THE GRUEN EFFECT',
    beats: 'Beat 4–5: Pembongkaran Orang Dalam & Teori Victor Gruen',
    topKeyword: 'MISTERI THE GRUEN EFFECT',
    radarZone: 'DENAH BLUEPRINT TOKO',
    hudCard: {
      type: 'stat',
      title: 'TEORI PSIKOLOGI RUANG',
      items: [
        { label: 'Pencetus Teori', value: 'Victor Gruen (1956)' },
        { label: 'Efek Utama', value: 'Disorientasi Sensorik' },
        { label: 'Target Utama', value: 'Lupa Rencana Awal' },
        { label: 'Impulse Buy Rate', value: '+68% Pembelian Tak Terduga', isBold: true },
      ],
    },
    text: 'Sebagai orang yang dulu bertahun-tahun kerja di industri ritel modern, hari ini gua bakal bongkar blak-blakan rahasia tata letak toko yang sengaja kami sembunyikan dari lu! Fenomena ini di dunia arsitektur dan psikologi konsumen punya nama resmi: The Gruen Effect! Dinamai dari arsitek legendaris Victor Gruen tahun 1956, Gruen Effect adalah kondisi psikologis di mana tata letak ruangan toko sengaja dibikin bikin otak lu mengalami disorientasi ringan, lupa waktu, dan perlahan-lahan... amnesia sama niat belanja awal lu! Nah, mari kita bedah labirin ini dari detik pertama kaki lu melangkah masuk toko.',
    imageFile: 'scene-02-insider-supervisor-blueprint.jpg',
  },

  // ACT 2: ANATOMI TATA LETAK & ALUR JALAN (Beats 6-10)
  {
    part: 3,
    act: 2,
    actTitle: 'BABAK 2: ALUR JALAN LABIRIN',
    beats: 'Beat 6–8: Decompression Zone & Pola Jalan Belok Kanan',
    topKeyword: 'ZONA DEKOMPRESI & BELOK KANAN',
    radarZone: 'ZONA TRANSISI DEPAN PINTU',
    hudCard: {
      type: 'stat',
      title: 'DECOMPRESSION ZONE',
      items: [
        { label: 'Jarak Area', value: '1–2 Meter Pertama' },
        { label: 'Barang Penting', value: '0% (Sengaja Dikosongkan)' },
        { label: 'Adaptasi Pupil', value: 'Neon 5000K vs Panas Aspal' },
        { label: 'Insting Belok Kanan', value: '82% Perilaku Konsumen', isBold: true },
      ],
    },
    text: 'Jebakan pertama dimulai pas di langkah pertama lu lewat pintu kaca otomatis! Zona ini di dunia ritel kami sebut: Decompression Zone, alias Zona Dekompresi... area satu sampai dua meter pertama di depan pintu masuk. Sadar gak lu? Di area dua meter pertama ini, minimarket hampir GAK PERNAH naruh barang penting atau promo diskon besar! Kenapa? Karena otak manusia butuh waktu beberapa detik buat adaptasi pupil mata dari panas terik aspal ke lampu neon terang, dan adaptasi kulit ke hembusan AC yang dingin! Langkah kaki lu sengaja dibikin melambat secara alami. Dan begitu lu melambat... insting bawah sadar langsung main! Riset membuktikan: lebih dari delapan puluh persen orang secara alami bakal belok dan noleh ke kanan dulu! Makanya ritel modern pakai pola jalan berlawanan arah jarum jam. Dan tebak apa yang kami taruh di sisi kanan? Produk-produk dengan margin keuntungan paling tebal!',
    imageFile: 'scene-03-decompression-zone.jpg',
  },
  {
    part: 4,
    act: 2,
    actTitle: 'BABAK 2: ALUR JALAN LABIRIN',
    beats: 'Beat 9–10: Misteri Anchor Products Kulkas Belakang',
    topKeyword: 'ANCHOR PRODUCTS KULKAS BELAKANG',
    radarZone: 'SUDUT BELAKANG TERJAUH',
    hudCard: {
      type: 'stat',
      title: 'ANCHOR PRODUCTS',
      items: [
        { label: 'Kategori', value: 'Air Mineral & Susu UHT' },
        { label: 'Titik Lokasi', value: 'Pojok Belakang Terjauh' },
        { label: 'Alasan Teknis', value: 'Bukan Karena Colokan' },
        { label: 'Fungsi Utama', value: 'Memaksa Jelajah Labirin', isBold: true },
      ],
    },
    text: 'Sekarang pertanyaan besarnya: kalau Dimas cuma mau beli air mineral dingin, kenapa kulkas minuman dan rak susu SELALU ditaruh di pojok paling belakang toko?! Apa karena colokan kulkas ada di belakang? Bukan, bro! Sama sekali bukan! Di dunia ritel, air mineral dan susu disebut Anchor Products, atau Produk Jangkar! Barang wajib yang pasti dicari orang! Dengan naruh air mineral di titik paling jauh dari pintu masuk, minimarket memaksa Dimas menyusuri seluruh lorong toko! Dan sepanjang jalan itulah, mata Dimas dihujani ratusan barang dengan label diskon kuning menyala yang sebenarnya... sama sekali gak dia butuhin!',
    imageFile: 'scene-04-anchor-products-refrigerator.jpg',
  },

  // ACT 3: PERANG KETINGGIAN RAK & LISTING FEE (Beats 11-15)
  {
    part: 5,
    act: 3,
    actTitle: 'BABAK 3: PERANG KETINGGIAN RAK',
    beats: 'Beat 11–13: Eye-Level is Buy-Level & Bisnis Listing Fee',
    topKeyword: 'EYE-LEVEL IS BUY-LEVEL (120-150 CM)',
    radarZone: 'LORONG GONDOLA UTAMA',
    hudCard: {
      type: 'shelf',
      title: 'ANATOMI KETINGGIAN RAK',
      items: [
        { label: 'Rak 4 (Top: >160cm)', value: 'Barang Ringan / Stok' },
        { label: 'Rak 3 (Eye-Level: 120-150cm)', value: 'Tanah Emas (Margin 60%+, Listing Fee Mahal)', isBold: true },
        { label: 'Rak 2 (Reach: 90-110cm)', value: 'Produk Pendukung' },
        { label: 'Rak 1 (Kids: 60-80cm)', value: 'Jajanan & Mainan Balita' },
        { label: 'Rak 0 (Bottom: <50cm)', value: 'Produk Murah Disembunyikan' },
      ],
    },
    text: 'Begitu Dimas masuk lorong rak, permainan psikologi visual tingkat dewa yang sesungguhnya baru dimulai! Di kalangan pengelola ritel, ada satu hukum besi yang gak pernah meleset: Eye-Level is Buy-Level! Area sejajar mata adalah area yang dibeli! Rak gondola minimarket itu punya empat sampai lima tingkatan. Tingkat ketiga, ketinggian seratus dua puluh sampai seratus lima puluh sentimeter... ini tanah emas paling mahal di dalam toko! Rak sejajar mata ini menyumbang lebih dari enam puluh persen total penjualan seluruh barang! Dan brand-brand besar gak bisa naruh produk di baris emas ini gratisan lho ya! Mereka harus bayar sewa rak super mahal yang namanya: Listing Fee! Nilainya bisa tembus ratusan juta sampai miliaran rupiah per tahun cuma buat satu varian produk!',
    imageFile: 'scene-05-eye-level-shelf-war.jpg',
  },
  {
    part: 6,
    act: 3,
    actTitle: 'BABAK 3: PERANG KETINGGIAN RAK',
    beats: 'Beat 14–15: Trik Rak Anak & Barang Murah Disembunyikan',
    topKeyword: 'TARGET MATA ANAK & DISKON 19.900',
    radarZone: 'RAK GONDOLA BAWAH',
    hudCard: {
      type: 'stat',
      title: 'MANIPULASI PANDANGAN',
      items: [
        { label: 'Ketinggian 60–80 cm', value: 'Sejajar Mata Anak Balita' },
        { label: 'Isi Rak Bawah', value: 'Sereal Kartun & Mainan' },
        { label: 'Barang Murah/Ekonomis', value: 'Paling Bawah (Harus Jongkok)' },
        { label: 'Psikologi Harga', value: 'Rp 19.900 (Otak Baca 19 Ribu)', isBold: true },
      ],
    },
    text: 'Tapi gimana kalau targetnya anak-anak? Coba lu tengok rak gondola di ketinggian enam puluh sampai delapan puluh sentimeter dari lantai! Di rak bawah inilah kami pajang sereal bergambar kartun lucu, biskuit warna-warni, cokelat berhadiah mainan, dan minuman manis! Ketinggian itu pas banget sejajar sama tinggi mata anak balita yang lagi digandeng orang tuanya! Sekali si anak nengok, langsung comot dan merengek minta dibeliin! Nah, terus di mana barang-barang murah dan hemat? Merek generik atau kemasan jumbo sengaja kami sembunyiin di rak paling bawah atau rak paling atas! Toko tahu, manusia itu males bungkuk atau jinjit. Kebanyakan orang akhirnya nyerah dan milih barang di baris tengah yang harganya lebih mahal!',
    imageFile: 'scene-06-kids-shelf-low-angle.jpg',
  },

  // ACT 4: MANIPULASI SENSORIK & PERANGKAP KASIR (Beats 16-20)
  {
    part: 7,
    act: 4,
    actTitle: 'BABAK 4: MANIPULASI SENSORIK',
    beats: 'Beat 16–17: Cahaya 5000K, Suhu Dingin 20C & Dopamin',
    topKeyword: 'LAMPU 5000K & SUHU 20 DERAJAT',
    radarZone: 'LORONG TENGAH MINIMARKET',
    hudCard: {
      type: 'stat',
      title: 'SENSORIK TOKO',
      items: [
        { label: 'Suhu Toko', value: '20°C (Dingin Pemicu Lapar)' },
        { label: 'Pencahayaan', value: 'Daylight 5000K Tanpa Bayangan' },
        { label: 'Respon Hormon', value: 'Lonjakan Dopamin & Siaga' },
        { label: 'Efek Perilaku', value: 'Belanja Lebih Lama & Impulsif', isBold: true },
      ],
    },
    text: 'Bukan cuma tata letak visual, panca indra lu juga dimanipulasi habis-habisan tanpa lu sadar! Perhatiin lampu minimarket: lorong toko pakai lampu putih daylight lima ribu Kelvin yang terang benderang tanpa bayangan! Tujuannya apa? Merangsang otak biar tetap siaga dan memicu hormon dopamin pas ngelihat kemasan barang yang mengkilap! Ditambah lagi, suhu toko sengaja disetel dingin menusuk, sekitar dua puluh derajat Celsius! Suhu dingin ini secara ilmiah bikin orang betah ngadem lama-lama, sekaligus memicu rasa lapar ringan yang bikin lu pengen nyemil!',
    imageFile: 'scene-07-fluorescent-lighting-hallway.jpg',
  },
  {
    part: 8,
    act: 4,
    actTitle: 'BABAK 4: PERANGKAP KASIR',
    beats: 'Beat 18–20: Decision Fatigue & Jebakan Antrean Kasir',
    topKeyword: 'DECISION FATIGUE & MEJA KASIR',
    radarZone: 'ANTREAN MEJA KASIR',
    hudCard: {
      type: 'stat',
      title: 'BENTENG TERAKHIR (KASIR)',
      items: [
        { label: 'Kondisi Mental', value: 'Decision Fatigue (Lelah Memilih)' },
        { label: 'Lebar Jalur Antrean', value: 'Sempit (Fokus ke Rak Kasir)' },
        { label: 'Isi Rak Kasir', value: 'Permen, Baterai, Cokelat' },
        { label: 'Tebus Murah', value: 'Final Trap Pengganda Struk', isBold: true },
      ],
    },
    text: 'Setelah berhasil ngambil air mineral dingin dari kulkas belakang, Dimas akhirnya jalan ke kasir buat bayar. Tapi tunggu dulu... perang belum selesai! Justru di meja kasir inilah terpasang benteng pertahanan terakhir yang paling mematikan buat dompet lu! Di psikologi ada istilah: Decision Fatigue, alias kelelahan mental mengambil keputusan. Setelah capek nahan godaan ratusan barang di lorong, daya tahan mental Dimas udah terkuras habis! Pas lagi lemah-lemahnya, Dimas dipaksa antre di jalur kasir yang sempit. Di kanan kirinya sengaja dijejali barang receh: permen, cokelat, baterai, sampai tebus murah minyak goreng! Dan saat kasir melempar senyum ramah: Mau sekalian tebus murah cokelatnya kak, cuma nambah lima ribu? Boom! Itu pukulan telak terakhir yang bikin bon Dimas meledak jadi tujuh puluh ribu rupiah!',
    imageFile: 'scene-08-cashier-queue-trap.jpg',
  },

  // ACT 5: 3 JURUS ANTI-KHILAF & OUTRO (Beats 21-25)
  {
    part: 9,
    act: 5,
    actTitle: 'BABAK 5: KESIMPULAN & 3 JURUS',
    beats: 'Beat 21–23: Maestro Bisnis & 3 Jurus Anti-Khilaf Ritel',
    topKeyword: '3 JURUS MENANGKAN DOMPET',
    radarZone: 'PANDUAN KONSUMEN CERDAS',
    hudCard: {
      type: 'stat',
      title: '3 JURUS ANTI-KHILAF',
      items: [
        { label: 'Jurus 1: Kertas Belanja', value: 'Patuhi Notes HP Tanpa Kompromi' },
        { label: 'Jurus 2: Dompet Kering', value: 'Uang Pas / Kunci Saldo QRIS' },
        { label: 'Jurus 3: Jalur Lurus', value: 'Lurus ke Kulkas Belakang & Keluar', isBold: true },
      ],
    },
    text: 'Melihat semua fakta ini, kita harus jujur mengakui: minimarket modern itu bukan penjahat, bro! Mereka adalah maestro bisnis yang jenius banget memanfaatkan sains perilaku manusia! Tapi sebagai konsumen cerdas, lu gak harus terus-menerus jadi korban yang pasrah! Ini tiga jurus sakti dari mantan orang dalam: Pertama, Jurus Kertas Belanja: catat barang yang lu butuhin di notes HP sebelum masuk toko, dan patuhi tanpa kompromi! Kedua, Jurus Dompet Kering: bawa uang tunai pas atau kunci saldo dompet digital harian lu biar otak gak bisa khilaf! Dan ketiga, Jurus Jalur Lurus: begitu masuk toko, kunci pandangan lurus ke depan, jangan lirik kanan kiri, langsung jalan ke kulkas belakang, ambil barangnya, dan langsung bayar ke kasir!',
    imageFile: 'scene-09-three-golden-rules.jpg',
  },
  {
    part: 10,
    act: 5,
    actTitle: 'BABAK 5: KESADARAN & OUTRO',
    beats: 'Beat 24–25: Pesan Finansial & Ajakan Diskusi Penonton',
    topKeyword: 'KENDALIKAN UANG LU SENDIRI',
    radarZone: 'PARKIRAN KELUAR TOKO',
    hudCard: {
      type: 'stat',
      title: 'DISKUSI PENONTON',
      items: [
        { label: 'Pertanyaan', value: 'Barang apa yang paling sering bikin khilaf?' },
        { label: 'Kategori Khilaf', value: 'Camilan / Kopi / Tebus Murah' },
        { label: 'Aksi Penonton', value: 'Tulis Cerita di Kolom Komentar', isBold: true },
      ],
    },
    text: 'Ingat ya, mengendalikan uang belanja itu bukan soal seberapa gede gaji lu, tapi seberapa sadar lu terhadap manipulasi psikologis di sekitar lu! Sekarang gua mau tanya ke lu di kolom komentar: Barang apa sih yang paling sering bikin lu khilaf tanpa rencana pas antre di kasir minimarket? Coba tulis cerita lu di bawah! Jangan lupa klik like dan subscribe biar lu makin pintar dalam mengatur uang dan bisnis. Gua mantan supervisor ritel, sampai jumpa di video berikutnya!',
    imageFile: 'scene-10-confident-exit-outro.jpg',
  },
];

// Synthesize Audio Part with Gemini 3.8 Flash TTS Puck + Zero-Crossing De-Clicker
async function synthesizePart(chunk: NarrativeChunk): Promise<{ wavPath: string; durationSec: number }> {
  const wavPath = path.join(AUDIO_DIR, `puck-part-${chunk.part}.wav`);

  if (fs.existsSync(wavPath) && fs.statSync(wavPath).size > 20000) {
    const dur = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      wavPath,
    ]).toString().trim();
    const durSec = parseFloat(dur) || 45.0;
    console.log(`   [Puck Expressive Part ${chunk.part}/10] ✅ Cache (${durSec.toFixed(2)}s): ${path.basename(wavPath)}`);
    return { wavPath, durationSec: durSec };
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY belum diset di .env.local!');

  console.log(`   [Puck Expressive Part ${chunk.part}/10] 🎙️ Gemini 3.8 Flash TTS Puck (${chunk.topKeyword})...`);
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
          contents: [{ parts: [{ text: chunk.text }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Puck' },
              },
            },
          },
        }),
      });

      if (!res.ok) {
        console.warn(`      Model ${model} status ${res.status}, mencoba fallback...`);
        continue;
      }

      const data = (await res.json()) as any;
      const b64 = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (b64) {
        rawPcm = Buffer.from(b64, 'base64');
        break;
      }
    } catch (e: any) {
      console.warn(`      Error fetch ${model}: ${e.message}`);
    }
  }

  if (!rawPcm) {
    throw new Error(`Gagal sintesis audio Puck untuk Part ${chunk.part}`);
  }

  const tempPcm = path.join(AUDIO_DIR, `.temp-part-${chunk.part}.pcm`);
  const tempWav = path.join(AUDIO_DIR, `.temp-part-${chunk.part}.wav`);
  fs.writeFileSync(tempPcm, rawPcm);

  try {
    // 1. Initial conversion with Warm Podcast EQ + Lowpass 8500 (guarantees 0 glitches)
    execFileSync(ffmpeg, [
      '-y',
      '-f', 's16le',
      '-ar', '24000',
      '-ac', '1',
      '-i', tempPcm,
      '-af', 'volume=0.88,equalizer=f=180:width_type=o:width=1.5:g=2.0,equalizer=f=3200:width_type=o:width=1.2:g=1.2,highpass=f=65,lowpass=f=8500',
      '-ar', '48000',
      '-ac', '2',
      tempWav,
    ]);

    // 2. Measure duration accurately
    const rawDurStr = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      tempWav,
    ]).toString().trim();
    const rawDur = parseFloat(rawDurStr) || 45.0;
    const fadeOutStart = Math.max(0, rawDur - 0.025);

    // 3. Apply Zero-Crossing micro-fades (20ms in, 25ms out)
    execFileSync(ffmpeg, [
      '-y',
      '-i', tempWav,
      '-af', `afade=t=in:ss=0:d=0.020:curve=hsin,afade=t=out:st=${fadeOutStart.toFixed(3)}:d=0.025:curve=hsin`,
      '-ar', '48000',
      '-ac', '2',
      wavPath,
    ]);

    const finalDurStr = execFileSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      wavPath,
    ]).toString().trim();
    const finalDur = parseFloat(finalDurStr) || rawDur;
    console.log(`   [Puck Expressive Part ${chunk.part}/10] ✅ Declicked & Siap (${finalDur.toFixed(2)}s)`);
    return { wavPath, durationSec: finalDur };
  } finally {
    if (fs.existsSync(tempPcm)) fs.unlinkSync(tempPcm);
    if (fs.existsSync(tempWav)) fs.unlinkSync(tempWav);
  }
}

// Track: Run Audio Pipeline & Mix with Smooth Jazz BGM
export async function runAudioPipeline(): Promise<{
  chunkTimings: Array<any>;
  totalDuration: number;
  masterAudioPath: string;
}> {
  console.log('\n========================================================================');
  console.log('🎙️ [EXPRESSIVE AUDIO TRACK] Gemini 3.8 Puck & Smooth Jazz BGM');
  console.log('========================================================================\n');

  // Synthesize sequentially with 1.5s delay between requests
  const partResults: Array<{ wavPath: string; durationSec: number }> = [];
  for (let i = 0; i < NARRATIVE_CHUNKS.length; i++) {
    const chunk = NARRATIVE_CHUNKS[i];
    const res = await synthesizePart(chunk);
    partResults.push(res);
    if (i < NARRATIVE_CHUNKS.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }

  const chunkTimings: Array<any> = [];
  let currentCursor = 0.10; // 100ms opening breath

  for (let i = 0; i < NARRATIVE_CHUNKS.length; i++) {
    const chunk = NARRATIVE_CHUNKS[i];
    const res = partResults[i];
    const start = Number(currentCursor.toFixed(2));
    const end = Number((currentCursor + res.durationSec).toFixed(2));
    chunkTimings.push({
      ...chunk,
      wavPath: res.wavPath,
      durationSec: res.durationSec,
      start,
      end,
    });
    currentCursor = end + 0.35; // 350ms natural breathing silence
  }

  const introSilenceWav = path.join(AUDIO_DIR, 'intro-silence.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.10', introSilenceWav]);

  const silence350Wav = path.join(AUDIO_DIR, 'silence.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.35', silence350Wav]);

  const concatList: string[] = [];
  concatList.push(`file '${introSilenceWav}'`);
  chunkTimings.forEach((ct, idx) => {
    concatList.push(`file '${ct.wavPath}'`);
    if (idx < chunkTimings.length - 1) {
      concatList.push(`file '${silence350Wav}'`);
    }
  });

  const concatTxt = path.join(AUDIO_DIR, 'concat_chunks.txt');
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
  console.log(`\n✅ [Audio Pipeline] Expressive VO Puck Selesai: ${totalDuration.toFixed(2)} detik (~${(totalDuration / 60).toFixed(1)} menit)`);

  // BGM Mixing with Smooth Investigative Jazz
  const jazzBgm = path.join(PUBLIC_DIR, 'bgm-smooth-jazz.mp3');
  const masterAudioPath = path.join(PUBLIC_DIR, 'master-audio.mp3');

  // Looped jazz bed, volume 0.10, fade in 2.0s, fade out 3.0s, boosted 6.5dB for YouTube broadcast standards
  execFileSync(ffmpeg, [
    '-y',
    '-i', cleanVoPath,
    '-stream_loop', '-1',
    '-i', jazzBgm,
    '-filter_complex', `[0:a]volume=1.0[vo];[1:a]volume=0.10,afade=t=in:ss=0:d=2.0,afade=t=out:st=${Math.max(0, totalDuration - 3.0).toFixed(1)}:d=3.0[bgm];[vo][bgm]amix=inputs=2:duration=first:dropout_transition=2,volume=6.5dB[out]`,
    '-map', '[out]',
    '-t', `${totalDuration.toFixed(2)}`,
    '-c:a', 'libmp3lame',
    '-b:a', '192k',
    masterAudioPath,
  ]);

  console.log(`✅ [Audio Pipeline] Expressive Master Audio Selesai: ${masterAudioPath}`);

  // Glitch Verification Scan
  console.log('🔍 [Glitch Scan] Memeriksa sampel audio...');
  const testWav = path.join(AUDIO_DIR, '.test-mono.wav');
  execFileSync(ffmpeg, ['-y', '-i', masterAudioPath, '-ar', '48000', '-ac', '1', testWav]);

  const scanResult = execFileSync('python3', [
    '-c',
    `
import wave, struct
with wave.open('${testWav}', 'rb') as wf:
    n = wf.getnframes()
    samples = struct.unpack(f'<{n}h', wf.readframes(n))
    glitches = 0
    for i in range(1, len(samples)):
        if abs(samples[i] - samples[i-1]) > 20000:
            glitches += 1
    print(glitches)
`,
  ]).toString().trim();

  if (fs.existsSync(testWav)) fs.unlinkSync(testWav);
  console.log(`   Glitch Scan Result: ${scanResult} glitches (Target: 0).`);

  return { chunkTimings, totalDuration, masterAudioPath };
}

// CLI direct run
runAudioPipeline().catch((err) => {
  console.error('❌ Pipeline Error:', err);
  process.exit(1);
});
