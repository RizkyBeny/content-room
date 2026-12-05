import fs from 'node:fs';
import path from 'node:path';
import { flowClient } from '../lib/flowMcp/client';

const PROJECT_ID = 'minimarket-vs-warung-kelontong';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const RIGID_KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes-rigid');
const HF_WORKSPACE = path.join(ROOT_DIR, 'hyperframes-workspace', `${PROJECT_ID}-shorts`);
const HF_ASSETS = path.join(HF_WORKSPACE, 'assets');

fs.mkdirSync(RIGID_KEYFRAMES_DIR, { recursive: true });
fs.mkdirSync(HF_ASSETS, { recursive: true });

interface SceneJob {
  filename: string;
  shot: number;
  prompt: string;
}

export const KELONTONG_SCENES: SceneJob[] = [
  {
    shot: 1,
    filename: 'rigid-01-street-contrast-center.jpg',
    prompt:
      'Vibrant 9:16 vertical illustrated editorial slice-of-life (1080x1920). Split view street scene in an Indonesian neighbourhood: on the left side is a bright modern glass convenience store with cool blue fluorescent lighting, on the right side across the narrow asphalt street is a traditional Indonesian warung kelontong (neighbourhood grocery store) packed with local snacks, hanging sachet drinks, and several motorcycles parked outside with warm amber lighting and shoppers chatting. Center-safe composition, detailed graphic novel urban realism, warm evening golden hour.',
  },
  {
    shot: 2,
    filename: 'rigid-02-minimarket-bulk-pack-center.jpg',
    prompt:
      'Illustrated editorial slice-of-life (9:16, 1080x1920). Inside a brightly lit modern supermarket aisle: close-up of a customer hands hesitating while holding a bulky, heavy 10-pack of eggs sealed tightly in transparent plastic with a large corporate barcode sticker, next to massive 2-liter cooking oil jerrycans on metal shelves. Cool clinical 5000K fluorescent lighting, feeling rigid, sterile and expensive, center-safe framing.',
  },
  {
    shot: 3,
    filename: 'rigid-03-kelontong-telur-ecer-center.jpg',
    prompt:
      'Illustrated editorial slice-of-life (9:16, 1080x1920). Inside a cozy traditional Indonesian warung kelontong: a friendly middle-aged Indonesian woman shopkeeper (Bu Tejo) with a warm genuine smile gently placing exactly two raw brown chicken eggs into a small transparent plastic bag tied with a rubber band, handing it to a customer over the glass counter. Hanging sachets of seasoning and snack jars around, warm nostalgic golden amber glow, center-safe framing.',
  },
  {
    shot: 4,
    filename: 'rigid-04-buku-kasbon-batik-center.jpg',
    prompt:
      'Illustrated editorial slice-of-life (9:16, 1080x1920). High-angle cinematic close-up on the wooden glass counter of a traditional Indonesian warung kelontong: a well-used, authentic handwritten kasbon notebook with a classic brown batik fabric cover, opened to show handwritten notes of neighbours names and small monetary amounts in blue ink, with a simple ballpoint pen attached by red raffia string. Warm ambient desk lamp light, authentic community trust, center-safe framing.',
  },
  {
    shot: 5,
    filename: 'rigid-05-overhead-ac-electricity-center.jpg',
    prompt:
      'Illustrated editorial slice-of-life (9:16, 1080x1920). Inside an empty modern supermarket corridor late at night: large industrial ceiling air conditioning unit blasting icy cold mist breeze, a glowing digital electric meter box on the wall with rapidly spinning counter digits, harsh bright neon lights reflecting on the polished white floor, emphasizing high overhead costs and energy consumption, center-safe framing.',
  },
  {
    shot: 6,
    filename: 'rigid-06-sandal-jepit-10-langkah-center.jpg',
    prompt:
      'Illustrated editorial slice-of-life (9:16, 1080x1920). Low-angle street view following a relaxed Indonesian resident wearing comfortable rubber flip-flops (sandal jepit) and batik sarong shorts, easily taking 10 casual steps from their open house gate to the friendly warung kelontong next door. No motorcycle, no helmet, and absolutely no parking fee attendant, warm neighborhood evening breeze, center-safe framing.',
  },
  {
    shot: 7,
    filename: 'rigid-07-juragan-senja-relasi-center.jpg',
    prompt:
      'Illustrated editorial slice-of-life (9:16, 1080x1920). A charismatic 28-year-old Indonesian narrator (Juragan POV) in a dark polo shirt standing centered in front of a vibrant neighborhood warung kelontong at dusk, smiling warmly and confidently towards the viewer with one thumb up, while neighbours and kids happily buy snacks in the warm glowing background, cinematic golden hour lighting, center-safe framing.',
  },
];

export async function generateKeyframes() {
  console.log('========================================================================');
  console.log('🎨 [FLOW MCP] Generating 7 Ultra-Rigid Keyframes (Native 9:16 Portrait)');
  console.log('========================================================================\n');

  const status = await flowClient.getStatus();
  console.log(`Connected to Google Flow Project: ${status.url}`);
  console.log(`User Plan: ${status.plan}, Credits Remaining: ${status.credits_remaining}\n`);

  for (let i = 0; i < KELONTONG_SCENES.length; i++) {
    const sc = KELONTONG_SCENES[i];
    const pubPath = path.join(RIGID_KEYFRAMES_DIR, sc.filename);
    const hfPath = path.join(HF_ASSETS, sc.filename);

    if (fs.existsSync(pubPath) && fs.statSync(pubPath).size > 20000) {
      console.log(`[${i + 1}/${KELONTONG_SCENES.length}] ✅ Cache exists: ${sc.filename} (${(fs.statSync(pubPath).size / 1024).toFixed(0)} KB)`);
      if (!fs.existsSync(hfPath)) fs.copyFileSync(pubPath, hfPath);
      continue;
    }

    console.log(`[${i + 1}/${KELONTONG_SCENES.length}] 🚀 Generating Shot ${sc.shot}: ${sc.filename}...`);
    try {
      const res = await flowClient.generate({
        project: PROJECT_ID,
        prompt: sc.prompt,
        type: 'image',
        aspect: '9:16',
      });

      console.log(`   Job submitted: ${res.job_id}. Waiting for completion...`);
      const done = await flowClient.waitForJob(res.job_id, 120000);

      if (done.status === 'done' && done.files && done.files.length > 0) {
        const generatedFile = done.files[0];
        console.log(`   ✅ Selesai! File: ${generatedFile}`);

        if (fs.existsSync(generatedFile)) {
          fs.copyFileSync(generatedFile, pubPath);
          fs.copyFileSync(generatedFile, hfPath);
          console.log(`   📁 Tersimpan ke: ${pubPath}`);
        }
      } else {
        console.warn(`   ⚠️ Job ${res.job_id} status: ${done.status}, error: ${done.error || 'Unknown'}`);
      }
    } catch (err: any) {
      console.error(`   ❌ Gagal generate Shot ${sc.shot}:`, err.message);
    }
  }

  console.log('\n🎉 [SELESAI] Seluruh 7 Keyframes Ultra-Rigid Siap Digunakan.');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateKeyframes().catch((err) => {
    console.error('Keyframe generation failed:', err);
    process.exit(1);
  });
}
