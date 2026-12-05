import fs from 'node:fs';
import path from 'node:path';
import { flowClient } from '../lib/flowMcp/client';

const PROJECT_ID = 'reels-gerobakan-viral';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes');
fs.mkdirSync(KEYFRAMES_DIR, { recursive: true });

export async function generateFlowReelsKeyframes() {
  const storyboard = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'storyboard.json'), 'utf-8'));
  const scenes = storyboard.scenes;

  console.log('========================================================================');
  console.log(`🎨 [FLOW MCP 9:16] Generating ${scenes.length} Native Portrait Keyframes`);
  console.log('========================================================================\n');

  const status = await flowClient.getStatus();
  console.log('Flow Status:', JSON.stringify(status));
  await flowClient.newProject('Reels Gerobakan Viral');

  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    const filename = `shot-${String(sc.shot).padStart(2, '0')}.jpg`;
    const outPath = path.join(KEYFRAMES_DIR, filename);

    if (fs.existsSync(outPath) && fs.statSync(outPath).size > 20000) {
      console.log(`[${i + 1}/${scenes.length}] ✅ Cache exists: ${filename}`);
      continue;
    }

    console.log(`[${i + 1}/${scenes.length}] 🚀 Submitting Flow MCP 9:16: ${filename}...`);
    const res = await flowClient.generate({
      project: PROJECT_ID,
      prompt: sc.visualPrompt,
      type: 'image',
      aspect: '9:16',
    });

    const done = await flowClient.waitForJob(res.task_id!, 240);
    if (done.finished && done.files?.[0] && fs.existsSync(done.files[0])) {
      fs.copyFileSync(done.files[0], outPath);
      console.log(`   ✅ Saved: ${filename}`);
    } else {
      throw new Error(`Flow job failed for ${filename}: ${done.error}`);
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateFlowReelsKeyframes().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
