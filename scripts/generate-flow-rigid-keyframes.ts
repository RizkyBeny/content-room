import fs from 'node:fs';
import path from 'node:path';
import { flowClient } from '../lib/flowMcp/client';

const PROJECT_ID = 'arsitektur-psikologi-ritel-10min';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes-rigid');
const HF_WORKSPACE = path.join(ROOT_DIR, 'hyperframes-workspace', PROJECT_ID);
const HF_ASSETS = path.join(HF_WORKSPACE, 'assets');

fs.mkdirSync(KEYFRAMES_DIR, { recursive: true });
fs.mkdirSync(HF_ASSETS, { recursive: true });

export interface RigidScene {
  sentenceIdx: number;
  filename: string;
  topic: string;
  prompt: string;
}

export const RIGID_SCENES: RigidScene[] = [
  {
    sentenceIdx: 1,
    filename: 'rigid-01-niat-beli-air-center.jpg',
    topic: 'Niat Beli Air 4K',
    prompt:
      'Illustrated editorial slice-of-life (16:9, 1920x1080). Centered composition, main subject dead-center, safe for 9:16 vertical crop. A 27-year-old Indonesian man Dimas in a casual navy polo shirt standing in the direct center of the frame on the sidewalk outside a brightly lit convenience store at dusk, looking down at a single cold transparent plastic water bottle in his hand with a thirsty, simple expression. Warm evening street glow, balanced symmetrical background, full bleed.',
  },
  {
    sentenceIdx: 2,
    filename: 'rigid-02-struk-kasir-boncos-center.jpg',
    topic: 'Struk Kasir 70K',
    prompt:
      'Illustrated editorial slice-of-life (16:9, 1920x1080). Centered composition, main subject dead-center, safe for 9:16 vertical crop. Close-up medium shot centered of the Indonesian man holding an absurdly long, comical printed store receipt cascading down from his hands in the center of the frame, holding a shopping bag filled with snacks, mouth open in disbelief and shock. Background of glass store entrance softly blurred, cinematic warm comic lighting, full bleed.',
  },
  {
    sentenceIdx: 3,
    filename: 'rigid-03-gruen-effect-mind-center.jpg',
    topic: 'The Gruen Effect',
    prompt:
      "Illustrated editorial infographic (16:9, 1920x1080). Centered composition, focal subject dead-center, safe for 9:16 vertical crop. Conceptual art: A stylized human silhouette head in profile centered in the frame, with the brain glowing like a golden glowing supermarket floor plan with tiny aisle paths and neon arrows, title text 'THE GRUEN EFFECT' hovering above the brain, dark elegant studio backdrop, full bleed.",
  },
  {
    sentenceIdx: 4,
    filename: 'rigid-04-victor-gruen-blueprint-center.jpg',
    topic: 'Victor Gruen 1956',
    prompt:
      'Illustrated editorial slice-of-life (16:9, 1920x1080). Centered composition, focal subject dead-center, safe for 9:16 vertical crop. A large glowing architectural drafting table in the center with a detailed blueprint of a retail supermarket layout illuminated with golden neon gridlines, compass and ruler centered on the blueprint, retro-modern 1950s architectural studio setting, warm sepia and cyan contrast, full bleed.',
  },
  {
    sentenceIdx: 5,
    filename: 'rigid-05-decompression-zone-foyer-center.jpg',
    topic: 'Zona Dekompresi 1.5M',
    prompt:
      "Illustrated editorial slice-of-life (16:9, 1920x1080). Symmetrical one-point perspective, centered composition, safe for 9:16 vertical crop. Automatic glass sliding doors of a modern convenience store wide open in the direct center, revealing an empty, clean, uncluttered entryway mat and floor with glowing floor markers '1.5 METERS TRANSITION ZONE', cool mist breeze, full bleed.",
  },
  {
    sentenceIdx: 6,
    filename: 'rigid-06-pupil-ac-adaptation-center.jpg',
    topic: 'Adaptasi Mata & Suhu',
    prompt:
      'Illustrated editorial slice-of-life (16:9, 1920x1080). Centered composition, main character dead-center, safe for 9:16 vertical crop. A male shopper walking in through the center entrance, eyes squinting softly as pupils adjust from daylight to bright 5000K store lights, feeling the soothing gust of cold air conditioning on his face, slowing his footsteps, centered frontal camera angle, full bleed.',
  },
  {
    sentenceIdx: 7,
    filename: 'rigid-07-kulkas-belakang-center.jpg',
    topic: 'Kulkas Air di Belakang',
    prompt:
      'Illustrated editorial slice-of-life (16:9, 1920x1080). Symmetrical one-point perspective, centered composition, safe for 9:16 vertical crop. Looking straight down the central store aisle directly at the rear wall: large glass beverage refrigerators glowing with vibrant icy blue light, stocked with neat rows of water bottles and milk cartons, illuminated cleanly in center, full bleed.',
  },
  {
    sentenceIdx: 8,
    filename: 'rigid-08-anchor-products-maze-center.jpg',
    topic: 'Labirin Anchor Products',
    prompt:
      'Illustrated editorial slice-of-life (16:9, 1920x1080). Centered composition, main subject dead-center, safe for 9:16 vertical crop. A top-down isometric view of a shopper navigating a retail store maze in the center of the frame, with bright yellow neon promotional arrows and discount signs on both sides leading through twists and turns towards the glowing back corner, full bleed.',
  },
  {
    sentenceIdx: 9,
    filename: 'rigid-09-eye-level-gondola-center.jpg',
    topic: 'Eye-Level is Buy-Level',
    prompt:
      'Illustrated editorial slice-of-life (16:9, 1920x1080). Symmetrical centered front-facing view of a supermarket gondola display shelf, safe for 9:16 vertical crop. The middle shelf tier at exactly eye-level (120-150 cm) is illuminated with a bright golden spotlight, overflowing with premium colorful snack bags, while the top and bottom shelves remain dimmer, bold graphic annotations in center, full bleed.',
  },
  {
    sentenceIdx: 10,
    filename: 'rigid-10-listing-fee-brand-war-center.jpg',
    topic: 'Perang Listing Fee',
    prompt:
      "Illustrated editorial infographic (16:9, 1920x1080). Centered composition, focal subject dead-center, safe for 9:16 vertical crop. A large premium snack bag centered on a golden pedestal shelf with a dramatic glowing golden seal badge stamped 'PREMIUM LISTING FEE: APPROVED', stacks of rupiah banknotes subtly blurred underneath, high contrast corporate retail battle theme, full bleed.",
  },
  {
    sentenceIdx: 11,
    filename: 'rigid-11-kids-cereal-shelf-center.jpg',
    topic: 'Rak Anak 60 cm',
    prompt:
      "Illustrated editorial slice-of-life (16:9, 1920x1080). Low-angle perspective looking straight ahead, centered composition, safe for 9:16 vertical crop. Supermarket shelf at low knee-height (60 cm) packed with cute colorful cartoon animal cereal boxes and toy surprises, a young child's hand reaching out towards the center box, vibrant playful candy store colors, full bleed.",
  },
  {
    sentenceIdx: 12,
    filename: 'rigid-12-budget-items-hidden-center.jpg',
    topic: 'Barang Murah di Dasar',
    prompt:
      'Illustrated editorial slice-of-life (16:9, 1920x1080). Centered composition, main character dead-center, safe for 9:16 vertical crop. The Indonesian man crouching down low on his knees in the center aisle to reach a plain white bulk value pack on the bottom shelf near the floor, looking focused, clean dramatic lighting on the crouching figure, full bleed.',
  },
  {
    sentenceIdx: 13,
    filename: 'rigid-13-warm-bakery-lighting-center.jpg',
    topic: 'Lampu Kuning Bakery',
    prompt:
      'Illustrated editorial slice-of-life (16:9, 1920x1080). Centered composition, safe for 9:16 vertical crop. A beautiful centered glass bakery display case bathed in delicious warm golden halogen lighting (2700K), displaying golden-brown croissants, artisan bread loaves, and pastries that look irresistible and steaming fresh, cozy appetizing glow in center, full bleed.',
  },
  {
    sentenceIdx: 14,
    filename: 'rigid-14-coffee-scent-hunger-center.jpg',
    topic: 'Aroma Kopi Pemicu Lapar',
    prompt:
      'Illustrated editorial slice-of-life (16:9, 1920x1080). Centered composition, main character dead-center, safe for 9:16 vertical crop. A modern automatic coffee machine and hot pastry warmer in the center, with visible swirling golden aroma scent waves drifting gracefully towards a customer in center who inhales with a tempted smile, warm ambient lighting, full bleed.',
  },
  {
    sentenceIdx: 15,
    filename: 'rigid-15-cashier-queue-fatigue-center.jpg',
    topic: 'Decision Fatigue di Kasir',
    prompt:
      "Illustrated editorial slice-of-life (16:9, 1920x1080). Centered point-of-view, safe for 9:16 vertical crop. Waiting in line at the grocery checkout counter, looking directly at the cashier register in the center, surrounded on both left and right by compact spinner racks packed with mints, chocolates, and batteries, subtle 'brain fatigue' glow above shopper's head, full bleed.",
  },
  {
    sentenceIdx: 16,
    filename: 'rigid-16-tebus-murah-cashier-center.jpg',
    topic: 'Taktik Tebus Murah',
    prompt:
      "Illustrated editorial slice-of-life (16:9, 1920x1080). Centered composition, safe for 9:16 vertical crop. Friendly cashier behind the counter in the center smiling while holding up a special promotional discount chocolate bar and cooking oil with a glowing tag 'TEBUS MURAH +5000', scanner beep light flashing, impulse purchase trap moment, full bleed.",
  },
  {
    sentenceIdx: 17,
    filename: 'rigid-17-retail-science-brilliant-center.jpg',
    topic: 'Sains Bisnis Brilian',
    prompt:
      'Illustrated editorial artwork (16:9, 1920x1080). Symmetrical centered composition, safe for 9:16 vertical crop. A modern convenience store building rendered with transparent architectural cross-section walls, with elegant golden mathematical formulas, psychology flowcharts, and glowing geometric layout vectors hovering gracefully above it in center, analytical mastermind aesthetic, full bleed.',
  },
  {
    sentenceIdx: 18,
    filename: 'rigid-18-rule-checklist-phone-center.jpg',
    topic: 'Aturan 1: Catatan Belanja',
    prompt:
      'Illustrated editorial slice-of-life (16:9, 1920x1080). Centered composition, focal subject dead-center, safe for 9:16 vertical crop. Close-up centered of two hands holding a modern smartphone, screen displaying a neat minimalist grocery shopping checklist with checked green checkboxes for Air Mineral and Kopi, no distractions, crisp clean aesthetic, full bleed.',
  },
  {
    sentenceIdx: 19,
    filename: 'rigid-19-rule-wallet-budget-center.jpg',
    topic: 'Aturan 2: Batasi Saldo & Uang Pas',
    prompt:
      'Illustrated editorial slice-of-life (16:9, 1920x1080). Centered composition, focal subject dead-center, safe for 9:16 vertical crop. Top-down centered flat-lay of a slim brown leather wallet with exact crisp cash banknotes neatly tucked inside and a single payment card, surrounded by minimalist clean wooden surface, discipline and financial control concept, full bleed.',
  },
  {
    sentenceIdx: 20,
    filename: 'rigid-20-outro-confident-dimas-center.jpg',
    topic: 'Outro: Belanja Sadar Finansial',
    prompt:
      'Illustrated editorial slice-of-life (16:9, 1920x1080). Centered composition, main character dead-center, safe for 9:16 vertical crop. Medium portrait centered of the 27-year-old Indonesian man Dimas standing outside under bright warm golden sunlight, smiling warmly and confidently directly at the camera, holding up a single bottle of water with a thumbs-up, interactive speech bubble centered above, full bleed.',
  },
];

