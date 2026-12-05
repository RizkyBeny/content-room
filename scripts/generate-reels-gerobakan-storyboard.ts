import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();

const PROJECT_ID = 'reels-gerobakan-viral';
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'renders', PROJECT_ID);
fs.mkdirSync(PUBLIC_DIR, { recursive: true });

export interface ReelsScene {
  shot: number;
  segment: string;
  voText: string;
  visualPrompt: string;
  sfx: 'whoosh' | 'pop' | 'cash' | 'none';
}

async function callDeepSeekJson<T>(systemPrompt: string, userPrompt: string): Promise<T> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  const baseUrl = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com';
  const model = process.env.DEEPSEEK_MODEL || 'deepseek-chat';
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY belum diset di .env.local');

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      temperature: 0.75,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(90000),
  });

  if (!res.ok) throw new Error(`DeepSeek HTTP ${res.status}: ${await res.text().catch(() => '')}`);
  const data = await res.json();
  return JSON.parse(data.choices[0].message.content) as T;
}

export async function generateReelsStoryboard() {
  console.log('========================================================================');
  console.log('🧠 [DEEPSEEK REELS LAB] Ultra-Powerful Hook + 14 Rigid 9:16 Scenes');
  console.log('========================================================================\n');

  const hookData = await callDeepSeekJson<{
    recommendedTitle: string;
    winnerId: number;
    candidates: Array<{
      id: number;
      archetype: string;
      hookText: string;
      totalScore: number;
      reason: string;
    }>;
  }>(
    `Kamu adalah Viral Reels & TikTok Director terbaik di Indonesia untuk niche bisnis & finansial ("Juragan POV").
Rumuskan 5 kandidat HOOK 3 DETIK PERTAMA yang sangat brutal, bikin scroll berhenti seketika, memakai kalimat mikro staccato (maksimal 8-12 kata total di hook!), kontras gaji kantoran vs omzet gerobak kaki lima.
Nilai masing-masing 0-100 (target pemenang >= 94).
Output JSON valid: { "recommendedTitle": "...", "winnerId": 1, "candidates": [ { "id": 1, "archetype": "...", "hookText": "...", "totalScore": 96, "reason": "..." } ] }`,
    `Buat 5 kandidat hook paling mematikan untuk IG Reels & TikTok tentang: kenapa omzet tukang gerobakan kaki lima (nasi goreng/martabak) diam-diam mengalahkan gaji pekerja kantoran.`
  );

  const winner = hookData.candidates.find((c) => c.id === hookData.winnerId) || hookData.candidates[0];
  console.log(`🏆 Judul: ${hookData.recommendedTitle}`);
  hookData.candidates.forEach((c) => {
    console.log(`   ${c.id === winner.id ? '⭐ WINNER' : '        '} [${c.totalScore}/100] ${c.archetype}: "${c.hookText}"`);
  });

  const characterAnchor =
    'Raka, a relatable 28-year-old Indonesian man with messy black hair, round glasses, wearing a dark casual t-shirt and unbuttoned flannel overshirt';

  const scriptData = await callDeepSeekJson<{ scenes: ReelsScene[] }>(
    `Kamu adalah Scriptwriter Reels & TikTok "Juragan POV".
Susun TEPAT 14 scene (shot 1 s.d. 14) berdurasi total ~45-52 detik (setiap shot WAJIB 8-13 kata saja agar ~3.5 detik per shot, ritme super cepat dan padat!).
Aturan WAJIB:
1. Shot 1-2: Gunakan Winner Hook ini secara persis sebagai pembuka: "${winner.hookText}"
2. Shot 3-5: Fakta mengejutkan & bantahan ("Ah paling untung receh" -> hitung 50 porsi x Rp 15rb = Rp 750rb/hari, Rp 18.7 Jt/bln).
3. Shot 6-9: Bedah margin nyata (HPP Rp 7rb, jual Rp 15rb = untung Rp 8rb/porsi -> Rp 10 Jt profit kotor/bln, bersih Rp 8 Jt).
4. Shot 10-12: Kontras overhead 0 (tanpa sewa ruko mahal & AC) vs gaji UMR kena potongan, plus realita kerja keras hujan & panas.
5. Shot 13-14: Refleksi tajam + CTA Save & Follow untuk bedah bisnis rakyat lainnya.
6. DILARANG menulis kata instruksi ("Ilustrasi:", "Visual:") di voText.
7. Setiap visualPrompt WAJIB berbahasa Inggris, dimulai dengan: "Vibrant 9:16 vertical illustrated editorial slice-of-life (1080x1920), graphic novel urban realism, warm amber #E5A93C and charcoal lighting, dead-center upper-middle composition leaving bottom third clean." dan menyertakan "${characterAnchor}" dalam adegan spesifik.
8. Field sfx: "whoosh" | "pop" | "cash" | "none".
Output JSON valid: { "scenes": [ { "shot": 1, "segment": "...", "voText": "...", "visualPrompt": "...", "sfx": "whoosh" } ] }`,
    `Susun 14 scene Reels/TikTok 9:16 sekarang dengan hook pemenang: "${winner.hookText}"`
  );

  const scenes = scriptData.scenes.map((s, idx) => ({
    ...s,
    shot: idx + 1,
    voText: s.voText.replace(/^(Ilustrasi|Scene|Visual)\s*[:\-]\s*/i, '').trim(),
  }));

  const outPath = path.join(PUBLIC_DIR, 'storyboard.json');
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        projectId: PROJECT_ID,
        title: hookData.recommendedTitle,
        winnerHook: winner,
        allHookCandidates: hookData.candidates,
        totalScenes: scenes.length,
        scenes,
      },
      null,
      2
    )
  );

  console.log(`\n✅ Storyboard 14 Scene Reels tersimpan di: ${outPath}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateReelsStoryboard().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
