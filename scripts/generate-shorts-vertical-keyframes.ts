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
  shotNum: number;
  prompt: string;
}

const SHORTS_KEYFRAMES: KeyframeJob[] = [
  // Short 1: Modal 50 Juta vs DP Mobil Bekas
  {
    filename: 'short1-shot1-pesangon-envelope.jpg',
    shortId: 'short-1',
    shotNum: 1,
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). A 27-year-old Indonesian man in a smart casual collared polo shirt standing on a sunlit terrace holding a thick brown paper envelope of savings, gentle morning sunlight filtering through potted plants, thoughtful optimistic expression, centered character composition, vertical framing, clean modern comic editorial style, full bleed."
  },
  {
    filename: 'short1-shot2-kiosk-renovation.jpg',
    shortId: 'short-1',
    shotNum: 2,
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Front view of a cozy small Indonesian Warung Madura roadside kiosk with vibrant red-yellow-green banner, wooden shelves neatly packed with snack sachets and instant noodles, small glass showcase refrigerator, young shopkeeper proudly arranging supplies, vertical portrait framing, bright natural morning daylight, full bleed."
  },
  {
    filename: 'short1-shot3-pertamini-daylight.jpg',
    shortId: 'short-1',
    shotNum: 3,
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Roadside digital Pertamini gasoline dispenser station with tall glowing glass cylinder and nozzle in front of a green Warung Madura, a young motorcyclist refueling his scooter, bright midday sun, lively street, vertical portrait framing, clean linework, full bleed."
  },

  // Short 2: Rahasia Cuan Rokok Ketengan (Margin 40%)
  {
    filename: 'short2-shot1-pasar-induk.jpg',
    shortId: 'short-2',
    shotNum: 1,
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Traditional Indonesian wholesale central market (Pasar Induk) at 4:30 AM dawn. Stacks of wholesale rice sacks, vegetable crates, hanging warm incandescent lantern lamps casting a golden glow, bustling energetic traders loading goods, vertical portrait perspective, full bleed."
  },
  {
    filename: 'short2-shot2-cak-rasyid.jpg',
    shortId: 'short-2',
    shotNum: 2,
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). A friendly senior Madurese wholesale distributor (Cak Rasyid) wearing a peci cap and batik shirt, sitting at a wooden desk with a vintage calculator and black coffee in clear glass, smiling warmly while explaining business, warm atmospheric light, vertical portrait framing, full bleed."
  },
  {
    filename: 'short2-shot3-loose-cigarette.jpg',
    shortId: 'short-2',
    shotNum: 3,
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Close-up vertical angle of a clean wooden warung counter: an open pack of cigarettes with two loose cigarettes laid out neatly beside a bright green gas lighter tied with raffia string to the counter edge, candy jars in background, warm daylight, full bleed."
  },
  {
    filename: 'short2-shot4-small-groceries.jpg',
    shortId: 'short-2',
    shotNum: 4,
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Everyday Indonesian community retail scene: a friendly neighborhood mother receiving a small clear plastic bag of cooking oil and sachets from across the warung counter, cheerful morning sunshine, heartwarming slice-of-life, vertical portrait framing, full bleed."
  },

  // Short 3: Monopoli Jam 2 Malam & Cuan Bersih 5.9 Juta
  {
    filename: 'short3-shot1-indomaret-closed.jpg',
    shortId: 'short-3',
    shotNum: 1,
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Night street contrast at 10:30 PM: across the road, a modern convenience store is closed with dark windows and pulled-down steel rolling shutter. In the foreground, the small Warung Madura glows warmly with welcoming yellow lanterns, bustling with late-night customers, vertical portrait composition, full bleed."
  },
  {
    filename: 'short3-shot2-night-shift.jpg',
    shortId: 'short-3',
    shotNum: 2,
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Cozy 1:00 AM midnight shift inside Warung Madura: a young friendly cousin Hasan behind the wooden counter greeting a smiling motorcycle food courier (ojek online) wearing an insulated jacket and helmet buying a warm cup of coffee, comforting golden lantern lighting, vertical framing, full bleed."
  },
  {
    filename: 'short3-shot3-counting-cash.jpg',
    shortId: 'short-3',
    shotNum: 3,
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Clean top-down 45-degree angle of a wooden desk bathed in crisp morning sunlight: neat hands counting stacks of crisp Indonesian Rupiah banknotes next to an open ledger notebook with neat handwriting, a calculator, and a glass cup of coffee, feeling of financial peace, vertical framing, full bleed."
  },
  {
    filename: 'short3-shot4-success-smile.jpg',
    shortId: 'short-3',
    shotNum: 4,
    prompt: "Vibrant 9:16 vertical editorial slice-of-life illustration (1080x1920 portrait). Inspiring hero portrait: the proud young Indonesian entrepreneur leaning against the entrance of his bustling 24-hour Warung Madura, warm morning sunlight creating a golden rim light on his polo shirt, calm confident genuine smile, dignified independent business owner, vertical portrait composition, full bleed."
  },
];

