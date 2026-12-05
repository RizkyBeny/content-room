import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PROJECT_ID = 'ngontrak-vs-kpr-reels';
const PUBLIC_DIR = path.join(process.cwd(), 'public', 'renders', PROJECT_ID);
fs.mkdirSync(PUBLIC_DIR, { recursive: true });

export async function generateStoryboard() {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY belum diset di .env.local');

  console.log('========================================================================');
  console.log('🧠 [DEEPSEEK] Generating POV 9:16 Storyboard: Ngontrak vs KPR');
  console.log('========================================================================\n');

  const prompt = `Kamu adalah Viral Shorts Scriptwriter & Visual Director untuk Instagram Reels & TikTok Indonesia.
Adaptasi video YouTube "POV: 10 Tahun Ngontrak vs KPR, Siapa yang Lebih Kaya?" (P5y0bgeHxKU) menjadi 13 scene Short 9:16 (total ~135-150 kata VO, durasi ~52-58 detik).

ATURAN WAJIB:
1. Pertahankan HOOK & TOPIK PERSIS dari video referensi:
   - Scene 1 (Hook): "Sabtu pagi, jam empat lewat empat puluh. Lu berdiri di depan kontrakan nomor tujuh. Kunci kecil karatan di tangan, tiga kardus di belakang."
   - Scene 2-3 (Kontras): Fajar dulu bilang ngontrak itu bayarin rumah orang. Sekarang Fajar punya rumah sidik jari, tapi tabungannya tinggal Rp 2,9 juta. Sementara lu yang ngontrak 10 tahun punya investasi Rp 460 juta.
   - Scene 4-7 (Konflik): 10 tahun disiplin investasi. Saat pasar saham anjlok merah, Fajar menyindir di pantry kantor. Tapi lu tenang karena punya dana darurat.
   - Scene 8-11 (Payoff): Efek compounding membalikkan keadaan. Hari terakhir di kontrakan nomor 7, lu pindah ke rumah baru impian dengan DP besar tanpa stres. Kunci karatan disimpan di laci.
   - Scene 12-13 (Refleksi & CTA): Keputusan terbaik gak selalu terlihat hebat di awal. CTA: "Lu tim ngontrak dulu atau tim langsung KPR? Komen di bawah."
2. Gaya bahasa VO: POV orang kedua ("Lu"), kalimat pendek, staccato, emosional, cocok untuk suara berat & tenang (Charon).
3. Untuk setiap scene sertakan:
   - shot (1..13)
   - segment ("Hook" | "Kontras" | "Konflik" | "Payoff" | "CTA")
   - voText (teks VO Bahasa Indonesia natural, angka ditulis natural atau jelas diucapkan misal "dua koma sembilan juta", "empat ratus enam puluh juta")
   - sfx ("whoosh" | "pop" | "cash" | "none")
   - characters (array dari ["Lu", "Fajar"], atau [] jika objek/suasana)
   - visualPrompt (Bahasa Inggris, 2D semi-realistic comic graphic novel noir style, gritty urban Indonesia atmosphere, warm amber vs cool slate shadows, vertical 9:16 portrait composition, full-body or knee-up grounded standing firmly on pavement/floor, NO fading fog at legs, NO floating torso).

Output JSON valid: { "title": "...", "hookText": "...", "scenes": [...] }`;

  const res = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.4,
    }),
  });

  if (!res.ok) throw new Error(`DeepSeek API error: ${res.status} ${await res.text()}`);
  const data = await res.json();
  const parsed = JSON.parse(data.choices[0].message.content);

  const outPath = path.join(PUBLIC_DIR, 'storyboard.json');
  fs.writeFileSync(outPath, JSON.stringify({ projectId: PROJECT_ID, ...parsed }, null, 2));
  console.log(`✅ Storyboard saved: ${outPath} (${parsed.scenes?.length} scenes)`);
  console.log(`🪝 Hook: ${parsed.scenes?.[0]?.voText}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateStoryboard().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
