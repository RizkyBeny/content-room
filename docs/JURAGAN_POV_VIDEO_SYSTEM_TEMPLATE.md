# JURAGAN POV & VIRAL VIDEO AUTOMATION SYSTEM TEMPLATE
> **Production Standard v4.0.0 — Unified Dual-Format Video Architecture (16:9 Long-Form & 9:16 Viral Shorts)**

```yaml
version: "4.0.0"
document_type: "Production Video Engine Specification & Standard System Template"
target_mediums:
  - "16:9 Long-Form Documentary / Business Explainer (YouTube Master)"
  - "9:16 Native Short-Form Viral Edition (YouTube Shorts, TikTok, Instagram Reels)"
audio_engine: "Google Gemini TTS (Puck Voice) + Chillhop Lo-Fi (-22 dB ducking)"
visual_engine: "Flow MCP Graphic Novel Urban Realism + HyperFrames HTML5 Canvas"
autocaption_standard: "Warung Madura Micro-Pill Box + Glowing Gold Karaoke"
status: "PRODUCTION_APPROVED"
last_updated: "2026-11-24"
```

---

## 1. Executive Overview & System Topology

Template sistem ini merangkum seluruh standar produksi teruji dari channel **Juragan POV**, mulai dari perumusan naskah, intonasi voiceover humanis, pembersihan total audio glitch SFX, irama keyframe visual rigid, tipografi autocaption mikro-pil, hingga pemotongan durasi viral Shorts $\le$ 60 detik.

### 1.1 Diagram Alur Produksi (Dual-Pipeline Architecture)

```
┌────────────────────────────────────────────────────────────────────────┐
│                        1. NARRATIVE INGESTION                          │
│  • Outline 5 Babak (Long-Form 8-12m) / Hook Viral Retensi (Shorts 53s)  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                     2. GEMINI TTS VOICEOVER ENGINE                     │
│  • Intonasi Hangat "Warung Madura" • Pacing Alami • 0 Glitch SFX       │
│  • Ekstraksi Timestamp Tiap Kata via Whisper / Noir Audio Pipeline     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                  ┌─────────────────┴─────────────────┐
                  ▼                                   ▼
┌───────────────────────────────────┐ ┌───────────────────────────────────┐
│     3A. MASTER 16:9 WIDESCREEN    │ │       3B. VIRAL 9:16 SHORTS       │
│ • 20 Rigid Keyframes (Flow MCP)   │ │ • 4 Golden Retention Shots        │
│ • Dead-Center Framing (Short Safe)│ │ • Durasi Ketat: ≤ 60s (Target 53s)│
│ • BGM Chillhop Lo-Fi (-22 dB)     │ │ • Safe Area HUD (Card & Topic Pill│
│ • Captions: bottom 42px           │ │ • Captions: bottom 380px          │
└─────────────────┬─────────────────┘ └─────────────────┬─────────────────┘
                  │                                     │
                  ▼                                     ▼
┌────────────────────────────────────────────────────────────────────────┐
│                 4. HYPERFRAMES ENGINE & GSAP KARAOKE                   │
│  • Micro-Pill Translucent Box • 4 Kata per Frasa • Gold Karaoke Active │
│  • Single Process Execution (Global render.lock Protection)            │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                      5. REVIEW & VERIFIKASI RESMI                      │
│  • Fast Audio Remux • Snapshot Verification • Web Review Portal        │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Audio Engine Standards (0 Glitch Policy)

### 2.1 Gemini TTS Voiceover & Persona Intonasi
- **Model / Engine:** Google Gemini TTS prebuilt voice (`Puck` untuk karakter narator pria muda realistis; `Fenrir` untuk segmen investigasi mendalam).
- **Tone Profile (The "Warung Madura" Benchmark):**
  - Mengalir santai layaknya teman ngobrol di warung kopi.
  - Memiliki jeda mikroskopis (50–150ms) di antara tanda baca elipsis (`...`) atau koma untuk menciptakan kesan berpikir alami, bukan seperti robot membaca ensiklopedia.
  - Volume vokal dinormalisasi ke `-1.0 dB True Peak` dengan kompresi dinamis lembut (RMS ~ -16 LUFS).

### 2.2 Eliminasi Total SFX Glitch (0 Glitch Guarantee)
- **Problem Statement:** Pipeline audio sebelumnya rentan menyisipkan bunyi *pop/click/glitch* artifisial akibat digital audio truncation, sample rate mismatch (misal 44.1kHz vs 48kHz), atau efek glitch bawaan template visual yang tertinggal di layer audio.
- **Standar Eksekusi:**
  1. Semua segmen audio dirender pada standar siaran **48.000 Hz, 16-bit PCM Stereo**.
  2. Dilarang keras menaruh audio effect "digital glitch / static noise" pada audio bed.
  3. Penggabungan segmen audio menggunakan concat filter dengan *in-phase crossfade* 5ms untuk mencegah letupan DC-offset di batas sambungan kalimat.

### 2.3 Audio Bed & Mixing Rules
- **Music Bed:** Chillhop / Lo-Fi jazz minimalis (piano akustik lembut, rimshot hangat, tanpa vokal atau instrumen berisik).
- **Ducking Standard:** Musik diatur tepat pada level **`-22.0 dB`** relatif terhadap vokal, memastikan setiap artikulasi kata terdengar jernih dan intim.
- **Mix Command (FFmpeg):**
  ```bash
  ffmpeg -y -i vo-clean.wav -i bgm-lofi.mp3 \
    -filter_complex "[0:a]volume=1.0[v];[1:a]volume=0.08[m];[v][m]amix=inputs=2:duration=first:dropout_transition=2[out]" \
    -map "[out]" -c:a libmp3lame -b:a 192k master-audio.mp3
  ```

---

## 3. Visual & Art Direction Standards

### 3.1 Dead-Center Framing Invariant (9:16 Shorts Safe)
Semua aset visual (baik yang di-generate via Flow MCP Midjourney/Flux maupun ilustrasi manual) **WAJIB memusatkan objek utama di tengah canvas 16:9** (Dead-Center Framing):

```text
 1920 px (Canvas Master 16:9)
