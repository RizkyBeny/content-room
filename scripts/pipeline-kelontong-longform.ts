import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import dotenv from 'dotenv';
import dns from 'node:dns';

dns.setDefaultResultOrder('ipv4first');

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PROJECT_ID = 'minimarket-vs-warung-kelontong-longform';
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

export interface NarrativeSentence {
  shot: number; // 1 to 20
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
  // BABAK 1: THE COLD OPEN & PARADOKS LAPANGAN (Sentences 1 - 4)
  {
    shot: 1,
    sentenceIdx: 1,
    id: 's1',
    actTitle: 'BABAK 1: THE COLD OPEN',
    topKeyword: 'PARADOKS RITEL MODERN',
    radarZone: 'JALAN RAYA & KONTRAK RITEL',
    text: 'Pernah nggak lu berdiri di pinggir jalan malam hari, terus merhatiin sebuah pemandangan yang secara logika bisnis... sama sekali nggak masuk akal?',
    imageFile: 'scene-01-street-contrast-split.jpg',
  },
  {
    shot: 2,
    sentenceIdx: 2,
    id: 's2',
    actTitle: 'BABAK 1: THE COLD OPEN',
    topKeyword: 'LOGIKA MODAL KORPORASI',
    radarZone: 'KASIR DIGITAL VS KALKULATOR',
    text: 'Di atas kertas, minimarket korporasi punya segalanya: modal ratusan miliar, sistem rantai pasok digital, rak barang rapi teratur, dan kasir komputer otomatis. Logika ekonominya... warung kelontong sederhana di seberangnya seharusnya sudah gulung tikar sejak sepuluh tahun lalu.',
    imageFile: 'scene-02-korporasi-vs-warung.jpg',
  },
  {
    shot: 3,
    sentenceIdx: 3,
    id: 's3',
    actTitle: 'BABAK 1: THE COLD OPEN',
    topKeyword: 'ANOMALI AKAR RUMPUT',
    radarZone: 'PARKIRAN WARUNG RAMAI',
    text: 'Tapi fakta lapangan justru bikin para analis ritel geleng-geleng kepala. Setelah puluhan ribu gerai modern dibuka sampai ke pelosok gang senggol, warung kelontong nggak cuma bertahan hidup... banyak di antaranya yang omzet hariannya justru ngalahin toko modern di depannya!',
    imageFile: 'scene-03-anomali-akar-rumput.jpg',
  },
  {
    shot: 4,
    sentenceIdx: 4,
    id: 's4',
    actTitle: 'BABAK 1: THE COLD OPEN',
    topKeyword: 'SENJATA RAHASIA KELONTONG',
    radarZone: 'BLUEPRINT PEMUKIMAN',
    text: 'Kenapa raksasa ritel bermodal triliunan rupiah bisa kalah gesit sama bisnis keluarga yang dijalankan dari teras rumah? Di video ini, kita bakal bongkar senjata rahasia toko kelontong yang mustahil bisa ditiru oleh korporasi modern mana pun.',
    imageFile: 'scene-04-senjata-rahasia-kelontong.jpg',
  },

