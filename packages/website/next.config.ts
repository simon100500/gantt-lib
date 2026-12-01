// START_MODULE_CONTRACT
// PURPOSE: Configure the demo website for development and production.
// SCOPE: Isolate Next.js output by phase and compile workspace sources for development HMR.
// INPUTS: Next.js phase, webpack development mode and the workspace source directory.
// OUTPUTS: Separate dev artifacts and a production build that consumes the bundled library.
// END_MODULE_CONTRACT
import path from 'node:path';
import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

// Исходники gantt-lib (воркспейс). Пакет собирается в dist, но для HMR в dev
// компилируем именно исходники: правки библиотеки подхватываются сразу, без
// пересборки dist и перезагрузки страницы.
const libSrc = path.resolve(__dirname, '../gantt-lib/src');

const nextConfig = (phase: string): NextConfig => ({
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
  reactStrictMode: true,
  transpilePackages: ['gantt-lib'],
  webpack: (config, { dev }) => {
    if (dev) {
      config.resolve.alias = {
        ...config.resolve.alias,
        // Точное совпадение: barrel и глобальный CSS берём из src (тот же файл,
        // что импортит index.ts, поэтому дубля стилей нет).
        'gantt-lib$': path.join(libSrc, 'index.ts'),
        'gantt-lib/styles.css$': path.join(libSrc, 'styles.css'),
      };
    }
    return config;
  },
});

export default nextConfig;