┌───────────────┬───────────────────────────────┬───────────────┐
│               │                               │               │
│               │       9:16 SAFE ZONE          │               │
│  Margin Kiri  │     (Area 1080 x 1080 /       │ Margin Kanan  │
│    (420 px)   │        1080 x 1920)           │   (420 px)    │
│               │                               │               │
│               │   [OBJEK UTAMA & KARAKTER]    │               │
│               │                               │               │
└───────────────┴───────────────────────────────┴───────────────┘
```

- **Zona Terlarang:** Karakter atau teks informasi dilarang berada di luar batas tengah $X = 420\text{px}$ sampai $X = 1500\text{px}$.
- **Keuntungan:** Satu visual master dapat langsung digunakan untuk YouTube Widescreen (16:9) dan TikTok/Shorts (9:16) tanpa memotong kepala tokoh atau detail penting.

### 3.2 Irama Keyframe Rigid (Rigid Rhythm Law)
- **Aturan Durasi Scene:** **1 Keyframe Visual per 1 Kalimat Narasi** (durasi rata-rata 10–14 detik per shot).
- **Larangan:** Dilarang membiarkan satu gambar statis menggantung lebih dari 18 detik tanpa perubahan visual/HUD. Pergantian gambar harus terkunci rigid dengan titik intonasi voiceover.
- **Motion Polish:** Setiap keyframe diberi efek *Slow Cinematic Push-In* (scale 1.0 $\to$ 1.05 selama durasi shot) menggunakan GSAP untuk menjaga dinamika layar.

---

## 4. Standar Autocaption & Tipografi (Warung Madura Micro-Pill)

Format autocaption resmi yang telah disetujui mengadopsi standar **Opsi 2: Micro-Pill Translucent Box with Active Gold Karaoke**:

```css
/* Container Box Autocaption */
.caption-box {
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 14px; /* 12px untuk 16:9, 16px untuk 9:16 */
  padding: 10px 22px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);
  display: inline-flex;
  gap: 8px;
}

/* Tipografi Teks */
.caption-text {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 32px; /* 32px untuk 16:9, 40px untuk 9:16 */
  font-weight: 800;
  color: #F8FAFC;
  letter-spacing: 0.5px;
}