  // BABAK 2: KELEMAHAN TERSEMBUNYI RITEL RAKSASA (Sentences 5 - 8)
  {
    shot: 5,
    sentenceIdx: 5,
    id: 's5',
    actTitle: 'BABAK 2: BEBAN RAKSASA RITEL',
    topKeyword: 'BIAYA OVERHEAD LISTRIK',
    radarZone: 'METERAN LISTRIK 3-PHASE',
    hudCard: {
      title: 'ESTIMASI OVERHEAD MINIMARKET',
      items: [
        { label: 'Listrik AC & Chiller 24 Jam', value: 'Rp 12.500.000' },
        { label: 'Sewa Ruko Komersial', value: 'Rp 10.000.000' },
        { label: 'Gaji Shift 4 Karyawan', value: 'Rp 18.000.000' },
        { label: 'TOTAL BEBAN TETAP', value: 'Rp 40.500.000 / bln', isBold: true },
      ],
    },
    text: 'Kelemahan fatal pertama minimarket modern ada pada biaya operasionalnya yang membengkak gila-gilaan. Lu bayangin, mereka wajib nyalain AC pendingin ruangan dua puluh empat jam non-stop, puluhan lampu neon watt gede, dan chiller kulkas minuman es krim yang tagihan listriknya tembus belasan juta tiap bulan.',
    imageFile: 'scene-05-overhead-listrik-ac.jpg',
  },
  {
    shot: 6,
    sentenceIdx: 6,
    id: 's6',
    actTitle: 'BABAK 2: BEBAN RAKSASA RITEL',
    topKeyword: 'BEBAN SEWA & PAYROLL',
    radarZone: 'PINTU KACA & BANNER PROMO',
    text: 'Belum lagi biaya sewa ruko di pinggir jalan protokol yang harganya bisa seratus sampai seratus lima puluh juta setahun, ditambah beban gaji tetap karyawan shift yang harus dibayar setiap tanggal satu... rame atau sepinya toko.',
    imageFile: 'scene-06-beban-sewa-payroll.jpg',
  },
  {
    shot: 7,
    sentenceIdx: 7,
    id: 's7',
    actTitle: 'BABAK 2: BEBAN RAKSASA RITEL',
    topKeyword: 'KEKAKUAN KEMASAN PABRIK',
    radarZone: 'RAK GONDOLA MINYAK & TELUR',
    text: 'Masalah kedua adalah kekakuan produk pabrik. Di minimarket modern, semua barang sudah dipaket rapi dalam kemasan standar korporasi: minyak goreng wajib satu atau dua liter, telur ayam wajib satu pack isi sepuluh, dan sabun mandi harus botol besar.',
    imageFile: 'scene-07-kekakuan-kemasan-pabrik.jpg',
  },
  {
    shot: 8,
    sentenceIdx: 8,
    id: 's8',
    actTitle: 'BABAK 2: BEBAN RAKSASA RITEL',
    topKeyword: 'DILEMA TANGGAL TUA',
    radarZone: 'KASIR MINIMARKET BONCOS',
    text: 'Sistem kemasan gede ini bagus buat keluarga mapan yang belanja bulanan. Tapi buat warga akar rumput yang penghasilannya harian atau anak kos yang lagi kepepet di tanggal tua... belanja di minimarket bikin dompet langsung boncos.',
    imageFile: 'scene-08-dilema-tanggal-tua.jpg',
  },

  // BABAK 3: SENJATA RAHASIA 1 - KEKUATAN "NGECER" (Sentences 9 - 12)
  {
    shot: 9,
    sentenceIdx: 9,
    id: 's9',
    actTitle: 'BABAK 3: KEKUATAN NGECER',
    topKeyword: 'KEKUATAN NGECER WARGA',
    radarZone: 'ETALASE SACHET WARUNG',
    text: 'Nah, di sinilah warung kelontong masuk dengan senjata pamungkas nomor satu: kekuatan ngecer! Warung tradisional nggak jualan kemasan... mereka jualan solusi fleksibel yang adaptif sama isi kantong warga saat itu juga.',
    imageFile: 'scene-09-kekuatan-ngecer-warga.jpg',
  },
  {
    shot: 10,
    sentenceIdx: 10,
    id: 's10',
    actTitle: 'BABAK 3: KEKUATAN NGECER',
    topKeyword: 'SOLUSI BELANJA MIKRO',
    radarZone: 'KRESEK TELUR 2 BUTIR',
    hudCard: {
      title: 'UNIT EKONOMI NGECER VS BULK',
      items: [
        { label: 'Telur 1 Pack (Minimarket)', value: 'Rp 32.000' },
        { label: 'Telur 2 Butir (Kelontong)', value: 'Rp 6.000' },
        { label: 'Minyak 2L (Minimarket)', value: 'Rp 38.000' },
        { label: 'Minyak Curah Secangkir', value: 'Rp 5.000' },
        { label: 'PENGHEMATAN CASHFLOW', value: 'HEMAT Rp 59.000', isBold: true },
      ],
    },
    text: 'Butuh makan malam darurat tapi cuma pegang uang delapan ribu perak? Di warung kelontong lu bisa beli telur ayam persis dua butir, minyak goreng curah secangkir plastik, dan dua sachet bumbu penyedap rasa tanpa ada yang mandang lu sebelah mata.',
    imageFile: 'scene-10-telur-2-butir-minyak.jpg',
  },
  {
    shot: 11,
    sentenceIdx: 11,
    id: 's11',
    actTitle: 'BABAK 3: KEKUATAN NGECER',
    topKeyword: 'MARGIN ROKOK KETENGAN',
    radarZone: 'TOPLES KACA KETENGAN',
    text: 'Bahkan untuk barang konsumsi harian kayak rokok, warung kelontong bisa jual ketengan sebatang atau dua batang. Secara persentase margin, rokok ketengan ini keuntungannya justru jauh lebih tebal dibanding jual sebungkus utuh di kasir minimarket!',
    imageFile: 'scene-11-rokok-ketengan-margin.jpg',
  },
  {
    shot: 12,
    sentenceIdx: 12,
    id: 's12',
    actTitle: 'BABAK 3: KEKUATAN NGECER',
    topKeyword: 'PERPUTARAN KAS HARIAN',
    radarZone: 'LACI UANG KAYU WARUNG',
    text: 'Karena barangnya dijual eceran murah, perputaran stok warung kelontong jadi luar biasa kencang. Duit modal muter tiap beberapa jam sekali, bikin pemilik warung selalu punya uang kas segar setiap hari tanpa perlu nunggu transferan rekening kantor.',
    imageFile: 'scene-12-perputaran-kas-harian.jpg',
  },

