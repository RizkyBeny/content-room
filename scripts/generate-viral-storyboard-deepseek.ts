import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PROJECT_ID = 'juragan-gerobakan-viral';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
fs.mkdirSync(PUBLIC_DIR, { recursive: true });

export interface HookCandidate {
  id: number;
  archetype: string;
  hookText: string;
  scores: {
    scrollStop: number;
    cognitiveGap: number;
    visualPunch: number;
    commentTrigger: number;
  };
  totalScore: number;
  reason: string;
}

export interface StoryboardScene {
  scene: number;
  act: string;
  voText: string;
  visualPrompt: string;
  sfx: 'whoosh' | 'pop' | 'cash' | 'none';
  motion: 'zoom_in' | 'zoom_out' | 'pan_left' | 'pan_right';
}

async function callDeepSeekJson<T>(systemPrompt: string, userPrompt: string): Promise<T> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  const baseUrl = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com';
  const model = process.env.DEEPSEEK_MODEL || 'deepseek-chat';
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY belum diset di .env.local');

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(90000),
  });

  if (!res.ok) {
    throw new Error(`DeepSeek HTTP ${res.status}: ${await res.text().catch(() => '')}`);
  }
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('DeepSeek mengembalikan respons kosong');
  return JSON.parse(content) as T;
}

