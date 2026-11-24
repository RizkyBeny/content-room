import fs from 'node:fs';
import path from 'node:path';
import { flowClient } from '../lib/flowMcp/client';

const PROJECT_ID = 'arsitektur-psikologi-ritel-10min';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes');
const HF_WORKSPACE = path.join(ROOT_DIR, 'hyperframes-workspace', PROJECT_ID);
const HF_ASSETS = path.join(HF_WORKSPACE, 'assets');

fs.mkdirSync(KEYFRAMES_DIR, { recursive: true });
fs.mkdirSync(HF_ASSETS, { recursive: true });

interface SceneJob {
  filename: string;
  part: number;
  prompt: string;
}

const FLOW_SCENES: SceneJob[] = [
  {
    filename: 'scene-01-coldopen-receipt.jpg',
    part: 1,
    prompt: "Vibrant 16:9 illustrated editorial slice-of-life (1920x1080). A 27-year-old Indonesian man (Dimas) in a casual polo shirt standing outside a brightly lit modern convenience store at dusk, holding a long printed paper store receipt with a surprised, bewildered expression. In his other hand is a small shopping bag with snacks and a cold water bottle. Motorcycles parked nearby under the warm street lamps, cinematic warm evening glow, full bleed.",
  },
  {
    filename: 'scene-02-insider-supervisor-blueprint.jpg',
    part: 2,
    prompt: "Illustrated editorial slice-of-life (16:9, 1920x1080). A confident 30-year-old former retail store supervisor in a neat dark blue polo standing next to an illuminated architectural blueprint of a convenience store layout, with glowing yellow neon lines showing aisles and the title 'THE GRUEN EFFECT', analytical and engaging insider tone, warm indoor studio lighting, full bleed.",
  },
  {
    filename: 'scene-03-decompression-zone.jpg',
    part: 3,
    prompt: "Illustrated editorial slice-of-life (16:9, 1920x1080). Interior entrance of a modern convenience store: automatic glass sliding doors open, clean open entrance lobby (the decompression zone) with cool blue air conditioning mist breeze, bright 5000K daylight neon lights, shopper slowing down and naturally glancing right, full bleed.",
  },
  {
    filename: 'scene-04-anchor-products-refrigerator.jpg',
    part: 4,
    prompt: "Illustrated editorial slice-of-life (16:9, 1920x1080). Wide perspective looking down a long brightly lit convenience store aisle towards the very back wall: a row of sparkling glass beverage refrigerators glowing with cold blue light, filled with bottled mineral water and milk cartons, yellow discount tags on shelves along the way, full bleed.",
  },
  {
    filename: 'scene-05-eye-level-shelf-war.jpg',
    part: 5,
    prompt: "Illustrated editorial slice-of-life (16:9, 1920x1080). Close-up of a 4-tier retail gondola shelf: highlighting tier 3 at eye-level (120-150 cm height) packed with famous brand snack packages glowing with golden premium rim light, contrasting with lower and top shelves, analytical editorial illustration, full bleed.",
  },
  {
    filename: 'scene-06-kids-shelf-low-angle.jpg',
    part: 6,
    prompt: "Illustrated editorial slice-of-life (16:9, 1920x1080). Low-angle perspective from child eye height (60-80 cm): colorful cartoon cereal boxes, bright candy packages, chocolate with toy prizes neatly stacked within easy reach of a toddler holding a parent's hand, fun vibrant playful colors, full bleed.",
  },
  {
    filename: 'scene-07-fluorescent-lighting-hallway.jpg',
    part: 7,
    prompt: "Illustrated editorial slice-of-life (16:9, 1920x1080). Overhead perspective looking down an ultra-bright convenience store corridor: intense 5000K shadowless white fluorescent ceiling lights illuminating glossy colorful packaging on shelves, cool air conditioned atmosphere, sharp clean commercial aesthetics, full bleed.",
  },
  {
    filename: 'scene-08-cashier-queue-trap.jpg',
    part: 8,
    prompt: "Illustrated editorial slice-of-life (16:9, 1920x1080). Eye-level view from a narrow checkout line at the cash register: cashier counter surrounded by tempting impulse purchase racks overflowing with breath mints, candy bars, batteries, and a digital cashier screen offering discounted items, Dimas waiting with tired expression holding his single water bottle, full bleed.",
  },
  {
    filename: 'scene-09-three-golden-rules.jpg',
    part: 9,
    prompt: "Illustrated editorial infographic (16:9, 1920x1080). Modern clean composition illustrating 3 smart shopping rules: a smartphone screen showing a clear grocery checklist, a slim wallet with exact cash, and a direct straight walking path bypass arrow cutting through store chaos to the checkout, empowering and smart, warm clean lighting, full bleed.",
  },
  {
    filename: 'scene-10-confident-exit-outro.jpg',
    part: 10,
    prompt: "Illustrated editorial slice-of-life (16:9, 1920x1080). Dimas stepping out of the convenience store into the warm late-afternoon golden sunshine, smiling triumphantly and confidently holding just one single bottle of cold mineral water, feeling in control of his finances, bright optimistic atmosphere, full bleed.",
  },
];

