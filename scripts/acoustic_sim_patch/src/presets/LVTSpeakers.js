/**
 * LVT demo configurations — synthetic multi-way style curves for A/B switching.
 * Upstream may replace with measured data; this unblocks `vite build`.
 */

import { SpeakerConfiguration } from '../config/SpeakerConfiguration.js';
import { generateSyntheticSpeaker } from './SyntheticSpeakers.js';

const ANGLES = [0, 15, 30, 45, 60, 75, 90];

function fillFrdSet(config, presetVariant) {
  for (const angle of ANGLES) {
    const base = generateSyntheticSpeaker('horn', angle);
    const magDb = base.magDb.map((db, i) => {
      const f = base.freqs[i];
      const bump =
        presetVariant === 'lvt_5lb'
          ? (f < 400 ? 2 : 0)
          : presetVariant === 'lvt_7lb'
            ? (f > 3000 ? -1.5 : 0)
            : (f > 1500 && f < 6000 ? 1.2 : 0);
      return db + bump;
    });
    config.setFRD(angle, {
      freqs: [...base.freqs],
      magDb,
      phaseDeg: [...base.phaseDeg],
    });
  }
}

/**
 * @returns {SpeakerConfiguration[]}
 */
export function createAllLVTConfigurations() {
  const c5 = new SpeakerConfiguration({
    id: 'lvt_5lb',
    name: '5 lb - Compression',
    description: 'Synthetic LVT-style preset (demo)',
    sensitivity: 95,
    bandwidthLabel: '800 Hz – 12 kHz',
    color: '#6ee7b7',
  });
  fillFrdSet(c5, 'lvt_5lb');

  const c7 = new SpeakerConfiguration({
    id: 'lvt_7lb',
    name: '7 lb - Array',
    description: 'Synthetic LVT-style preset (demo)',
    sensitivity: 96,
    bandwidthLabel: '700 Hz – 14 kHz',
    color: '#93c5fd',
  });
  fillFrdSet(c7, 'lvt_7lb');

  const c10 = new SpeakerConfiguration({
    id: 'lvt_10lb',
    name: '10 lb - 2-Way',
    description: 'Synthetic LVT-style preset (demo)',
    sensitivity: 94,
    bandwidthLabel: '600 Hz – 18 kHz',
    color: '#fbbf24',
  });
  fillFrdSet(c10, 'lvt_10lb');

  return [c5, c7, c10];
}
