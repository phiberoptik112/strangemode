/**
 * Synthetic polar FRDs for built-in presets (stub until upstream ships this file).
 * Log-spaced magnitude vs angle; phase 0 (minimum-phase applied at IR conversion).
 */

const F_MIN = 20;
const F_MAX = 20000;
const N_FREQ = 64;

function logSpace(n, min, max) {
  const out = [];
  const lo = Math.log10(min);
  const hi = Math.log10(max);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    out.push(Math.pow(10, lo + t * (hi - lo)));
  }
  return out;
}

const BASE_FREQS = logSpace(N_FREQ, F_MIN, F_MAX);

/**
 * @param {'flat'|'horn'|'woofer'} presetName
 * @param {number} angleDeg - polar angle 0–90
 * @returns {{ freqs: number[], magDb: number[], phaseDeg: number[] }}
 */
export function generateSyntheticSpeaker(presetName, angleDeg) {
  const a = Math.max(0, Math.min(90, angleDeg)) / 90;
  const magDb = BASE_FREQS.map((f) => {
    const logF = Math.log10(Math.max(f, F_MIN));

    switch (presetName) {
      case 'flat':
        return 0;

      case 'horn': {
        // Narrow HF: off-axis loses highs above ~2 kHz
        const knee = Math.log10(2000);
        const hf = Math.max(0, logF - knee) * 12 * a;
        return -hf;
      }

      case 'woofer': {
        // Strong low-pass character; more roll at higher angles
        const knee = Math.log10(800);
        const rolloff = Math.max(0, logF - knee) * (18 + 24 * a);
        return -rolloff;
      }

      default:
        return 0;
    }
  });

  const phaseDeg = BASE_FREQS.map(() => 0);

  return {
    freqs: [...BASE_FREQS],
    magDb,
    phaseDeg,
  };
}