async function main() {
  console.log('========================================================================');
  console.log('🎨 [FLOW MCP] Generating 10 Keyframes (16:9 Widescreen, 0 Credits)');
  console.log('========================================================================\n');

  const status = await flowClient.getStatus();
  console.log(`Connected to Google Flow Project: ${status.url}`);
  console.log(`User Plan: ${status.plan}, Credits Remaining: ${status.credits_remaining}\n`);

  for (let i = 0; i < FLOW_SCENES.length; i++) {
    const sc = FLOW_SCENES[i];
    const pubPath = path.join(KEYFRAMES_DIR, sc.filename);
    const hfPath = path.join(HF_ASSETS, sc.filename);

    if (fs.existsSync(pubPath) && fs.statSync(pubPath).size > 20000) {
      console.log(`[${i + 1}/${FLOW_SCENES.length}] ✅ Cache exists: ${sc.filename} (${(fs.statSync(pubPath).size / 1024).toFixed(0)} KB)`);
      if (!fs.existsSync(hfPath)) fs.copyFileSync(pubPath, hfPath);
      continue;
    }

    console.log(`[${i + 1}/${FLOW_SCENES.length}] 🚀 Generating Scene ${sc.part}: ${sc.filename}...`);
    try {
      const res = await flowClient.generate({
        project: PROJECT_ID,
        prompt: sc.prompt,
        type: 'image',
        aspect: '16:9',
        max_credits: 0,
      });

      if (res.task_id) {
        console.log(`   ⏳ Task ${res.task_id} queued. Waiting for Flow MCP render...`);
        const waitRes = await flowClient.waitForJob(res.task_id, 180);
        if (waitRes.finished && waitRes.files?.[0] && fs.existsSync(waitRes.files[0])) {
          fs.copyFileSync(waitRes.files[0], pubPath);
          fs.copyFileSync(waitRes.files[0], hfPath);
          console.log(`   ✅ Selesai: ${sc.filename} (${(fs.statSync(pubPath).size / 1024).toFixed(0)} KB)`);
        } else {
          console.warn(`   ⚠️ Render tidak menghasilkan file: ${waitRes.error || 'Unknown'}`);
        }
      } else if (res.files?.[0] && fs.existsSync(res.files[0])) {
        fs.copyFileSync(res.files[0], pubPath);
        fs.copyFileSync(res.files[0], hfPath);
        console.log(`   ✅ Langsung selesai: ${sc.filename}`);
      }
    } catch (err: any) {
      console.error(`   ❌ Error scene ${sc.part}:`, err.message);
    }

    // Gentle 1s breather between submissions
    await new Promise((r) => setTimeout(r, 1000));
  }

  console.log('\n🎉 Semua keyframe Google Flow selesai diproses!');
}

main().catch((e) => {
  console.error('Fatal Flow MCP Generator Error:', e);
  process.exit(1);
});