async function main() {
  console.log('===================================================================');
  console.log('  Generating Native 9:16 Vertical Keyframes for 3 YouTube Shorts  ');
  console.log('===================================================================\n');

  // Check health
  const health = await flowClient.checkHealth();
  if (!health.ok) {
    throw new Error(`Flow MCP server offline: ${health.error}`);
  }
  console.log('✅ Flow MCP Daemon ready at port 8787.');

  const results: Record<string, string> = {};

  for (let i = 0; i < SHORTS_KEYFRAMES.length; i++) {
    const job = SHORTS_KEYFRAMES[i];
    const targetPath = path.join(OUTPUT_DIR, job.filename);

    console.log(`\n[${i + 1}/${SHORTS_KEYFRAMES.length}] Generating ${job.filename} (${job.shortId} Shot ${job.shotNum})...`);

    try {
      const res = await flowClient.generate({
        project: 'juragan-pov-shorts-v2',
        prompt: job.prompt,
        type: 'image',
        aspect: '9:16',
        max_credits: 0,
      });

      if (res.task_id) {
        console.log(`   ⏳ Task ID: ${res.task_id} queued. Waiting...`);
        const waitRes = await flowClient.waitForJob(res.task_id, 120);

        if (waitRes.finished && waitRes.files?.[0] && fs.existsSync(waitRes.files[0])) {
          // Standardize to 1080x1920 vertical JPEG
          execFileSync(ffmpeg, [
            '-y',
            '-i', waitRes.files[0],
            '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black',
            '-q:v', '2',
            targetPath,
          ]);
          console.log(`   ✅ Selesai: ${targetPath}`);
          results[job.filename] = targetPath;
        } else {
          throw new Error(waitRes.error || 'Job did not produce file');
        }
      }
    } catch (err: any) {
      console.warn(`   ⚠️ Generation error for ${job.filename}: ${err.message}. Checking fallback...`);
      // Fallback: smart center-crop from 16:9 master keyframes
      const fallbackMapping: Record<string, string> = {
        'short1-shot1-pesangon-envelope.jpg': 'juragan-01-coldopen-envelope.jpg',
        'short1-shot2-kiosk-renovation.jpg': 'juragan-04-kiosk-renovation-wood.jpg',
        'short1-shot3-pertamini-daylight.jpg': 'juragan-05-pertamini-filling-daylight.jpg',
        'short2-shot1-pasar-induk.jpg': 'juragan-07-pasar-induk-dawn-glow.jpg',
        'short2-shot2-cak-rasyid.jpg': 'juragan-08-cak-rasyid-negotiation.jpg',
        'short2-shot3-loose-cigarette.jpg': 'juragan-09-loose-cigarette-lighter.jpg',
        'short2-shot4-small-groceries.jpg': 'juragan-10-small-groceries-plastic.jpg',
        'short3-shot1-indomaret-closed.jpg': 'juragan-14-indomaret-closed-contrast.jpg',
        'short3-shot2-night-shift.jpg': 'juragan-13-night-shift-warm-light.jpg',
        'short3-shot3-counting-cash.jpg': 'juragan-15-counting-cash-morning.jpg',
        'short3-shot4-success-smile.jpg': 'juragan-16-success-smile-doorframe.jpg',
      };
      const fbSrcName = fallbackMapping[job.filename];
      const fbSrcPath = fbSrcName ? path.join(ROOT_DIR, 'public', 'renders', 'juragan-pov-sweetspot-7min', 'keyframes', fbSrcName) : '';
      if (fbSrcPath && fs.existsSync(fbSrcPath)) {
        // High quality scale fit
        execFileSync(ffmpeg, [
          '-y',
          '-i', fbSrcPath,
          '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black',
          '-q:v', '2',
          targetPath,
        ]);
        console.log(`   🔄 Smart-framed fallback used for ${job.filename}`);
        results[job.filename] = targetPath;
      }
    }
  }

  console.log('\n===================================================================');
  console.log(`  All ${Object.keys(results).length}/11 Keyframes Ready in ${OUTPUT_DIR}`);
  console.log('===================================================================\n');
}

main().catch((err) => {
  console.error('Fatal batch generation error:', err);
  process.exit(1);
});
