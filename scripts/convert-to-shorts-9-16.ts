import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const PROJECT_ID = 'arsitektur-psikologi-ritel-10min';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const INPUT_16_9 = path.join(PUBLIC_DIR, 'arsitektur-psikologi-ritel-10min-final.mp4');
const OUTPUT_9_16 = path.join(PUBLIC_DIR, 'arsitektur-psikologi-ritel-shorts-9-16.mp4');

function resolveFfmpegBin(): string {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  return fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
}

const ffmpeg = resolveFfmpegBin();

export async function convertToShorts() {
  console.log('========================================================================');
  console.log('📱 [CONVERT TO SHORTS 9:16] Center-Safe Vertical Crop (1080x1920)');
  console.log('========================================================================\n');

  if (!fs.existsSync(INPUT_16_9)) {
    throw new Error(`File video master 16:9 tidak ditemukan: ${INPUT_16_9}`);
  }

  console.log(`Input: ${INPUT_16_9}`);
  console.log(`Output: ${OUTPUT_9_16}`);
  console.log('Mengonversi dengan filter Center Crop: crop=w=ih*9/16:h=ih:x=(iw-ow)/2:y=0,scale=1080:1920...\n');

  execFileSync(
    ffmpeg,
    [
      '-y',
      '-i', INPUT_16_9,
      '-vf', 'crop=w=ih*9/16:h=ih:x=(iw-ow)/2:y=0,scale=1080:1920:flags=lanczos',
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '18',
      '-c:a', 'copy',
      OUTPUT_9_16,
    ],
    { stdio: 'inherit' }
  );

  console.log(`\n🎉 [SUKSES] Video 9:16 Shorts Berhasil Dibuat:`);
  console.log(`   File: ${OUTPUT_9_16}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  convertToShorts().catch((err) => {
    console.error('Konversi ke Shorts gagal:', err);
    process.exit(1);
  });
}
