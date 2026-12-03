import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const base = env.VITE_BASE_PATH && env.VITE_BASE_PATH.length > 0 ? env.VITE_BASE_PATH : '/';
  return {
    base,
    test: {
      environment: 'node',
      include: ['tests/**/*.test.ts']
    }
  } as unknown as import('vitest/config').ViteUserConfig;
});
