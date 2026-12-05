import fs from 'node:fs';
import path from 'node:path';
import { flowClient } from '../lib/flowMcp/client';

const PROJECT_ID = 'minimarket-vs-warung-kelontong-longform';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes');
const HF_WORKSPACE = path.join(ROOT_DIR, 'hyperframes-workspace', PROJECT_ID);
const HF_ASSETS = path.join(HF_WORKSPACE, 'assets');

fs.mkdirSync(KEYFRAMES_DIR, { recursive: true });
fs.mkdirSync(HF_ASSETS, { recursive: true });

interface SceneJob {
  shot: number;
  filename: string;
  prompt: string;
}

export const SCENES_16_9: SceneJob[] = [
  {
    shot: 1,
    filename: 'scene-01-street-contrast-split.jpg',
    prompt:
      'Vibrant 16:9 cinematic widescreen illustrated editorial slice-of-life (1920x1080). Street scene at night in a bustling Indonesian suburb: on the left half is a bright modern glass convenience store with cool blue fluorescent lighting and neat shelves, on the right half across the narrow street is a traditional warung kelontong with warm amber glow, hanging snack sachets, and multiple motorcycles parked outside with locals chatting. Dead-center balanced composition, graphic novel urban realism.',
  },
  {
    shot: 2,
    filename: 'scene-02-korporasi-vs-warung.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). Split close-up detail: on one side a corporate cashier hand scanning a product barcode with a red laser scanner at an automated POS terminal, on the other side a warm traditional shopkeeper hand pressing keys on a chunky vintage calculator next to a handwritten ledger. Detailed urban realism, dead-center framing.',
  },
  {
    shot: 3,
    filename: 'scene-03-anomali-akar-rumput.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). Wide perspective along an Indonesian neighbourhood street during golden hour dusk: a charismatic 28-year-old Indonesian narrator (Juragan POV) standing center street gesturing towards a bustling traditional warung kelontong across from a corporate retail store, highlighting the lively flow of local customers. Warm cinematic lighting, dead-center safe.',
  },
  {
    shot: 4,
    filename: 'scene-04-senjata-rahasia-kelontong.jpg',
    prompt:
      'Cinematic 16:9 widescreen blueprint infographic illustration (1920x1080). A top-down stylized architectural map of a dense Indonesian residential neighborhood showing walking radius circles centered on local warung kelontong stores, contrasting with the distant highway supermarket. Warm amber and dark slate blueprint aesthetic, clear information architecture, dead-center framing.',
  },
  {
    shot: 5,
    filename: 'scene-05-overhead-listrik-ac.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). Inside an empty modern convenience store at midnight: industrial ceiling air conditioning units blowing cold vapor mist, a digital three-phase electrical meter box on the wall rapidly spinning kilowatt numbers, cool clinical fluorescent lighting reflecting on white tiles, dead-center framing.',
  },
  {
    shot: 6,
    filename: 'scene-06-beban-sewa-payroll.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). The glass entrance of a corporate retail store with bold discount promotional posters on the windows, a uniformed store manager looking thoughtfully at an operations expense ledger, dusk lighting outside, dead-center framing.',
  },
  {
    shot: 7,
    filename: 'scene-07-kekakuan-kemasan-pabrik.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). High-angle shelf view in a corporate supermarket: large bulky 2-liter cooking oil bottles and rigid 10-egg transparent plastic packages sealed with corporate barcodes on metal shelves, feeling sterile and inflexible, dead-center framing.',
  },
  {
    shot: 8,
    filename: 'scene-08-dilema-tanggal-tua.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). A young Indonesian man (Dimas) in casual clothes looking down at his thin wallet in the aisle of a modern supermarket, surrounded by expensive bulk items, expressing relatable end-of-month financial hesitation, dead-center framing.',
  },
  {
    shot: 9,
    filename: 'scene-09-kekuatan-ngecer-warga.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). Inside a cozy traditional Indonesian warung kelontong: rich layers of colorful snack jars, hanging rows of sachet seasonings, tea, and shampoo under a tin roof, warm inviting amber atmosphere, dead-center framing.',
  },
  {
    shot: 10,
    filename: 'scene-10-telur-2-butir-minyak.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). A friendly Indonesian woman shopkeeper (Bu Tejo) with a warm genuine smile handing a small plastic pouch with exactly two fresh brown chicken eggs and a small pouch of cooking oil across the wooden glass counter to a neighbour, warm nostalgic lighting, dead-center framing.',
  },
  {
    shot: 11,
    filename: 'scene-11-rokok-ketengan-margin.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). Close-up of glass display jars filled with loose single cigarettes on a wooden warung counter, with a customer relaxing on a wooden bench outside lighting up in the warm evening breeze, dead-center framing.',
  },
  {
    shot: 12,
    filename: 'scene-12-perputaran-kas-harian.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). High-angle view of an open wooden cash drawer at a traditional grocery store, neatly filled with bundles of Indonesian Rupiah banknotes (5.000, 10.000, 20.000) and brass coins, symbolizing rapid daily cash turnover, dead-center framing.',
  },
  {
    shot: 13,
    filename: 'scene-13-the-sacred-kasbon-book.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). Top-down macro cinematic shot on a wooden counter: an authentic well-worn notebook with a traditional brown batik fabric cover, handwritten lists of names and amounts in blue ballpoint ink, a pen tied with red raffia string, warm golden desk lamp lighting, dead-center framing.',
  },
  {
    shot: 14,
    filename: 'scene-14-sistem-saling-percaya.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). A warm exchange of community trust: a middle-aged local mother receiving a bag of rice and noodles from the shopkeeper with mutual respectful nods, no credit cards or bank bureaucracy, pure social capital, dead-center framing.',
  },
  {
    shot: 15,
    filename: 'scene-15-retensi-modal-sosial.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). On payday evening: a smiling neighbour holding a pay envelope happily paying off their family kasbon ledger at the friendly warung kelontong, warm community bonding, dead-center framing.',
  },
  {
    shot: 16,
    filename: 'scene-16-frictionless-sandal-jepit.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). Low-angle street view tracking a resident wearing rubber flip-flops (sandal jepit) and casual sarong shorts casually strolling 10 steps down a peaceful paved neighbourhood alley straight to the neighborhood grocery store, dead-center framing.',
  },
  {
    shot: 17,
    filename: 'scene-17-biaya-tak-kasat-mata.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). Quick frictionless shopping: the resident easily buying a bottle of soy sauce from the warung counter in 30 seconds with no parking fees, no motorbike keys, and total neighborhood convenience, dead-center framing.',
  },
  {
    shot: 18,
    filename: 'scene-18-paguyuban-grosir-src.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). A modernized Indonesian warung kelontong (SRC style): well-organized bright wooden shelves, a QRIS digital payment sticker on the glass counter, and a pickup truck unloading fresh wholesale distributor goods outside, dead-center framing.',
  },
  {
    shot: 19,
    filename: 'scene-19-kenyamanan-vs-relasi.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). Panoramic street duality: on one side people in urban attire walking silently in a cool supermarket aisle, on the other side neighbours sitting on benches laughing together at the warung kelontong porch, golden twilight sky, dead-center framing.',
  },
  {
    shot: 20,
    filename: 'scene-20-closing-juragan-pov.jpg',
    prompt:
      'Cinematic 16:9 widescreen editorial illustration (1920x1080). The narrator (Juragan POV) smiling warmly directly at the viewer with a friendly welcoming gesture in front of a glowing, bustling neighborhood warung kelontong at dusk, warm community lights, cinematic finish, dead-center framing.',
  },
];

