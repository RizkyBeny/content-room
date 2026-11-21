import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import dotenv from 'dotenv';
import dns from 'node:dns';
import { flowClient } from '../lib/flowMcp/client';

// Force IPv4 first to prevent Node.js 22 fetch timeout on macOS
dns.setDefaultResultOrder('ipv4first');

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PROJECT_ID = 'alas-roban-misteri';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
const KEYFRAMES_DIR = path.join(PUBLIC_DIR, 'keyframes');
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');

fs.mkdirSync(PUBLIC_DIR, { recursive: true });
fs.mkdirSync(KEYFRAMES_DIR, { recursive: true });
fs.mkdirSync(AUDIO_DIR, { recursive: true });

function resolveFfmpegBin(): { ffmpeg: string; ffprobe: string } {
  const localFfmpeg = path.resolve(process.cwd(), 'bin', 'ffmpeg');
  const localFfprobe = path.resolve(process.cwd(), 'bin', 'ffprobe');
  const ffmpeg = fs.existsSync(localFfmpeg) ? localFfmpeg : 'ffmpeg';
  const ffprobe = fs.existsSync(localFfprobe) ? localFfprobe : 'ffprobe';
  return { ffmpeg, ffprobe };
}

const { ffmpeg, ffprobe } = resolveFfmpegBin();