  // BABAK 4: SENJATA RAHASIA 2 - BUKU BON & SANDAL JEPIT (Sentences 13 - 17)
  {
    shot: 13,
    sentenceIdx: 13,
    id: 's13',
    actTitle: 'BABAK 4: KASBON & LOGISTIK',
    topKeyword: 'BUKU BON KAS KULTURAL',
    radarZone: 'BUKU BATIK BERTALI RAFIA',
    text: 'Senjata rahasia kedua yang paling mustahil ditiru oleh sistem korporasi secanggih apa pun adalah: Buku Kasbon Kultural!',
    imageFile: 'scene-13-the-sacred-kasbon-book.jpg',
  },
  {
    shot: 14,
    sentenceIdx: 14,
    id: 's14',
    actTitle: 'BABAK 4: KASBON & LOGISTIK',
    topKeyword: 'SISTEM SALING PERCAYA',
    radarZone: 'SALING PERCAYA WARGA',
    hudCard: {
      title: 'KARTU BON KAS KULTURAL',
      items: [
        { label: 'Bu RT 02 (Beras 2L + Royco)', value: 'Rp 28.000' },
        { label: 'Pak Joko (Rokok 3 btg + Kopi)', value: 'Rp 11.000' },
        { label: 'Mas Dimas (Mie Instan + Telur)', value: 'Rp 12.000' },
        { label: 'STATUS BIROKRASI', value: '0% BUNGA • 100% MODAL SOSIAL', isBold: true },
      ],
    },
    text: 'Coba lu bayangin: di minimarket modern mana lu bisa belanja beras, gula, dan mie instan pas lagi belum gajian cuma dengan bilang, "Catat dulu ya, Mas"? Sistem kasir korporasi bakal langsung nolak transaksi lu seketika.',
    imageFile: 'scene-14-sistem-saling-percaya.jpg',
  },
  {
    shot: 15,
    sentenceIdx: 15,
    id: 's15',
    actTitle: 'BABAK 4: KASBON & LOGISTIK',
    topKeyword: 'RETENSI MODAL SOSIAL',
    radarZone: 'PELUNASAN BON SAAT GAJIAN',
    text: 'Tapi di warung kelontong, modal sosial saling percaya ini justru jadi pengunci retensi pelanggan terkuat di dunia. Warga merasa berutang budi dan berutang kepercayaan, sehingga saat gajian tiba, tempat pertama yang mereka datangi buat belanja ya warung itu lagi.',
    imageFile: 'scene-15-retensi-modal-sosial.jpg',
  },
  {
    shot: 16,
    sentenceIdx: 16,
    id: 's16',
    actTitle: 'BABAK 4: KASBON & LOGISTIK',
    topKeyword: '10 LANGKAH BEBAS PARKIR',
    radarZone: 'GANG PAVING SANDAL JEPIT',
    text: 'Lalu faktor ketiga yang sering diremehkan: logistik mikro tanpa hambatan. Kalau lu cuma butuh sebungkus garam dapur atau satu sachet saus tiram, lu males banget harus nyalain motor, pakai celana rapi, dan bayar uang parkir dua ribu perak di depan pintu minimarket.',
    imageFile: 'scene-16-frictionless-sandal-jepit.jpg',
  },
  {
    shot: 17,
    sentenceIdx: 17,
    id: 's17',
    actTitle: 'BABAK 4: KASBON & LOGISTIK',
    topKeyword: 'FRICTIONLESS SHOPPING',
    radarZone: 'DEPAN PAGAR RUMAH WARGA',
    text: 'Di warung kelontong, lu cuma perlu melangkah sepuluh langkah pakai sandal jepit dari pintu pagar rumah. Nol biaya parkir, nol repot kunci stang motor, dan langsung dilayani dalam hitungan tiga puluh detik.',
    imageFile: 'scene-17-biaya-tak-kasat-mata.jpg',
  },

