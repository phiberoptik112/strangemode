/**
 * Vite config for deploying AcousticSim under https://strangemode.dev/acoustic_sim/
 * Copy into the acoustic_sim repo root on the Pi (see deploy-acoustic-sim.sh).
 */
import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  base: '/acoustic_sim/',
  publicDir: 'public',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true,
  },
  server: {
    port: 3000,
    open: true,
  },
  optimizeDeps: {
    include: ['three', 'resonance-audio', 'fft.js', 'lil-gui', 'chart.js'],
  },
});
