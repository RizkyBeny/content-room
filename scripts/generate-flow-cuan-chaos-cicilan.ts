import fs from 'node:fs';
import path from 'node:path';
import { flowClient } from '../lib/flowMcp/client';

const PROJECT_ID = 'cuan-chaos-cicilan-0-persen-v2';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', 'cuan-chaos-cicilan-0-persen');
const KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes');
const HF_ASSETS = path.join(ROOT_DIR, 'hyperframes-workspace', 'cuan-chaos-cicilan-0-persen', 'assets');

fs.mkdirSync(KEYFRAMES_DIR, { recursive: true });
fs.mkdirSync(HF_ASSETS, { recursive: true });

// Signature Graphic Novel Urban Realism Template (Juragan POV v4.0.0)
// Warm amber #E5A93C, charcoal #1A1D24, dead-center framing, Indonesian urban slice-of-life characters
export const CUAN_CHAOS_SCENES = [
  {
    shot: 1,
    filename: 'shot-01-hook-cicilan-0.jpg',
    prompt:
      'Vibrant 9:16 vertical illustrated editorial slice-of-life (1080x1920), detailed graphic novel urban realism, warm amber and dark charcoal lighting. A shocked 27-year-old Indonesian guy in a casual flannel shirt sitting in a cozy coffee shop holding his smartphone showing a glowing "CICILAN 0%" checkout screen that cracks into a giant neon red question mark, with bold upper-center text: "Cicilan 0% beneran gratis?". Dead-center upper-middle composition, leaving bottom third clean.',
  },
  {
    shot: 2,
    filename: 'shot-02-produk-3-juta.jpg',
    prompt:
      'Vibrant 9:16 vertical illustrated editorial slice-of-life (1080x1920), detailed graphic novel urban realism, warm amber #E5A93C rim lighting. Over-the-shoulder close-up of a young Indonesian shopper tapping his smartphone screen at an urban apartment desk, displaying a modern gadget product card priced "Rp 3.000.000" with a highlighted pill "Cicilan 0% • 12 Bulan". Expressive ink linework, dead-center upper-middle composition, leaving bottom third clean.',
  },
  {
    shot: 3,
    filename: 'shot-03-kalkulator-250rb.jpg',
    prompt:
      'Vibrant 9:16 vertical illustrated editorial slice-of-life (1080x1920), detailed graphic novel urban realism, warm golden desk lamp glow. Close-up of an Indonesian guy holding a sleek pocket calculator and smartphone showing clean numbers "Rp 250.000 / bln (12x)", while at the very bottom of the digital receipt on the phone screen tiny faint grey text reads "Biaya layanan...". Dead-center upper-middle framing, leaving bottom third clean.',
  },
  {
    shot: 4,
    filename: 'shot-04-sorot-biaya-layanan.jpg',
    prompt:
      'Vibrant 9:16 vertical illustrated editorial slice-of-life (1080x1920), detailed graphic novel urban realism, dramatic warm amber and alert red contrast. A young Indonesian man squinting closely with a magnifying glass over his smartphone digital receipt, with a glowing red underline highlighting the hidden fine-print line "+ Biaya Layanan Rp 30.000/bln". Expressive comic shading, dead-center upper-middle framing, leaving bottom third clean.',
  },
  {
    shot: 5,
    filename: 'shot-05-total-3360rb.jpg',
    prompt:
      'Vibrant 9:16 vertical illustrated editorial slice-of-life (1080x1920), detailed graphic novel urban realism, dramatic amber and red glow. The Indonesian guy looking stunned at a giant glowing red calculation floating above his phone: "Rp 280.000/bln × 12 = Rp 3.360.000" with a warning tag "Selisih Rp 360.000 (12%)". Rich graphic novel ink style, dead-center upper-middle framing, leaving bottom third clean.',
  },
  {
    shot: 6,
    filename: 'shot-06-checklist-1.jpg',
    prompt:
      'Vibrant 9:16 vertical illustrated editorial slice-of-life (1080x1920), detailed graphic novel urban realism, warm amber and emerald accents. A smart, confident 28-year-old Indonesian narrator in a dark polo shirt pointing upward toward a clean floating checklist card in the upper-center frame: "1. Cek Total Tagihan Akhir + Biaya Admin" with a bright green checkmark. Dead-center upper-middle composition, leaving bottom third clean.',
  },
  {
    shot: 7,
    filename: 'shot-07-checklist-2.jpg',
    prompt:
      'Vibrant 9:16 vertical illustrated editorial slice-of-life (1080x1920), detailed graphic novel urban realism, warm golden hour indoor cafe lighting. The confident Indonesian narrator holding up two fingers beside a clean floating checklist card in the upper-center frame highlighting item 2: "2. Bandingkan Langsung vs Harga Tunai" with a balanced scale icon. Dead-center upper-middle composition, leaving bottom third clean.',
  },
  {
    shot: 8,
    filename: 'shot-08-cta-save.jpg',
    prompt:
      'Vibrant 9:16 vertical illustrated editorial slice-of-life (1080x1920), detailed graphic novel urban realism, warm amber #E5A93C lighting. The charismatic Indonesian narrator smiling warmly while tapping a glowing golden Bookmark Save icon on a floating smartphone UI, with crisp upper-center text: "Save sebelum gajian!". Dead-center upper-middle framing, leaving bottom third clean.',
  },
  {
    shot: 9,
    filename: 'shot-09-cta-follow.jpg',
    prompt:
      'Vibrant 9:16 vertical illustrated editorial slice-of-life (1080x1920), detailed graphic novel urban realism, warm cinematic dusk lighting. The charismatic Indonesian narrator giving a friendly thumbs-up in front of a cozy urban street cafe backdrop with a glowing amber creator badge "@cuan.chaos" and "Follow" button in the upper-center frame. Dead-center upper-middle framing, leaving bottom third clean.',
  },
];

