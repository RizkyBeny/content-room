/**
 * Juragan POV & Viral Video Automation System Presets (v4.0.0)
 * Reusable constants, tokens, typography rules, and GSAP builder helpers
 * for production 16:9 master explainers and 9:16 viral shorts.
 */

export const JURAGAN_TOKENS = {
  colors: {
    amber: '#E5A93C',
    amberGlow: 'rgba(229, 169, 60, 0.25)',
    goldKaraoke: '#FFB800',
    goldGlow: '0 0 16px rgba(255, 184, 0, 0.65)',
    emerald: '#2ECC71',
    cardBg: 'rgba(14, 18, 24, 0.95)',
    cardBorder: 'rgba(229, 169, 60, 0.65)',
    captionBg: 'rgba(0, 0, 0, 0.45)',
    captionBorder: 'rgba(255, 255, 255, 0.12)',
    textLight: '#F8FAFC',
    textMuted: '#94A3B8',
  },
  typography: {
    fontFamilySans: "'Plus Jakarta Sans', sans-serif",
    fontFamilyMono: "'JetBrains Mono', monospace",
    fontFamilyTitle: "'Space Grotesk', sans-serif",
  },
  safeAreas: {
    landscape: {
      captionBottom: '42px',
      hudLeft: '48px',
      hudBottom: '48px',
    },
    portraitShorts: {
      captionBottom: '380px', // Guaranteed safe zone above TikTok/Reels UI
      receiptHudBottom: '580px', // Center-safe area
      topicPillTop: '145px', // Top-center below notch
      channelBadgeTop: '75px', // Top-left safe area
      channelBadgeLeft: '55px',
    },
  },
  audio: {
    sampleRate: 48000,
    voiceTruePeakDb: -1.0,
    bgmDuckingDb: -22.0, // Music ducked under voiceover
    bgmDuckingMultiplier: 0.08, // FFmpeg volume factor
    sfxGlitchAllowed: false, // Strict 0 glitch policy
  },
  shortsViral: {
    maxDurationSeconds: 60.0,
    targetDurationSeconds: 53.0,
    maxWordsPerCaptionPhrase: 4,
    goldenRetentionShots: 4,
  },
} as const;

export interface CaptionWord {
  word: string;
  start: number;
  end: number;
}

export interface CaptionPhrase {
  id: number;
  start: number;
  end: number;
  text: string;
  words: CaptionWord[];
}

/**
 * Group raw words into compact phrases of max 4 words each
 * strictly conforming to the "Warung Madura" visual rhythm standard.
 */
export function groupWordsIntoPhrases(
  words: CaptionWord[],
  maxWordsPerPhrase: number = JURAGAN_TOKENS.shortsViral.maxWordsPerCaptionPhrase
): CaptionPhrase[] {
  const phrases: CaptionPhrase[] = [];
  let currentWords: CaptionWord[] = [];

  for (let i = 0; i < words.length; i++) {
    currentWords.push(words[i]);
    const hasPunctuation = /[.,?!…]$/.test(words[i].word);
    const reachedWordLimit = currentWords.length >= maxWordsPerPhrase;

    if (reachedWordLimit || hasPunctuation || i === words.length - 1) {
      const phraseStart = currentWords[0].start;
      const phraseEnd = currentWords[currentWords.length - 1].end;
      const phraseText = currentWords.map((w) => w.word).join(' ');

      phrases.push({
        id: phrases.length,
        start: phraseStart,
        end: phraseEnd,
        text: phraseText,
        words: [...currentWords],
      });
      currentWords = [];
    }
  }

  return phrases;
}

/**
 * Generate HTML and GSAP script snippet for Warung Madura Micro-Pill Autocaptions
 */
export function buildWarungMaduraCaptionSnippets(
  phrases: CaptionPhrase[],
  mode: 'landscape' | 'portrait' = 'portrait'
): { html: string; gsapTimeline: string } {
  const fontSize = mode === 'portrait' ? '40px' : '32px';
  const bottomPos = mode === 'portrait' ? JURAGAN_TOKENS.safeAreas.portraitShorts.captionBottom : JURAGAN_TOKENS.safeAreas.landscape.captionBottom;

  const html = `
  <!-- Warung Madura Micro-Pill Autocaptions -->
  <div class="captions-wrapper" style="position: absolute; bottom: ${bottomPos}; left: 50%; transform: translateX(-50%); width: 90%; display: flex; justify-content: center; z-index: 30; pointer-events: none;">
    ${phrases
      .map(
        (p) => `
    <div id="phrase-${p.id}" class="caption-box" style="display: none; background: ${JURAGAN_TOKENS.colors.captionBg}; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); border: 1px solid ${JURAGAN_TOKENS.colors.captionBorder}; border-radius: 14px; padding: 10px 22px; box-shadow: 0 8px 32px rgba(0,0,0,0.6); align-items: center; justify-content: center; gap: 8px;">
      <span class="caption-text" style="font-family: ${JURAGAN_TOKENS.typography.fontFamilySans}; font-size: ${fontSize}; font-weight: 800; color: ${JURAGAN_TOKENS.colors.textLight}; letter-spacing: 0.5px; white-space: nowrap;">
        ${p.words
          .map(
            (w, wIdx) => `<span id="w-${p.id}-${wIdx}" class="caption-word" style="display: inline-block; transition: none;">${w.word}</span>`
          )
          .join(' ')}
      </span>
    </div>`
      )
      .join('\n')}
  </div>`;

  const gsapTimeline = phrases
    .map(
      (p) => `
    // Phrase ${p.id}: "${p.text}" (${p.start.toFixed(2)}s - ${p.end.toFixed(2)}s)
    masterTl.set("#phrase-${p.id}", { display: "inline-flex" }, ${p.start.toFixed(3)});
    masterTl.set("#phrase-${p.id}", { display: "none" }, ${p.end.toFixed(3)});

    ${p.words
      .map(
        (w, wIdx) => `
    masterTl.to("#w-${p.id}-${wIdx}", {
      color: "${JURAGAN_TOKENS.colors.goldKaraoke}",
      textShadow: "${JURAGAN_TOKENS.colors.goldGlow}",
      scale: 1.08,
      duration: 0.08,
      ease: "power1.out"
    }, ${w.start.toFixed(3)});
    masterTl.to("#w-${p.id}-${wIdx}", {
      color: "${JURAGAN_TOKENS.colors.textLight}",
      textShadow: "none",
      scale: 1.0,
      duration: 0.08,
      ease: "power1.in"
    }, ${w.end.toFixed(3)});`
      )
      .join('\n')}`
    )
    .join('\n');

  return { html, gsapTimeline };
}