  // BABAK 5: EVOLUSI EKOSISTEM GROSIR & KESIMPULAN (Sentences 18 - 20)
  {
    shot: 18,
    sentenceIdx: 18,
    id: 's18',
    actTitle: 'BABAK 5: EVOLUSI & KESIMPULAN',
    topKeyword: 'EVOLUSI PAGUYUBAN GROSIR',
    radarZone: 'WARUNG MODERN & QRIS',
    text: 'Menariknya, toko kelontong zaman sekarang juga nggak tinggal diam. Lewat paguyuban grosir tradisional dan kemitraan ritel modern seperti SRC atau Agen Mitra, mereka sekarang bisa kulakan barang dengan harga distributor super murah dan bahkan nerima pembayaran QRIS tanpa kehilangan jiwa lokalnya.',
    imageFile: 'scene-18-paguyuban-grosir-src.jpg',
  },
  {
    shot: 19,
    sentenceIdx: 19,
    id: 's19',
    actTitle: 'BABAK 5: EVOLUSI & KESIMPULAN',
    topKeyword: 'KENYAMANAN VS RELASI',
    radarZone: 'DUALISME RITEL INDONESIA',
    text: 'Pada akhirnya, pertarungan antara ritel modern dan warung kelontong bukan soal siapa yang punya modal paling gede atau teknologi paling canggih. Minimarket modern emang menjual kenyamanan, AC dingin, dan gengsi belanja perkotaan.',
    imageFile: 'scene-19-kenyamanan-vs-relasi.jpg',
  },
  {
    shot: 20,
    sentenceIdx: 20,
    id: 's20',
    actTitle: 'BABAK 5: EVOLUSI & KESIMPULAN',
    topKeyword: 'CUAN RELASI AKAR RUMPUT',
    radarZone: 'SENJA JURAGAN POV CLOSING',
    text: 'Tapi warung kelontong... mereka menjual relasi kemanusiaan, empati sosial, dan pemenuhan kebutuhan paling riil dari masyarakat kita. Kalau di lingkungan rumah lu sendiri, lu lebih sering lari ke minimarket ber-AC atau tetap setia ngutang dan ngecer di warung tetangga? Tulis cerita lu di kolom komentar di bawah!',
    imageFile: 'scene-20-closing-juragan-pov.jpg',
  },
];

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
    throw new Error(`Gagal sintesis kalimat ${sentence.sentenceIdx}: "${sentence.text}"`);
  }

  const rawPcmPath = path.join(AUDIO_DIR, `raw-${sentence.sentenceIdx}.pcm`);
  fs.writeFileSync(rawPcmPath, rawPcm);

  // Convert raw 24kHz PCM to 48kHz Stereo WAV + Warm Reflective Podcast EQ
  execFileSync(ffmpeg, [
    '-y',
    '-f', 's16le',
    '-ar', '24000',
    '-ac', '1',
    '-i', rawPcmPath,
    '-af',
    'equalizer=f=110:t=q:w=1.2:g=3.5,equalizer=f=3200:t=q:w=1.5:g=1.8,lowpass=f=7500,loudnorm=I=-16:TP=-1.0:LRA=10',
    '-ar', '48000',
    '-ac', '2',
    wavPath,
  ]);
  fs.unlinkSync(rawPcmPath);

  const dur = execFileSync(ffprobe, [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    wavPath,
  ]).toString().trim();

  return { wavPath, durationSec: parseFloat(dur) || 8.0 };
}