export async function generateViralStoryboard() {
  console.log('========================================================================');
  console.log('🧠 [DEEPSEEK CORE LLM] Hook Scoring + 30-Scene Rapid Storyboard');
  console.log('   (Gaya Staccato SarjanaFinansial • Karakter Tetap Raka • Juragan POV)');
  console.log('========================================================================\n');

  const topic =
    'Kenapa Usaha Gerobakan Kaki Lima (Nasi Goreng, Martabak, Gorengan) Omzetnya Sering Mengalahkan Gaji Kantoran?';

  // 1. Hook Scoring Lab (5 Candidates)
  console.log('1. Meng-generate & menilai 5 kandidat Hook via DeepSeek...');
  const hookResult = await callDeepSeekJson<{
    recommendedTitle: string;
    winnerId: number;
    candidates: HookCandidate[];
  }>(
    `Kamu adalah Viral Content Director untuk channel YouTube Indonesia "Juragan POV".
Tugasmu merumuskan 5 kandidat hook pembuka (0-15 detik pertama) untuk video Long-Form 16:9 yang mengadopsi gaya narasi ber-retensi tinggi ala SarjanaFinansial:
- Kalimat MIKRO STACCATO (2-6 kata per kalimat, ritme cepat, tidak bertele-tele).
- Sudut pandang orang kedua ("Lu..." / "Kamu..."), adegan sensorik konkret di jam pulang kerja, kontras sosial tajam.
- Nilai setiap kandidat pada 4 pilar (masing-masing 0-25, total 0-100): scrollStop, cognitiveGap, visualPunch, commentTrigger.
Output WAJIB JSON valid dengan struktur:
{
  "recommendedTitle": "string",
  "winnerId": 1,
  "candidates": [
    {
      "id": 1,
      "archetype": "string",
      "hookText": "string",
      "scores": { "scrollStop": 23, "cognitiveGap": 24, "visualPunch": 22, "commentTrigger": 23 },
      "totalScore": 92,
      "reason": "string"
    }
  ]
}`,
    `Topik Video: "${topic}". Buat 5 kandidat hook dengan gaya staccato yang sangat kuat dan pilih 1 pemenang dengan skor tertinggi.`
  );

  const winner = hookResult.candidates.find((c) => c.id === hookResult.winnerId) || hookResult.candidates[0];
  console.log(`   🏆 Judul Rekomendasi: ${hookResult.recommendedTitle}`);
  hookResult.candidates.forEach((c) => {
    const tag = c.id === winner.id ? '⭐ WINNER' : '        ';
    console.log(`   ${tag} [${c.totalScore}/100] ${c.archetype}: "${c.hookText}"`);
  });

  const characterAnchor =
    'Raka, a relatable 28-year-old Indonesian man with messy black hair, round glasses, wearing a dark casual t-shirt and unbuttoned flannel overshirt';

  const storyboardSystem = `Kamu adalah Scriptwriter & Storyboard Director untuk channel "Juragan POV".
Buat storyboard JSON untuk video edukasi bisnis 16:9 dengan aturan KETAT:
1. Gaya narasi: Bahasa Indonesia santai-tajam ("Lu-Gua"), KALIMAT PENDEK STACCATO (rata-rata 12-22 kata per scene agar durasi tiap scene ~5-7 detik, TIDAK BOLEH ada kalimat panjang membosankan).
2. DILARANG KERAS menulis kata instruksi seperti "Ilustrasi:", "Scene:", "Visual:" di dalam field voText.
3. Setiap visualPrompt WAJIB berbahasa Inggris, bergaya "Vibrant 16:9 widescreen illustrated editorial slice-of-life, graphic novel urban realism, warm amber and charcoal lighting", dan WAJIB menyertakan karakter utama konsisten: "${characterAnchor}" dalam adegan jalanan/kaki lima Indonesia yang spesifik.
4. Field sfx hanya boleh: "whoosh" (pindah adegan), "pop" (fakta menarik), "cash" (angka omzet/profit), atau "none".
5. Field motion bergantian antara: "zoom_in", "zoom_out", "pan_left", "pan_right".
Output WAJIB JSON valid: { "scenes": [ { "scene": 1, "act": "...", "voText": "...", "visualPrompt": "...", "sfx": "whoosh", "motion": "zoom_in" } ] }`;

  // 2. Generate Scenes 1-15 (Hook, Objection Handling, & Unit Ekonomi Gerobak)
  console.log('\n2. Menyusun Scene 1–15 (Hook Staccato, Objection Handling & Bedah Omzet)...');
  const part1 = await callDeepSeekJson<{ scenes: StoryboardScene[] }>(
    storyboardSystem,
    `Judul: "${hookResult.recommendedTitle}".
Gunakan Hook Pemenang ini sebagai pembuka Scene 1-3: "${winner.hookText}".
Susun tepat 15 scene (scene 1 s.d. 15):
- Scene 1-4 (BABAK 1: HOOK STACCATO): Adegan pulang kerja jam 7 malam, kontras pekerja kantoran lelah vs gerobak nasi goreng/martabak yang antriannya panjang.
- Scene 5-8 (BABAK 2: OBJECTION HANDLING): Jawab keraguan penonton ("Ah itu kan cuma jualan di pinggir jalan, paling untungnya receh") dengan data perputaran volume harian.
- Scene 9-15 (BABAK 3: BEDAH UNIT EKONOMI): Rincian nyata modal gerobak, HPP bahan baku, margin per porsi (misal Rp 15.000 jual, HPP Rp 7.000), dan total omzet harian vs bulanan.`
  );

  // 3. Generate Scenes 16-30 (Overhead Trap, Risiko Lapangan, & Closing Relatable)
  console.log('3. Menyusun Scene 16–30 (Efisiensi Overhead, Realita Keringat & Closing)...');
  const part2 = await callDeepSeekJson<{ scenes: StoryboardScene[] }>(
    storyboardSystem,
    `Lanjutkan storyboard dari Scene 15 sebelumnya ("${part1.scenes[part1.scenes.length - 1]?.voText}") menjadi tepat 15 scene berikutnya (scene 16 s.d. 30):
- Scene 16-20 (BABAK 4: BEBAN OVERHEAD NOL): Bandingkan sewa ruko + AC + karyawan kafe/kantor vs lapak gerobak yang bebas sewa gedung mewah.
- Scene 21-25 (BABAK 5: HARGA YANG HARUS DIBAYAR): Realita jujur di lapangan — asap wajan panas, hujan angin, capek fisik berdiri 8 jam, iuran keamanan lapak (tidak me-romantisasi).
- Scene 26-30 (BABAK 6: KESIMPULAN & CTA): Perbandingan cashflow bersih bulanan vs gaji kantoran UMR/menengah, refleksi filosofis bisnis rakyat, dan ajakan komentar interaktif.`
  );

  const allScenes = [...part1.scenes, ...part2.scenes].map((s, idx) => ({
    ...s,
    scene: idx + 1,
    voText: s.voText.replace(/^(Ilustrasi|Scene|Visual)\s*[:\-]\s*/i, '').trim(),
  }));

  const outPath = path.join(PUBLIC_DIR, 'storyboard.json');
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        projectId: PROJECT_ID,
        title: hookResult.recommendedTitle,
        winnerHook: winner,
        allHookCandidates: hookResult.candidates,
        characterAnchor,
        totalScenes: allScenes.length,
        scenes: allScenes,
      },
      null,
      2
    )
  );

  console.log(`\n✅ Storyboard 30 Scene tersimpan di: ${outPath}`);
  console.log(`   Total Scene: ${allScenes.length} | Winner Hook Score: ${winner.totalScore}/100`);
  return outPath;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateViralStoryboard().catch((err) => {
    console.error('DeepSeek storyboard failed:', err);
    process.exit(1);
  });
}
