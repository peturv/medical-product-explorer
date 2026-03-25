import { config } from 'dotenv';
import { resolve } from 'path';

// Here we could do switching based on the environment variable NODE_ENV for different environments.
// .env.local is the default convention we use for development.
export function initEnv() {
  config({ path: resolve(process.cwd(), '.env.local'), quiet: true });
}