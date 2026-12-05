import fs from 'node:fs';
import path from 'node:path';
import { flowClient } from '../lib/flowMcp/client';

const PROJECT_ID = 'ngontrak-vs-kpr-reels';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes');
fs.mkdirSync(KEYFRAMES_DIR, { recursive: true });

async function ensureCharRef(filename: string, prompt: string): Promise<string> {
  const outPath = path.join(KEYFRAMES_DIR, filename);
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 20000) {
    console.log(`✅ Character Ref cached: ${filename}`);
    return outPath;
  }
  console.log(`🎨 Generating Character Ref: ${filename}...`);
  const res = await flowClient.generate({
    project: PROJECT_ID,
    prompt,
    type: 'image',
    aspect: '9:16',
  });
  const done = await flowClient.waitForJob(res.task_id!, 240);
  if (!done.finished || !done.files?.[0] || !fs.existsSync(done.files[0])) {
    throw new Error(`Failed character ref ${filename}: ${done.error}`);
  }
  fs.copyFileSync(done.files[0], outPath);
  console.log(`   ✅ Saved Char Ref: ${filename}`);
  return outPath;
}

export async function generateFlowAgentKeyframes() {
  const storyboard = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'storyboard.json'), 'utf-8'));
  const scenes: any[] = storyboard.scenes;

  console.log('========================================================================');
  console.log(`🤖 [FLOW MCP AGENT MODE] Bulk 9:16 Storyboard (${scenes.length} Scenes)`);
  console.log('========================================================================\n');

  const st = await flowClient.getStatus();
  if (!st.inProject) {
    await flowClient.newProject('Ngontrak vs KPR 9:16 Agent');
    await new Promise((r) => setTimeout(r, 4000));
  }

  // 1. Create 2 consistent Character References (best-effort; fallback to direct Agent batch if composer UI differs)
  let references: Array<{ image: string; name: string }> | undefined;
  try {
    const refLu = await ensureCharRef(
      'ref-lu.jpg',
      'Character reference sheet portrait of Lu, a 28-year-old Indonesian office worker man, tidy short black hair, calm thoughtful expression, wearing a navy blue casual overshirt over a white t-shirt and dark chinos, 2D semi-realistic comic graphic novel noir style, clean bold ink lines, warm amber rim light, full-body grounded standing on pavement'
    );
    const refFajar = await ensureCharRef(
      'ref-fajar.jpg',
      'Character reference sheet portrait of Fajar, a 29-year-old Indonesian office colleague man, slicked-back hair, smug confident grin, wearing a crisp light-blue long-sleeve office shirt with lanyard ID badge and grey trousers, 2D semi-realistic comic graphic novel noir style, clean bold ink lines, full-body grounded standing on office floor'
    );
    references = [
      { image: refLu, name: 'Lu' },
      { image: refFajar, name: 'Fajar' },
    ];
  } catch (err: any) {
    console.log(`⚠️ Char Ref single-gen skipped (${err.message?.slice(0, 80)}), proceeding directly with Flow Agent batch...`);
  }

  // 2. Check if all shots already exist
  const missingIndices = scenes
    .map((sc, idx) => ({ sc, idx }))
    .filter(({ sc }) => {
      const p = path.join(KEYFRAMES_DIR, `shot-${String(sc.shot).padStart(2, '0')}.jpg`);
      return !fs.existsSync(p) || fs.statSync(p).size < 20000;
    });

  if (missingIndices.length === 0) {
    console.log('✅ All 13 keyframes already cached!');
    return;
  }

  // 3. Submit bulk batch via Google Flow Agent Mode
  console.log(`🚀 Submitting ${scenes.length} scenes in 1 parallel Flow Agent batch...`);
  const agentRes = await flowClient.generateAgentImages({
    project: PROJECT_ID,
    aspect_ratio: '9:16',
    ...(references ? {
      references,
      scene_references: scenes.map((sc) => (Array.isArray(sc.characters) ? sc.characters : [])),
    } : {}),
    scenes: scenes.map((sc) => sc.visualPrompt),
  });

  const jobIds = agentRes.jobs.map((j) => j.id);
  console.log(`⏳ Waiting for ${jobIds.length} Flow Agent jobs...`);
  const done = await flowClient.waitForAllJobs(jobIds, 600);

  const allFiles: string[] = done.jobs.flatMap((j) => j.files || []);
  if (done.jobs.length === 1 && allFiles.length > 1) {
    allFiles.forEach((file, idx) => {
      if (idx >= scenes.length) return;
      const shotNum = scenes[idx]?.shot ?? idx + 1;
      const filename = `shot-${String(shotNum).padStart(2, '0')}.jpg`;
      const outPath = path.join(KEYFRAMES_DIR, filename);
      if (fs.existsSync(file)) {
        fs.copyFileSync(file, outPath);
        console.log(`   ✅ Saved: ${filename}`);
      }
    });
  } else {
    done.jobs.forEach((job, idx) => {
      const shotNum = scenes[idx]?.shot ?? idx + 1;
      const filename = `shot-${String(shotNum).padStart(2, '0')}.jpg`;
      const outPath = path.join(KEYFRAMES_DIR, filename);
      const file = job.files?.[0];
      if (job.status === 'done' && file && fs.existsSync(file)) {
        fs.copyFileSync(file, outPath);
        console.log(`   ✅ Saved: ${filename}`);
      } else {
        console.error(`   ❌ Failed ${filename}: ${job.error || 'No file'}`);
      }
    });
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateFlowAgentKeyframes().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
