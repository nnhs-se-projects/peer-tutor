// Scripts run outside Next.js, so they load the settings file the app would use:
// .env.production.local on a server (the deploy script links it to
// /srv/apps/peer-tutor/shared/settings.env), .env.local on a laptop. (Next.js
// loads these itself when the app runs.) Settings already in the environment win.
import { existsSync } from 'node:fs';

export function loadEnv(): string {
  for (const file of ['.env.production.local', '.env.local']) {
    if (existsSync(file)) {
      process.loadEnvFile(file);
      return file;
    }
  }
  return 'the environment';
}