/* Kata Aktif (Karaoke Glow) */
.caption-word.active {
  color: #FFB800 !important;
  text-shadow: 0 0 16px rgba(255, 184, 0, 0.65);
  transform: scale(1.08);
}
```

### 4.1 Aturan Frasa & Timing Karaoke
1. **Maksimal 4 Kata per Frasa:** `groupWordsIntoPhrases(allWords, 4)`. Hindari frasa panjang 7+ kata yang membuat layar penuh dan mata penonton lelah.
2. **GSAP Tweens:** Animasikan warna kata menggunakan properti direct GSAP (durasi 80ms `power1.out`), bukan perubahan `className` yang kerap tidak ter-render di headless browser:
   ```javascript
   masterTl.to("#w-" + phraseId + "-" + wordIdx, {
     color: "#FFB800",
     textShadow: "0 0 16px rgba(255, 184, 0, 0.65)",
     scale: 1.08,
     duration: 0.08,
     ease: "power1.out"
   }, wordStartSec);
   ```

### 4.2 Posisi Safe Area
- **Format 16:9 Landscape:**
  - CSS: `position: absolute; bottom: 42px; left: 50%; transform: translateX(-50%);`
- **Format 9:16 Shorts Portrait:**
  - CSS: `position: absolute; bottom: 380px; left: 50%; transform: translateX(-50%);`
  - *(Wajib di atas batas 380px agar tidak tertutup judul video, nama akun, dan deskripsi bawaan antarmuka TikTok/Reels/Shorts).*

---

## 5. Formula Slicing Viral Shorts ($\le$ 60 Detik)

Format video pendek wajib berdurasi **maksimal 60 detik** (target optimal: **50–55 detik**) dengan menerapkan **Kurva Retensi 4-Shot**:

| Shot | Timecode | Tujuan Psikologis Penonton | Contoh Konten (Kasus Minimarket) |
| :---: | :---: | :--- | :--- |
| **01** | `00:00 – 00:10s` | **Relatable Hook & Kontras Angka** | Niat awal cuma beli air mineral dingin seharga Rp4.000 sehabis jalan kaki. |
| **02** | `00:10 – 00:27s` | **Visual Shock & Struk Kasir Boncos** | Keluar toko kresek penuh chiki, wafer, total tembus Rp70.000! (*Tampilkan animasi HUD Struk Kasir di `bottom: 580px`*). |
| **03** | `00:27 – 00:37s` | **Curiosity Gap Mystery Question** | Kenapa kulkas air dan susu selalu ditaruh di pojok paling belakang? |
| **04** | `00:37 – 00:53s` | **Behind-the-Scenes Retail Science Payoff** | Bedah konsep ilmiah *Anchor Products* & lorong labirin rak promo diskon. |

---

## 6. Spesifikasi HUD Overlay (Juragan Interface)

1. **Channel Badge (Pojok Kiri Atas):**
   - CSS: `top: 75px; left: 55px;`
   - Konten: Indikator titik amber (`#E5A93C`) berkedip halus + teks `JURAGAN POV`.
2. **Topic Pill Banner (Tengah Atas):**
   - CSS: `top: 145px; left: 50%; transform: translateX(-50%);`
   - Konten: Border 2px gold, background gelap semi-transparan, huruf kapital monospace (misal: `STRUK BONCOS 70K` atau `KENAPA KULKAS DI BELAKANG?`).
3. **Struk Kasir HUD Card (Tengah Layar Shorts):**
   - CSS: `bottom: 580px; left: 50%; transform: translateX(-50%); width: 740px;`
   - Berisi rincian baris barang, nilai rupiah, dan total tebal bergaris ganda. Animasi muncul saat narasi memasuki angka boncos.

---

## 7. Checklist Produksi & Quality Gate

Sebelum video disetujui (*Approved for Publish*), pastikan seluruh kriteria lolos audit:
- [x] **Durasi Shorts $\le$ 60.0 detik** (diverifikasi dengan `ffprobe`).
- [x] **0 Audio Glitch** (suara jernih tanpa letupan digital audio).
- [x] **Autocaption Micro-Pill** menggunakan 4 kata per frasa dengan active gold karaoke `#FFB800`.
- [x] **Dead-Center Framing** (wajah tokoh dan barang bukti berada di tengah 1080px).
- [x] **Safe Area Compliance** (tidak ada teks/HUD yang tenggelam di bawah `bottom: 380px` pada 9:16).
- [x] **Review Portal Update** dengan video player 16:9 dan 9:16 berdampingan serta query cache-buster `?v=...`.
