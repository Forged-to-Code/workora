import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ command, mode }) => {
  if (command !== 'build') return {};

  const env = loadEnv(mode, process.cwd(), 'VITE_');
  if (env.VITE_DEMO_MODE === 'true') return {};

  const required = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'];
  const missing = required.filter(name => !env[name]?.trim());
  if (missing.length) {
    throw new Error(`Configure ${missing.join(' and ')} before building Workora in live mode.`);
  }

  const url = URL.parse(env.VITE_SUPABASE_URL);
  if (url?.protocol !== 'https:' && url?.protocol !== 'http:') {
    throw new Error('VITE_SUPABASE_URL must be the HTTP or HTTPS URL of your Supabase project.');
  }
  if (env.VITE_SUPABASE_PUBLISHABLE_KEY.startsWith('sb_secret_')) {
    throw new Error('Use a Supabase publishable key for VITE_SUPABASE_PUBLISHABLE_KEY.');
  }
  return {};
});
