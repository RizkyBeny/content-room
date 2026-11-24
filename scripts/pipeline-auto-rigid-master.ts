import fs from 'node:fs';
import path from 'node:path';
import { flowClient } from '../lib/flowMcp/client';
import { SCENE_MAPPING, buildRigid20ShotsComposition, runMasterRender } from './render-rigid-20-shots-master';

const PROJECT_ID = 'arsitektur-psikologi-ritel-10min';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const RIGID_KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes-rigid');
const HF_WORKSPACE = path.join(ROOT_DIR, 'hyperframes-workspace', PROJECT_ID);
const HF_ASSETS = path.join(HF_WORKSPACE, 'assets');
const FLOW_OUT_DIR = '/Users/beny/flow-mcp-out/arsitektur-psikologi-ritel-10min';

fs.mkdirSync(RIGID_KEYFRAMES_DIR, { recursive: true });
fs.mkdirSync(HF_ASSETS, { recursive: true });

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  console.log('========================================================================');
  console.log('🔄 [AUTO PIPELINE] Monitoring Flow MCP 20 Rigid Centered Keyframes');
  console.log('========================================================================\n');

  let allDone = false;
  let iterations = 0;

  while (!allDone && iterations < 180) {
    iterations++;
    let readyCount = 0;

    for (let idx = 1; idx <= 20; idx++) {
      const mapItem = SCENE_MAPPING[idx];
      const targetPath = path.join(RIGID_KEYFRAMES_DIR, mapItem.filename);
      const targetHfPath = path.join(HF_ASSETS, mapItem.filename);
      const flowFile = path.join(FLOW_OUT_DIR, mapItem.flowScene);

      if (fs.existsSync(flowFile) && fs.statSync(flowFile).size > 20000) {
        if (!fs.existsSync(targetPath) || fs.statSync(targetPath).size !== fs.statSync(flowFile).size) {
          fs.copyFileSync(flowFile, targetPath);
          fs.copyFileSync(flowFile, targetHfPath);
          console.log(`[Collector] ✅ Shot ${idx}/20 Disimpan: ${mapItem.filename} (${(fs.statSync(flowFile).size / 1024).toFixed(0)} KB)`);
        }
        readyCount++;
      } else if (fs.existsSync(targetPath) && fs.statSync(targetPath).size > 20000) {
        readyCount++;
      }
    }

    console.log(`[Status ${new Date().toLocaleTimeString()}] ${readyCount}/20 Keyframes Siap.`);

    if (readyCount === 20) {
      allDone = true;
      break;
    }

    // Check Flow MCP status
    try {
      const status = await flowClient.callTool<{ jobs: Array<{ scene: string; status: string; id: string }> }>('status', { detailed: true });
      const active = status.jobs?.find((j) => j.status === 'running');
      if (active) {
        console.log(`   ⏳ Sedang memproses: ${active.scene} (ID: ${active.id})`);
      }
    } catch (e: any) {
      console.warn(`   ⚠️ Warning polling status: ${e.message}`);
    }

    await sleep(15000); // Poll every 15s
  }

  console.log('\n🎉 SEMUA 20 RIGID KEYFRAMES BERHASIL DISIAPKAN! Memulai Render Master...');
  await runMasterRender();
}

main().catch((err) => {
  console.error('Fatal Auto Pipeline Error:', err);
  process.exit(1);
});
