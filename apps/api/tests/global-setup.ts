import { execSync } from 'node:child_process';
import { config } from 'dotenv';
import { urlDoBancoDeTeste } from './banco-de-teste.js';

/** Recria o banco de teste do zero (migrations) uma vez por execução da suíte. */
export default function setup() {
  config();
  const url = urlDoBancoDeTeste();
  execSync('npx prisma migrate reset --force --skip-seed --skip-generate', {
    stdio: 'pipe',
    env: { ...process.env, DATABASE_URL: url, SHADOW_DATABASE_URL: process.env.SHADOW_DATABASE_URL ?? url },
  });
}