export async function generateAll169Scenes() {
  console.log('========================================================================');
  console.log('🎨 [FLOW MCP 16:9] Generating 20 Widescreen Scenes for Longform Video');
  console.log('========================================================================\n');

  for (let i = 0; i < SCENES_16_9.length; i++) {
    const sc = SCENES_16_9[i];
    const pubPath = path.join(KEYFRAMES_DIR, sc.filename);
    const hfPath = path.join(HF_ASSETS, sc.filename);

    if (fs.existsSync(pubPath) && fs.statSync(pubPath).size > 20000) {
      console.log(`[${i + 1}/20] ✅ Cache exists: ${sc.filename}`);
      if (!fs.existsSync(hfPath)) fs.copyFileSync(pubPath, hfPath);
      continue;
    }

    console.log(`[${i + 1}/20] 🚀 Submitting Flow MCP Job: ${sc.filename}...`);
    try {
      const res = await flowClient.generate({
        project: PROJECT_ID,
        prompt: sc.prompt,
        type: 'image',
        aspect: '16:9',
      });

      const taskId = res.task_id;
      if (!taskId) {
        throw new Error(`Tidak ada task_id dari Flow MCP: ${JSON.stringify(res)}`);
      }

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
    } catch (err: any) {
      console.error(`   ❌ Gagal generate ${sc.filename}: ${err.message}`);
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateAll169Scenes().catch((err) => {
    console.error('Flow generation failed:', err);
    process.exit(1);
  });
}