export async function generateRigidKeyframes() {
  console.log('========================================================================');
  console.log('🎨 [RIGID KEYFRAMES] Generating 20 Centered Keyframes (Flow MCP)');
  console.log('   (Dead-Center Framing • 9:16 Shorts Safe • 1 Keyframe per Sentence)');
  console.log('========================================================================\n');

  const status = await flowClient.getStatus();
  console.log(`User Plan: ${status.plan}, Credits: ${status.credits_remaining}\n`);

  for (let i = 0; i < RIGID_SCENES.length; i++) {
    const sc = RIGID_SCENES[i];
    const pubPath = path.join(KEYFRAMES_DIR, sc.filename);
    const hfPath = path.join(HF_ASSETS, sc.filename);

    if (fs.existsSync(pubPath) && fs.statSync(pubPath).size > 20000) {
      console.log(`[${i + 1}/20] ✅ Cache exists: ${sc.filename} (${(fs.statSync(pubPath).size / 1024).toFixed(0)} KB)`);
      if (!fs.existsSync(hfPath)) fs.copyFileSync(pubPath, hfPath);
      continue;
    }

    console.log(`[${i + 1}/20] 🚀 Generating Scene ${sc.sentenceIdx}: ${sc.topic}...`);
    try {
      const res = await flowClient.generate({
        project: PROJECT_ID,
        prompt: sc.prompt,
        type: 'image',
        aspect: '16:9',
      });

      const taskId = res.task_id;
      if (!taskId) {
        console.warn(`[${i + 1}/20] ⚠️ No task_id returned. Skipping.`);
        continue;
      }

      console.log(`   Task queued: ${taskId}. Waiting for completion...`);
      const waitRes = await flowClient.waitForJob(taskId, 120);
      const job = waitRes.jobs?.find((j) => j.id === taskId) || waitRes.jobs?.[0];
      const doneFile = job?.files?.[0];

      if (doneFile && fs.existsSync(doneFile)) {
        fs.copyFileSync(doneFile, pubPath);
        fs.copyFileSync(doneFile, hfPath);
        console.log(`   ✅ Saved: ${sc.filename} (${(fs.statSync(pubPath).size / 1024).toFixed(0)} KB)`);
      } else {
        console.warn(`   ⚠️ File hasil tidak ditemukan untuk task ${taskId}`);
      }
    } catch (err: any) {
      console.error(`   ❌ Gagal generate scene ${sc.sentenceIdx}: ${err.message}`);
    }
  }

  console.log('\n🎉 [SELESAI] Semua 20 Rigid Keyframes terpusat telah disiapkan!');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateRigidKeyframes().catch((err) => {
    console.error('Rigid generation failed:', err);
    process.exit(1);
  });
}