export async function generateFlowCuanChaosScenes() {
  console.log('========================================================================');
  console.log('🎨 [FLOW MCP 9:16 - Graphic Novel Urban Realism] 9 Keyframes @cuan.chaos');
  console.log('========================================================================\n');

  for (let i = 0; i < CUAN_CHAOS_SCENES.length; i++) {
    const sc = CUAN_CHAOS_SCENES[i];
    const pubPath = path.join(KEYFRAMES_DIR, sc.filename);
    const hfPath = path.join(HF_ASSETS, sc.filename);

    if (fs.existsSync(pubPath) && fs.statSync(pubPath).size > 20000) {
      console.log(`[${i + 1}/9] ✅ Cache exists: ${sc.filename}`);
      if (!fs.existsSync(hfPath)) fs.copyFileSync(pubPath, hfPath);
      continue;
    }

    console.log(`[${i + 1}/9] 🚀 Submitting Flow MCP Job: ${sc.filename}...`);
    const res = await flowClient.generate({
      project: PROJECT_ID,
      prompt: sc.prompt,
      type: 'image',
      aspect: '9:16',
    });

    const taskId = res.task_id;
    if (!taskId) throw new Error(`Tidak ada task_id: ${JSON.stringify(res)}`);

    console.log(`   Job submitted: ${taskId}. Menunggu render...`);
    const done = await flowClient.waitForJob(taskId, 180);

    if (done.finished && done.files && done.files.length > 0) {
      const generatedFile = done.files[0];
      console.log(`   ✅ Selesai: ${generatedFile}`);
      if (fs.existsSync(generatedFile)) {
        fs.copyFileSync(generatedFile, pubPath);
        fs.copyFileSync(generatedFile, hfPath);
      }
    } else if (done.error) {
      console.error(`   ⚠️ Job error: ${done.error}`);
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateFlowCuanChaosScenes().catch((err) => {
    console.error('Flow generation failed:', err);
    process.exit(1);
  });
}