export async function runAudioPipeline(): Promise<{
  sentenceTimings: any[];
  totalDuration: number;
  masterAudioPath: string;
}> {
  console.log('\n========================================================================');
  console.log('🎙️ [JURAGAN POV LONGFORM] Sintesis 20 Kalimat Puck 1.0x Voiceover...');
  console.log('========================================================================');

  const sentenceResults: Array<{ wavPath: string; durationSec: number }> = [];
  for (const s of SENTENCES) {
    const res = await synthesizeSentence(s);
    sentenceResults.push(res);
    await new Promise((r) => setTimeout(r, 350));
  }

  const sentenceTimings: any[] = [];
  let currentCursor = 0.2;

  sentenceResults.forEach((sr, idx) => {
    const s = SENTENCES[idx];
    const startSec = Number(currentCursor.toFixed(2));
    const endSec = Number((currentCursor + sr.durationSec).toFixed(2));
    sentenceTimings.push({
      shot: s.shot,
      sentenceIdx: s.sentenceIdx,
      id: s.id,
      actTitle: s.actTitle,
      topKeyword: s.topKeyword,
      radarZone: s.radarZone,
      hudCard: s.hudCard,
      text: s.text,
      imageFile: s.imageFile,
      startSec,
      endSec,
      durationSec: sr.durationSec,
      wavPath: sr.wavPath,
    });
    currentCursor = endSec + 0.35; // 350ms natural pause between sentences
  });

  const totalDuration = Number(currentCursor.toFixed(2));

  // Concat all sentences with silence spacer
  const introSilence = path.join(AUDIO_DIR, 'intro-silence.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.2', introSilence]);

  const silence350 = path.join(AUDIO_DIR, 'silence-350.wav');
  execFileSync(ffmpeg, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.35', silence350]);

  const concatList: string[] = [];
  concatList.push(`file '${introSilence}'`);
  sentenceTimings.forEach((st, idx) => {
    concatList.push(`file '${st.wavPath}'`);
    if (idx < sentenceTimings.length - 1) {
      concatList.push(`file '${silence350}'`);
    }
  });

  const concatTxt = path.join(AUDIO_DIR, 'concat_list.txt');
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

  // Mix with BGM Chillhop Lo-Fi (-22 dB ducking)
  const bgmSource = path.join(ROOT_DIR, 'public', 'renders', 'minimarket-vs-warung-kelontong', 'audio-14shots', 'bgm-chillhop-lofi.mp3');
  const masterAudioPath = path.join(PUBLIC_DIR, 'kelontong-longform-master-audio.mp3');

  if (fs.existsSync(bgmSource)) {
    console.log('🎵 [Mixing] Menyatukan Voiceover Puck + BGM Chillhop Lo-Fi (-22 dB ducked)...');
    execFileSync(ffmpeg, [
      '-y',
      '-i', cleanVoPath,
      '-stream_loop', '-1',
      '-i', bgmSource,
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

  // Generate captions metadata
  const allWords: any[] = [];
  sentenceTimings.forEach((st) => {
    const rawWords = st.text.trim().split(/\s+/);
    const weights = rawWords.map((w: string) => Math.max(2, w.length) + (/[.,;!?]/.test(w) ? 3 : 0));
    const totalW = weights.reduce((a: number, b: number) => a + b, 0);
    let wordCursor = st.startSec;
    rawWords.forEach((w: string, widx: number) => {
      const wDur = (weights[widx] / totalW) * st.durationSec;
      const wStart = wordCursor;
      const wEnd = wordCursor + wDur;
      wordCursor = wEnd;
      allWords.push({
        word: w,
        start: parseFloat(wStart.toFixed(3)),
        end: parseFloat(wEnd.toFixed(3)),
      });
    });
  });

  // Group into 3 words per phrase for 16:9 widescreen
  const phrases: any[] = [];
  for (let i = 0; i < allWords.length; i += 3) {
    const chunk = allWords.slice(i, i + 3);
    phrases.push({
      id: Math.floor(i / 3),
      start: chunk[0].start,
      end: chunk[chunk.length - 1].end,
      text: chunk.map((c) => c.word).join(' '),
      words: chunk,
    });
  }

  const timingsJson = path.join(AUDIO_DIR, 'kelontong-longform-timings.json');
  fs.writeFileSync(
    timingsJson,
    JSON.stringify(
      {
        projectId: PROJECT_ID,
        totalDuration,
        sentenceTimings,
        phrases,
        masterAudio: 'kelontong-longform-master-audio.mp3',
      },
      null,
      2
    )
  );

  console.log(`\n✅ Audio Pipeline Selesai! Durasi: ${totalDuration.toFixed(2)}s (~${(totalDuration / 60).toFixed(1)} menit)`);
  console.log(`   📁 Master Audio: ${masterAudioPath}`);
  console.log(`   📁 Metadata Timings: ${timingsJson}`);

  return { sentenceTimings, totalDuration, masterAudioPath };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runAudioPipeline().catch((err) => {
    console.error('Pipeline failed:', err);
    process.exit(1);
  });
}
