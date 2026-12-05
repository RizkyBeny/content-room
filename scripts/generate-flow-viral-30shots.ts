import fs from 'node:fs';
import path from 'node:path';
import { flowClient } from '../lib/flowMcp/client';

const PROJECT_ID = 'juragan-gerobakan-viral';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes');
fs.mkdirSync(KEYFRAMES_DIR, { recursive: true });

export async function generateFlow30Shots() {
  const storyboard = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'storyboard.json'), 'utf-8'));
  const scenes = storyboard.scenes;

  console.log('========================================================================');
  console.log(`🎨 [FLOW MCP 16:9] Generating ${scenes.length} Rapid Keyframes (Karakter Tetap Raka)`);
  console.log('========================================================================\n');

  const status = await flowClient.getStatus();
  if (!status.inProject) {
    console.log('📁 Membuka project baru di Flow Studio...');
    const proj = await flowClient.newProject('Juragan Gerobakan Viral');
    console.log(`   ✅ Project siap: ${proj.url}`);
  }

  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    const filename = `scene-${String(sc.scene).padStart(2, '0')}.jpg`;
    const outPath = path.join(KEYFRAMES_DIR, filename);

    if (fs.existsSync(outPath) && fs.statSync(outPath).size > 20000) {
      console.log(`[${i + 1}/${scenes.length}] ✅ Cache exists: ${filename}`);
      continue;
    }

    console.log(`[${i + 1}/${scenes.length}] 🚀 Submitting Flow MCP Job: ${filename}...`);
    const res = await flowClient.generate({
      project: PROJECT_ID,
      prompt: sc.visualPrompt,
      type: 'image',
      aspect: '16:9',
    });

    const taskId = res.task_id;
    if (!taskId) throw new Error(`Tidak ada task_id: ${JSON.stringify(res)}`);

    console.log(`   Job submitted: ${taskId}. Menunggu render...`);
    const done = await flowClient.waitForJob(taskId, 180);

    if (done.finished && done.files && done.files.length > 0) {
      const generatedFile = done.files[0];
      console.log(`   ✅ Selesai: ${generatedFile}`);
      if (fs.existsSync(generatedFile)) {
        fs.copyFileSync(generatedFile, outPath);
      }
    } else if (done.error) {
      console.error(`   ⚠️ Job error: ${done.error}`);
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateFlow30Shots().catch((err) => {
    console.error('Flow 30-shots generation failed:', err);
    process.exit(1);
  });
}