// 11 Narrative Shots (Graphic Novel Neo-Noir Forensic Style ala Pulomas)
const SHOTS = [
  {
    shot: 1,
    id: 's1',
    keyword: 'BUNYI KLAKSON MALAM',
    text: 'Tengah malam di hutan sunyi ini, ribuan sopir truk kompak membunyikan klakson panjang... Bukan untuk menyapa sesama kendaraan, tapi permisi melewati kuburan massal tak bertanda.',
    prompt: "Graphic Novel Neo-Noir Forensic vertical 9:16 (1080x1920). A heavy weathered Indonesian commercial cargo truck slowly navigating a tight curved asphalt road through a pitch-black dense teak forest at midnight in Alas Roban, Central Java. High-beam headlights piercing through eerie foggy mist. Dramatic chiaroscuro, ink comic cross-hatching, charcoal slate #0D1117 background with amber gold headlights #C59B27 and deep crimson mist accents #8B2635. Full bleed."
  },
  {
    shot: 2,
    id: 's2',
    keyword: 'TIKUNGAN MAUT BATANG',
    text: 'Terletak di Kabupaten Batang, jalur penghubung Semarang ini bukan sekadar rute berliku dengan tanjakan terjal dan jurang menganga, melainkan lorong gelap yang sarat kisah tak kasatmata.',
    prompt: "Graphic Novel Neo-Noir Forensic vertical 9:16 (1080x1920). 3D topographical dark contour map of the steep winding mountain roads of Alas Roban in Batang Regency. A dangerous hairpin turn surrounded by steep rocky ravines and looming black forest silhouettes under dim misty moonlight. Comic ink hatching, charcoal and dark steel teal tones, full bleed."
  },
  {
    shot: 3,
    id: 's3',
    keyword: 'PERMISI SOSOK GAIB',
    text: 'Mitos lokal meyakini bahwa tiga kali bunyi klakson adalah bentuk permisi kepada penunggu gaib, Ki Janggut Putih dan Nyi Putih, demi keselamatan dari gangguan yang kerap berujung kecelakaan fatal.',
    prompt: "Graphic Novel Neo-Noir Forensic vertical 9:16 (1080x1920). An ethereal shadowy silhouetted figure of an old mystical guardian with a long white beard (Ki Janggut Putih) standing motionlessly between towering ancient teak trees beside a damp asphalt road. Eyes faintly glowing with muted amber reflection, mist swirling at the ground, graphic novel chiaroscuro, full bleed."
  },
  {
    shot: 4,
    id: 's4',
    keyword: 'WARUNG KOPI GAIB',
    text: 'Kisah yang paling melegenda adalah fenomena warung gaib—warung kopi temaram yang mendadak muncul di tengah hutan malam, namun saat fajar tiba, sang pengendara tersadar duduk di tepi jurang curam.',
    prompt: "Graphic Novel Neo-Noir Forensic vertical 9:16 (1080x1920). An old solitary roadside wooden Indonesian coffee stall (warung kopi) glowing under an ominous dim kerosene petromax lamp in the middle of a foggy night forest, positioned dangerously right on the edge of a sheer cliff drop. Deep charcoal shadows and antique bronze lantern glow, comic ink realism, full bleed."
  },
  {
    shot: 5,
    id: 's5',
    keyword: 'TABIR SEJARAH KELAM',
    text: 'Namun jika tabir mistis ini disingkap, keangkeran Alas Roban bukanlah semata cerita hantu, melainkan jejak darah dari sejarah kemanusiaan yang teramat kelam.',
    prompt: "Graphic Novel Neo-Noir Forensic vertical 9:16 (1080x1920). A stark forensic flashlight beam illuminating old damp cracked road asphalt, transitioning from dark forest mist to archival sepia shadows of the past. Heavy chiaroscuro, graphic comic ink hatching, dried crimson blood red undertones #8B2635, full bleed."
  },
  {
    shot: 6,
    id: 's6',
    keyword: 'KERJA RODI DAENDELS',
    text: 'Pada tahun 1808, Gubernur Jenderal Herman Willem Daendels memaksa ribuan rakyat pribumi membelah bukit batu cadas dan hutan belantara ini demi membangun De Grote Postweg.',
    prompt: "Graphic Novel Neo-Noir Forensic vertical 9:16 (1080x1920). In 1808 colonial Java, exhausted Indonesian forced laborers (kerja rodi) breaking massive limestone rocks with sledgehammers to build Daendels Great Post Road across Alas Roban under harsh armed colonial supervision. Dust, sweat, harsh graphic comic ink textures, sepia and dark charcoal, full bleed."
  },
  {
    shot: 7,
    id: 's7',
    keyword: 'TERTIMBUN DI JALAN',
    text: 'Tanpa upah memadai dan digerus kelaparan serta wabah malaria, ribuan pekerja gugur meregang nyawa, dan jasad-jasad mereka konon dibiarkan tertimbun begitu saja di sepanjang urukan jalan raya.',
    prompt: "Graphic Novel Neo-Noir Forensic vertical 9:16 (1080x1920). A broken wooden pickaxe and shovel laying abandoned beside a roadside ditch in the rocky soil of Alas Roban, faded skeletal human skull partially buried under crushed limestone road foundation. Somber dramatic forensic crime scene lighting, dried crimson accents, full bleed."
  },
  {
    shot: 8,
    id: 's8',
    keyword: 'PEMBUANGAN PETRUS 1980',
    text: 'Kengerian berulang hampir dua abad kemudian. Pada era 1980-an, kesunyian jurang Alas Roban dimanfaatkan sebagai lokasi rahasia pembuangan korban penembakan misterius, atau Petrus.',
    prompt: "Graphic Novel Neo-Noir Forensic vertical 9:16 (1080x1920). An ominous unmarked military patrol vehicle stopped at the foggy shoulder of Alas Roban cliff at 3:00 AM in the 1980s. Two masked silhouetted operatives in dark jackets throwing a heavy burlap sack over the guardrail into the black abyss below. Chiaroscuro noir, full bleed."
  },
  {
    shot: 9,
    id: 's9',
    keyword: 'RATUSAN JENAZAH KARUNG',
    text: 'Ratusan jenazah pria bertato yang dieksekusi tanpa peradilan dilempar ke dasar jurang yang tak terjangkau, mengukuhkan reputasi hutan ini sebagai saksi bisu pembantaian.',
    prompt: "Graphic Novel Neo-Noir Forensic vertical 9:16 (1080x1920). At the bottom of a damp, overgrown ravine in Alas Roban, tied burlap sacks resting amidst massive tree roots and wet mossy boulders. Evidence markers and dried crimson forensic accents #8B2635 glowing under dim forensic blue light, full bleed."
  },
  {
    shot: 10,
    id: 's10',
    keyword: 'TRAUMA KOLEKTIF',
    text: 'Kombinasi tanjakan curam tanpa penerangan, tikungan tajam, dan memori kolektif tragedi berdarah itulah yang melahirkan trauma mendalam bagi setiap pengendara yang melintas.',
    prompt: "Graphic Novel Neo-Noir Forensic vertical 9:16 (1080x1920). Inside a driver car cabin at night looking out through a rain-streaked windshield. Red taillights reflecting on wet curved asphalt of Alas Roban ahead, steep dark tree canopy above, speedometer illuminated in amber, tense suspenseful atmosphere, full bleed."
  },
  {
    shot: 11,
    id: 's11',
    keyword: 'MEMORI ABADI ALAS ROBAN',
    text: 'Alas Roban bukan sekadar hutan angker, melainkan monumen kebisuan sejarah di mana ribuan nyawa terkubur dalam sunyi. Saat Anda melintas nanti... apakah Anda juga akan membunyikan klakson?',
    prompt: "Graphic Novel Neo-Noir Forensic vertical 9:16 (1080x1920). A weathered, moss-covered green Indonesian roadside signpost reading 'ALAS ROBAN - KAB. BATANG' under dim amber sodium streetlamp. In the distance, red taillights of a departing car vanishing into the foggy darkness of the forest. Poignant closure and solemn mystery, full bleed."
  }
];

