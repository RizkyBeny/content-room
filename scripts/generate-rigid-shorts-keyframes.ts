import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { flowClient } from '../lib/flowMcp/client';

function resolveFfmpegBin(): string {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  return fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
}
const ffmpeg = resolveFfmpegBin();

const ROOT_DIR = process.cwd();
const OUTPUT_DIR = path.join(ROOT_DIR, 'public', 'renders', 'juragan-pov-shorts', 'keyframes');
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

interface KeyframeJob {
  filename: string;
  shortId: string;
  beatName: string;
  prompt: string;
  fallbackMaster?: string;
}

const RIGID_KEYFRAMES: KeyframeJob[] = [
  // =========================================================================
  // SHORT 1 RIGID BEATS
  // =========================================================================
  {
    filename: 'short1-beat02-office-dp-mobil.jpg',
    shortId: 'short-1',
    beatName: 'Teman Kantor Nyuruh DP Mobil Bekas',
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Indonesian office canteen during lunch: colleagues sitting around a table drinking iced tea, laughing casually while pointing at a brochure of used cars, bright natural window lighting, clean modern workplace atmosphere, vertical framing, full bleed.",
    fallbackMaster: 'juragan-02-office-friends-laughter.jpg'
  },
  {
    filename: 'short1-beat03-survey-kiosk.jpg',
    shortId: 'short-1',
    beatName: 'Survey Kios Kayu Sempit Depan Minimarket',
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). The young 27-year-old Indonesian man riding a scooter through a bustling residential roadside, stopping to look at a narrow wooden kiosk right across from a modern convenience store, golden afternoon sunlight, thoughtful determined expression, vertical framing, full bleed.",
    fallbackMaster: 'juragan-03-street-survey-kiosk.jpg'
  },
  {
    filename: 'short1-beat06-showcase-drinks.jpg',
    shortId: 'short-1',
    beatName: 'Kulkas Showcase Bekas 2.2 Juta',
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Macro perspective looking into a sparkling clean glass showcase refrigerator stacked with colorful bottled teas, mineral waters, and sodas with glistening cold condensation droplets, bright interior LED light, vertical framing, full bleed.",
    fallbackMaster: 'juragan-06-refrigerator-drinks-bright.jpg'
  },
  {
    filename: 'short1-beat07-sembako-shelves.jpg',
    shortId: 'short-1',
    beatName: 'Rak Kayu Rakit Sendiri & Belanja Sembako 15 Jt',
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Close-up of wooden kiosk shelves neatly organized with stacks of rice sacks, hanging sachets of coffee and shampoo, bottles of cooking oil, instant noodle packs, warm morning daylight, vertical framing, full bleed.",
    fallbackMaster: 'juragan-04-kiosk-renovation-wood.jpg'
  },
  {
    filename: 'short1-beat08-family-laughter.jpg',
    shortId: 'short-1',
    beatName: 'Satu Keluarga Ngetawain Nekat Saingi Konglo',
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Evening dinner table at an Indonesian home: family relatives laughing and shaking heads skeptically while the young man sits quietly confident with his notebook, warm dining room lamp, vertical framing, full bleed.",
    fallbackMaster: 'juragan-02-office-friends-laughter.jpg'
  },

  // =========================================================================
  // SHORT 2 RIGID BEATS
  // =========================================================================
  {
    filename: 'short2-beat01-minimarket-contrast.jpg',
    shortId: 'short-2',
    beatName: 'Warung Madura vs Minimarket Modal Triliunan',
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Dramatic street perspective: across the asphalt road is a large bright modern convenience store, while in the foreground is a cozy colorful Indonesian Warung Madura with red-yellow-green banner, busy evening traffic, vertical framing, full bleed.",
    fallbackMaster: 'juragan-14-indomaret-closed-contrast.jpg'
  },
  {
    filename: 'short2-beat04-cigarette-pack-margin.jpg',
    shortId: 'short-2',
    beatName: 'Rokok Sebungkus Untung Tipis 1000-2000',
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Close-up of a wooden shop counter with several unopened cigarette packs and a handwritten price tag showing small 1,000 Rupiah profit margin, a vintage calculator nearby, warm side lighting, vertical framing, full bleed.",
    fallbackMaster: 'juragan-09-loose-cigarette-lighter.jpg'
  },
  {
    filename: 'short2-beat06-lighter-raffia.jpg',
    shortId: 'short-2',
    beatName: 'Korek Api Gas di Tali Rafia',
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Extreme close-up of a bright green disposable gas lighter securely tied with blue plastic raffia string to the edge of a rustic wooden warung counter, an open pack of cigarettes nearby, crisp daylight, vertical framing, full bleed.",
    fallbackMaster: 'juragan-09-loose-cigarette-lighter.jpg'
  },
  {
    filename: 'short2-beat07-cuan-margin-40.jpg',
    shortId: 'short-2',
    beatName: 'Margin Keuntungan Melonjak 40 Persen',
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). The cheerful young Indonesian shopkeeper smiling broadly behind the warung counter, holding a calculator showing '+40%', golden sunlight illuminating his face, feeling of triumph and smart retail strategy, vertical framing, full bleed.",
    fallbackMaster: 'juragan-16-success-smile-doorframe.jpg'
  },
  {
    filename: 'short2-beat09-recehan-coins.jpg',
    shortId: 'short-2',
    beatName: 'Memonopoli Recehan Rakyat Kecil',
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Close-up of a customer's hand handing over a mix of Indonesian Rupiah coins and small crumpled banknotes across the wooden warung counter, friendly everyday community commerce, warm daylight, vertical framing, full bleed.",
    fallbackMaster: 'juragan-10-small-groceries-plastic.jpg'
  },

  // =========================================================================
  // SHORT 3 RIGID BEATS
  // =========================================================================
  {
    filename: 'short3-beat01-minimarket-lights-off.jpg',
    shortId: 'short-3',
    beatName: 'Lampu Neon Minimarket Dipadamkan Jam 22',
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Night street at 10:00 PM: a modern convenience store's bright exterior neon logo suddenly switching off into darkness, staff member locking the glass doors, quiet asphalt road, vertical framing, full bleed.",
    fallbackMaster: 'juragan-14-indomaret-closed-contrast.jpg'
  },
  {
    filename: 'short3-beat03-warung-glowing-beacon.jpg',
    shortId: 'short-3',
    beatName: 'Panggung Ekonomi Malam Milik Warung Madura',
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Deep night street at 11:30 PM: the Indonesian Warung Madura glowing brightly like a golden beacon with warm incandescent lanterns and LED strip lights in the quiet dark neighborhood, welcoming oasis, vertical framing, full bleed.",
    fallbackMaster: 'juragan-13-night-shift-warm-light.jpg'
  },
  {
    filename: 'short3-beat04-hasan-shift-handshake.jpg',
    shortId: 'short-3',
    beatName: 'Sistem Shift Estafet 24 Jam Bareng Sepupu',
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Inside the cozy warung at midnight: the shop owner giving a cheerful high five and handshake to his younger cousin Hasan who is arriving to take over the night shift, folding mattress visible behind the counter, warm lantern light, vertical framing, full bleed.",
    fallbackMaster: 'juragan-12-cousin-hasan-arrival.jpg'
  },
  {
    filename: 'short3-beat05-ambulance-driver.jpg',
    shortId: 'short-3',
    beatName: 'Penyelamat Sopir Ambulans Jam 2 Malam',
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Late night 2:00 AM street: a white hospital ambulance with flashing blue emergency roof lights parked quietly in front of the Warung Madura, the paramedic driver in uniform holding a hot paper cup of coffee and smiling at the shopkeeper, comforting night ambiance, vertical framing, full bleed.",
    fallbackMaster: 'juragan-13-night-shift-warm-light.jpg'
  },
  {
    filename: 'short3-beat07-lpg-gas-customer.jpg',
    shortId: 'short-3',
    beatName: 'Warga Butuh Tabung Gas Jam 1 Pagi',
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). 1:30 AM neighborhood scene: a local Indonesian resident wearing a traditional sarong and sandals buying a green 3kg melon LPG gas cylinder at the brightly lit warung counter, relief and gratitude, nocturnal neighborhood life, vertical framing, full bleed.",
    fallbackMaster: 'juragan-10-small-groceries-plastic.jpg'
  },
  {
    filename: 'short3-beat09-cash-envelope-freedom.jpg',
    shortId: 'short-3',
    beatName: 'Laba Bersih 5.9 Juta Tanpa Utang Bank',
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Morning sun streaming through the window: the young entrepreneur holding a brown envelope of pure net profit cash with a calm, peaceful smile, feeling of total independence and zero bank debt, dignified self-made success, vertical framing, full bleed.",
    fallbackMaster: 'juragan-15-counting-cash-morning.jpg'
  },
];