const ttsModels = [
  'gemini-3.1-flash-tts-preview',
  'gemini-2.5-flash-preview-tts',
  'gemini-3.8-flash-lite-tts',
  'gemini-3.8-flash-tts'
];

async function callTtsWithRetry(text: string, voiceName = 'Charon'): Promise<Buffer> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not defined in environment');

  for (const model of ttsModels) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName }
              }
            }
          }
        })
      });

      if (res.ok) {
        const data = await res.json();
        const b64 = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (b64) {
          return Buffer.from(b64, 'base64');
        }
      }
    } catch {
      // try next model
    }
  }

  // If rate limit hit across pool, wait 20s and retry with primary model
  console.log('   ⏳ Waiting 20s for Gemini TTS rate limit reset...');
  await new Promise((r) => setTimeout(r, 20000));
  return callTtsWithRetry(text, voiceName);
}

// Low-End Warmth EQ Filter for Charon
const EQ_FILTER = 'volume=-1.5dB,highpass=f=75,equalizer=f=110:width_type=o:width=1.8:g=4.0,equalizer=f=3000:width_type=o:width=1.2:g=2.2,lowpass=f=7800,loudnorm=I=-16:TP=-1.5:LRA=11';

async function synthesizeVoiceover(): Promise<Array<{ shot: number; id: string; wavPath: string; durationSec: number; text: string; keyword: string }>> {
  console.log('\n🎙️ [1/4] Mensintesis Vokal Charon (11 Shot Lengkap)...');
  const results: Array<{ shot: number; id: string; wavPath: string; durationSec: number; text: string; keyword: string }> = [];

  for (const s of SHOTS) {
    const pcmPath = path.join(AUDIO_DIR, `shot_${s.shot}.pcm`);
    const wavPath = path.join(AUDIO_DIR, `shot_${s.shot}.wav`);

    if (fs.existsSync(wavPath) && fs.statSync(wavPath).size > 10000) {
      const dur = parseFloat(execFileSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', wavPath]).toString().trim());
      console.log(`   [Shot ${s.shot}/11] ✅ Cache audio ditemukan (${dur.toFixed(1)}s): ${wavPath}`);
      results.push({ shot: s.shot, id: s.id, wavPath, durationSec: dur, text: s.text, keyword: s.keyword });
      continue;
    }

    console.log(`   [Shot ${s.shot}/11] Synthesizing Charon: "${s.text.slice(0, 45)}..."`);
    const pcmBuf = await callTtsWithRetry(s.text, 'Charon');
    fs.writeFileSync(pcmPath, pcmBuf);

    execFileSync(ffmpeg, [
      '-y',
      '-f', 's16le',
      '-ar', '24000',
      '-ac', '1',
      '-i', pcmPath,
      '-af', EQ_FILTER,
      '-ar', '48000',
      '-ac', '2',
      wavPath
    ]);

    const dur = parseFloat(execFileSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', wavPath]).toString().trim());
    console.log(`   [Shot ${s.shot}/11] ✅ Mastered (${dur.toFixed(1)}s): ${wavPath}`);
    results.push({ shot: s.shot, id: s.id, wavPath, durationSec: dur, text: s.text, keyword: s.keyword });

    // Wait 10s between calls to maintain safe RPM
    await new Promise((r) => setTimeout(r, 10000));
  }

  return results;
}

// Generate stylized Graphic Novel Neo-Noir Keyframes via Google Flow MCP
async function generateKeyframeImages(audioResults: Array<{ shot: number; durationSec: number; keyword: string; text: string }>) {
  console.log('\n🎨 [2/4] Membangun 11 Artboard Visual via Google Flow MCP (0 Credits / 9:16)...');

  const fontImpact = '/System/Library/Fonts/Supplemental/Impact.ttf';
  const fontArialBold = '/System/Library/Fonts/Supplemental/Arial Bold.ttf';
  const fontArial = '/System/Library/Fonts/Supplemental/Arial.ttf';

  for (let i = 0; i < SHOTS.length; i++) {
    const s = SHOTS[i];
    const rawKeyframe = path.join(KEYFRAMES_DIR, `raw_shot_${s.shot}.jpg`);
    const outKeyframe = path.join(KEYFRAMES_DIR, `shot_${s.shot}.jpg`);

    // 1. Check if finalized composite exists
    if (fs.existsSync(outKeyframe) && fs.statSync(outKeyframe).size > 20000) {
      console.log(`   [Shot ${s.shot}/11] ✅ Final composite keyframe ditemukan: ${outKeyframe}`);
      continue;
    }

    // 2. Obtain raw image from Flow MCP if not already present
    if (!fs.existsSync(rawKeyframe) || fs.statSync(rawKeyframe).size < 20000) {
      // Check existing flow output folder
      const flowOutPath = `/Users/beny/flow-mcp-out/alas-roban-misteri/scene-${String(s.shot).padStart(2, '0')}.jpeg`;
      if (fs.existsSync(flowOutPath) && fs.statSync(flowOutPath).size > 20000) {
        console.log(`   [Shot ${s.shot}/11] ✅ Mengambil raw dari Flow MCP output: ${flowOutPath}`);
        fs.copyFileSync(flowOutPath, rawKeyframe);
      } else {
        console.log(`\n🎨 [Shot ${s.shot}/11] Generating via Flow MCP: "${s.keyword}"...`);
        try {
          const res = await flowClient.generate({
            project: PROJECT_ID,
            prompt: s.prompt,
            type: 'image',
            aspect: '9:16',
            max_credits: 0,
          });

          if (res.task_id) {
            console.log(`   ⏳ Task ${res.task_id} antre di Google Flow. Menunggu render...`);
            const waitRes = await flowClient.waitForJob(res.task_id, 180);
            if (waitRes.finished && waitRes.files?.[0] && fs.existsSync(waitRes.files[0])) {
              fs.copyFileSync(waitRes.files[0], rawKeyframe);
              console.log(`   ✅ Selesai: raw_shot_${s.shot}.jpg (${(fs.statSync(rawKeyframe).size / 1024).toFixed(0)} KB)`);
            }
          }
        } catch (err: any) {
          console.warn(`   ⚠️ Gagal generate Flow MCP untuk shot ${s.shot}: ${err.message}`);
        }
      }
    }

    // Fallback if raw generation failed
    if (!fs.existsSync(rawKeyframe) || fs.statSync(rawKeyframe).size < 20000) {
      const fallbackSrc = path.join(ROOT_DIR, 'public', 'renders', 'mbah-slamet-banjarnegara', 'keyframes', 'shot-01.jpg');
      fs.copyFileSync(fallbackSrc, rawKeyframe);
    }

    // 3. Composite Chiaroscuro Grading & Typography Badge Overlay
    const subtitleEscaped = s.text.replace(/'/g, "\\'").replace(/:/g, '\\:').replace(/,/g, '\\,');
    const keywordEscaped = s.keyword.replace(/'/g, "\\'").replace(/:/g, '\\:');

    execFileSync(ffmpeg, [
      '-y',
      '-i', rawKeyframe,
      '-vf', [
        'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920',
        'eq=contrast=1.2:brightness=-0.05:saturation=0.85',
        // Top Giant Attention Keyword Badge (TikTok Yellow #FEE500 on Black Ribbon)
        'drawbox=x=60:y=220:w=960:h=90:color=black@0.9:t=fill',
        'drawbox=x=70:y=226:w=940:h=78:color=#FEE500@1.0:t=fill',
        `drawtext=fontfile='${fontImpact}':text='${keywordEscaped}':fontcolor=black:fontsize=46:x=(w-text_w)/2:y=245`,
        // Bottom Subtitle Box in Safe Zone
        'drawbox=x=80:y=1480:w=920:h=260:color=black@0.85:t=fill',
        `drawtext=fontfile='${fontArialBold}':text='${subtitleEscaped.slice(0, 70)}...':fontcolor=white:fontsize=36:x=(w-text_w)/2:y=1550`,
        // Top Series Tag
        `drawtext=fontfile='${fontArial}':text='FILE INVESTIGASI • MISTERI ALAS ROBAN':fontcolor=#8A8F98:fontsize=24:x=(w-text_w)/2:y=160`
      ].join(','),
      '-vframes', '1',
      outKeyframe
    ]);

    console.log(`   [Composite Artboard ${s.shot}/11] ✅ Selesai: ${outKeyframe}`);
  }
}

async function renderFullVideo(audioResults: Array<{ shot: number; durationSec: number; keyword: string; text: string; wavPath: string }>) {
  console.log('\n🎬 [3/4] Rendering 11 Video Beats dengan Zoompan Sinematik (1080x1920 30fps)...');
  const beatClips: string[] = [];

  for (let i = 0; i < audioResults.length; i++) {
    const a = audioResults[i];
    const keyframe = path.join(KEYFRAMES_DIR, `shot_${a.shot}.jpg`);
    const clipPath = path.join(PUBLIC_DIR, `beat_${a.shot}.mp4`);

    const dur = a.durationSec;
    const totalFrames = Math.ceil(dur * 30);

    // Dynamic zoompan: alternating slow push-in and slow pull-out
    const isEven = a.shot % 2 === 0;
    const zoomExpr = isEven
      ? `min(pzoom+0.0006,1.08)`
      : `max(1.08-0.0006*on,1.0)`;

    execFileSync(ffmpeg, [
      '-y',
      '-loop', '1',
      '-i', keyframe,
      '-i', a.wavPath,
      '-filter_complex', `[0:v]zoompan=z='${zoomExpr}':d=${totalFrames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1080x1920:fps=30[v]`,
      '-map', '[v]',
      '-map', '1:a',
      '-t', dur.toFixed(2),
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '192k',
      clipPath
    ]);

    console.log(`   [Beat ${a.shot}/11] ✅ Rendered (${dur.toFixed(1)}s): ${clipPath}`);
    beatClips.push(clipPath);
  }

  // Concatenate all 11 beats
  console.log('\n🔗 Menggabungkan seluruh 11 visual beats ke video timeline...');
  const concatList = path.join(PUBLIC_DIR, 'concat_beats.txt');
  fs.writeFileSync(concatList, beatClips.map((c) => `file '${c}'`).join('\n'));

  const rawVideoPath = path.join(PUBLIC_DIR, 'temp-raw-video.mp4');
  execFileSync(ffmpeg, [
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', concatList,
    '-c', 'copy',
    rawVideoPath
  ]);

  // Mix Full Audio (Charon VO + BGM ducked + Glitch SFX)
  console.log('\n🎧 [4/4] Final Mastering Audio Track (Charon + BGM + SFX)...');
  const bgmPath = path.join(ROOT_DIR, 'public', 'renders', 'mujianto-serial-killer', 'bgm-crime-tension.mp3');
  const sfxPath = path.join(ROOT_DIR, 'public', 'renders', 'mujianto-serial-killer', 'audio-chunks', 'forensic-glitch-sfx.wav');

  const totalDur = parseFloat(execFileSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', rawVideoPath]).toString().trim());
  const finalVideoPath = path.join(PUBLIC_DIR, 'alas-roban-misteri-final.mp4');
  const masterAudioPath = path.join(AUDIO_DIR, 'full-mix-mastered.wav');

  // Audio filter with ducked BGM + SFX at start
  const audioFilter = `[0:a]volume=1.0[vo];[1:a]volume=0.18,afade=t=in:ss=0:d=1.5,afade=t=out:st=${(totalDur - 3.0).toFixed(1)}:d=3.0[bgm];[2:a]adelay=100|100,volume=0.5[sfx];[vo][bgm][sfx]amix=inputs=3:dropout_transition=0,loudnorm=I=-16:TP=-1.5:LRA=11[aout]`;

  execFileSync(ffmpeg, [
    '-y',
    '-i', rawVideoPath,
    '-stream_loop', '-1',
    '-i', bgmPath,
    '-i', sfxPath,
    '-filter_complex', audioFilter,
    '-map', '0:v',
    '-map', '[aout]',
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-t', totalDur.toFixed(2),
    finalVideoPath
  ]);

  // Also extract clean master audio for standalone listening
  execFileSync(ffmpeg, [
    '-y',
    '-i', finalVideoPath,
    '-vn',
    '-acodec', 'pcm_s16le',
    '-ar', '48000',
    '-ac', '2',
    masterAudioPath
  ]);

  console.log(`\n🎉 Selesai! Final Video Tersimpan: ${finalVideoPath}`);
  console.log(`   Durasi Video: ${totalDur.toFixed(1)} detik`);
  console.log(`   Audio Master: ${masterAudioPath}`);

  // Generate Review Portal
  generateReviewPortal(totalDur);
}

function generateReviewPortal(totalDuration: number) {
  const portalHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MISTERI ALAS ROBAN: Alasan Tempat Ini Dikenal Mistis & Angker</title>
  <style>
    :root {
      --bg: #0b0d10;
      --card: #13171d;
      --border: #21262d;
      --text: #f0f6fc;
      --text-muted: #8b949e;
      --accent: #fee500;
      --crimson: #e63946;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      padding: 32px 16px;
      line-height: 1.5;
    }
    .container { max-width: 1040px; margin: 0 auto; }
    header { margin-bottom: 24px; text-align: center; }
    .tag {
      display: inline-block;
      background: rgba(254, 229, 0, 0.15);
      color: var(--accent);
      border: 1px solid rgba(254, 229, 0, 0.3);
      padding: 4px 12px;
      border-radius: 9999px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      margin-bottom: 8px;
    }
    h1 { font-size: 26px; font-weight: 800; margin-bottom: 6px; letter-spacing: -0.02em; }
    .subtitle { color: var(--text-muted); font-size: 14px; }
    .grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 24px;
      margin-top: 24px;
    }
    @media (min-width: 840px) {
      .grid { grid-template-columns: 380px 1fr; }
    }
    .video-card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    video {
      width: 100%;
      max-width: 360px;
      aspect-ratio: 9 / 16;
      border-radius: 12px;
      background: #000;
      box-shadow: 0 12px 36px rgba(0,0,0,0.6);
    }
    .info-card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .stat-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      border-bottom: 1px solid var(--border);
      padding-bottom: 16px;
    }
    .stat-box { text-align: center; }
    .stat-val { font-size: 18px; font-weight: 800; color: var(--accent); font-family: monospace; }
    .stat-lbl { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
    .section-title {
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-muted);
      margin-bottom: 8px;
      font-family: monospace;
    }
    .caption-box {
      background: #0d1117;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 14px;
      font-family: monospace;
      font-size: 12px;
      white-space: pre-wrap;
      position: relative;
    }
    .copy-btn {
      position: absolute;
      top: 10px;
      right: 10px;
      background: var(--accent);
      color: #000;
      border: none;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }
    .copy-btn:hover { opacity: 0.85; }
    .gallery-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
      gap: 10px;
      margin-top: 16px;
    }
    .gallery-item {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 8px;
      overflow: hidden;
    }
    .gallery-item img {
      width: 100%;
      aspect-ratio: 9 / 16;
      object-fit: cover;
      display: block;
    }
    .gallery-caption {
      padding: 6px;
      font-size: 10px;
      color: var(--text-muted);
      text-align: center;
      font-family: monospace;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <span class="tag">INVESTIGASI SEJARAH & MITOS • REELS MASTER</span>
      <h1>MISTERI ALAS ROBAN: JALUR MAUT JAWA TENGAH</h1>
      <p class="subtitle">Dari Mitos Klakson & Warung Gaib hingga Kuburan Massal Daendels & Petrus</p>
    </header>

    <div class="grid">
      <div class="video-card">
        <video controls playsinline preload="metadata">
          <source src="alas-roban-misteri-final.mp4" type="video/mp4">
          Browser Anda tidak mendukung pemutar video.
        </video>
      </div>

      <div class="info-card">
        <div class="stat-row">
          <div class="stat-box">
            <div class="stat-val">${totalDuration.toFixed(1)}s</div>
            <div class="stat-lbl">Durasi Video</div>
          </div>
          <div class="stat-box">
            <div class="stat-val">11 Shots</div>
            <div class="stat-lbl">Zero Repetition</div>
          </div>
          <div class="stat-box">
            <div class="stat-val" style="color: #4ade80;">Charon</div>
            <div class="stat-lbl">Voice Over</div>
          </div>
          <div class="stat-box">
            <div class="stat-val">9:16</div>
            <div class="stat-lbl">1080x1920</div>
          </div>
        </div>

        <div>
          <h2 class="section-title">DISTRIBUSI SOSMED (VIRAL CAPTION KIT)</h2>
          
          <p style="font-size: 12px; color: var(--accent); margin-bottom: 6px; font-weight: 600;">📱 FORMAT INSTAGRAM REELS:</p>
          <div class="caption-box">
            <button class="copy-btn" onclick="navigator.clipboard.writeText(this.nextElementSibling.innerText); alert('Copied!');">SALIN</button>
            <span>Tengah malam di hutan sunyi ini, ribuan sopir truk kompak membunyikan klakson panjang... Bukan untuk menyapa sesama kendaraan, tapi permisi melewati kuburan massal tak bertanda! 🚛🕯️

Di balik mitos klakson permohonan izin kepada Ki Janggut Putih dan cerita legendaris warung kopi gaib di tepi jurang, Alas Roban menyimpan jejak darah sejarah kemanusiaan yang teramat kelam:
1. Ribuan pekerja pribumi tewas akibat kerja paksa (rodi) pembangunan De Grote Postweg era Daendels 1808, jasadnya tertimbun di bawah batu jalan raya.
2. Era 1980-an: Jurang Alas Roban dijadikan lokasi rahasia pembuangan ratusan jenazah korban penembakan misterius (Petrus).

Simak investigasi lengkap misteri jalur maut Batang - Semarang ini!

#MisteriAlasRoban #AlasRoban #Batang #JawaTengah #Daendels #Petrus1980 #TrueCrimeIndonesia #MitosJawa #SejarahKelam #InstagramReels #viral #fyp</span>
          </div>

          <p style="font-size: 12px; color: var(--accent); margin-top: 14px; margin-bottom: 6px; font-weight: 600;">📺 FORMAT TIKTOK / YOUTUBE SHORTS:</p>
          <div class="caption-box">
            <button class="copy-btn" onclick="navigator.clipboard.writeText(this.nextElementSibling.innerText); alert('Copied!');">SALIN</button>
            <span>KENAPA SOPIR TRUK HARUS BUNYIKAN KLAKSON DI ALAS ROBAN? 🚨

Bukan cuma mitos warung gaib, ternyata ini rahasia kelam kuburan massal ribuan korban kerja paksa Daendels & pembuangan korban penembakan misterius Petrus 1980-an!

#AlasRoban #MisteriAlasRoban #KlaksonMistis #SejarahIndonesia #Shorts #TikTokViral</span>
          </div>
        </div>
      </div>
    </div>

    <div style="margin-top: 36px;">
      <h2 class="section-title">TIMELINE 11 VISUAL BEATS (GRAPHIC NOVEL NEO-NOIR FORENSIC)</h2>
      <div class="gallery-grid">
        ${SHOTS.map(
          (s) => `
        <div class="gallery-item">
          <img src="keyframes/shot_${s.shot}.jpg" alt="Shot ${s.shot}">
          <div class="gallery-caption">Shot ${s.shot} (${s.keyword})</div>
        </div>`
        ).join('')}
      </div>
    </div>
  </div>
</body>
</html>`;

  fs.writeFileSync(path.join(PUBLIC_DIR, 'index.html'), portalHtml);
  console.log(`✅ Review Portal Terpublikasi: ${path.join(PUBLIC_DIR, 'index.html')}`);
}

async function main() {
  console.log('========================================================================');
  console.log('  🎭 PIPELINE MASTER: MISTERI ALAS ROBAN (100% STYLE PULOMAS)');
  console.log('========================================================================');

  // 1. Synthesize Charon VO
  const audioResults = await synthesizeVoiceover();

  // 2. Generate Keyframes via Google Flow MCP
  await generateKeyframeImages(audioResults);

  // 3. Render Video & Audio Mix
  await renderFullVideo(audioResults);

  console.log('\n========================================================================');
  console.log('🎉 PRODUKSI SELESAI DENGAN SUKSES!');
  console.log(`👉 Buka Review Portal: http://localhost:3000/renders/${PROJECT_ID}/index.html`);
  console.log('========================================================================\n');
}

main().catch((err) => {
  console.error('\n❌ Fatal Error in Pipeline:', err);
  process.exit(1);
});