async function main() {
  console.log('===================================================================');
  console.log('  Generating 16 Additional Rigid Narrative Keyframes (9:16 Portrait)  ');
  console.log('===================================================================\n');

  for (let i = 0; i < RIGID_KEYFRAMES.length; i++) {
    const job = RIGID_KEYFRAMES[i];
    const targetPath = path.join(OUTPUT_DIR, job.filename);

    if (fs.existsSync(targetPath) && fs.statSync(targetPath).size > 20000) {
      console.log(`[${i + 1}/${RIGID_KEYFRAMES.length}] ⏩ Sudah ada: ${job.filename} (${job.beatName})`);
      continue;
    }

    console.log(`\n[${i + 1}/${RIGID_KEYFRAMES.length}] Generating ${job.filename}: "${job.beatName}"...`);

    try {
      const res = await flowClient.generate({
        project: 'juragan-pov-shorts-rigid',
        prompt: job.prompt,
        type: 'image',
        aspect: '9:16',
        max_credits: 0,
      });

      if (res.task_id) {
        console.log(`   ⏳ Task ID: ${res.task_id} queued. Menunggu render Flow MCP...`);
        const waitRes = await flowClient.waitForJob(res.task_id, 120);

        if (waitRes.finished && waitRes.files?.[0] && fs.existsSync(waitRes.files[0])) {
          execFileSync(ffmpeg, [
            '-y',
            '-i', waitRes.files[0],
            '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black',
            '-q:v', '2',
            targetPath,
          ]);
          console.log(`   ✅ Selesai: ${targetPath}`);
          continue;
        }
      }
      throw new Error('Flow generation did not return file');
    } catch (err: any) {
      console.warn(`   ⚠️ Flow generation fallback for ${job.filename}: ${err.message}`);
      if (job.fallbackMaster) {
        const fbSrc = path.join(ROOT_DIR, 'public', 'renders', 'juragan-pov-sweetspot-7min', 'keyframes', job.fallbackMaster);
        if (fs.existsSync(fbSrc)) {
          execFileSync(ffmpeg, [
            '-y',
            '-i', fbSrc,
            '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black',
            '-q:v', '2',
            targetPath,
          ]);
          console.log(`   🔄 Smart-framed fallback created: ${targetPath}`);
        }
      }
    }
  }

  console.log('\n===================================================================');
  console.log('  Semua Keyframe Rigid Siap!');
  console.log('===================================================================\n');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
