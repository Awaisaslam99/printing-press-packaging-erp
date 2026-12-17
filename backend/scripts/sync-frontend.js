import { createRequire } from 'module';
const require = createRequire(import.meta.url);
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const frontendDistDir = path.resolve(__dirname, '../../frontend/dist');
const backendPublicDir = path.resolve(__dirname, '../public');

async function pathExists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function syncFrontendBuild() {
  const distExists = await pathExists(frontendDistDir);

  if (!distExists) {
    console.error(`Frontend build folder not found at: ${frontendDistDir}`);
    console.error('Run the frontend build first, then sync into backend/public.');
    process.exit(1);
  }

  await fs.rm(backendPublicDir, { recursive: true, force: true });
  await fs.mkdir(backendPublicDir, { recursive: true });

  await fs.cp(frontendDistDir, backendPublicDir, { recursive: true });

  const indexHtmlPath = path.join(backendPublicDir, 'index.html');
  const indexExists = await pathExists(indexHtmlPath);

  if (!indexExists) {
    console.error(`Sync completed but index.html was not found at: ${indexHtmlPath}`);
    process.exit(1);
  }

  console.log('Frontend build synced successfully.');
  console.log(`From: ${frontendDistDir}`);
  console.log(`To:   ${backendPublicDir}`);
}

syncFrontendBuild().catch((err) => {
  console.error('Failed to sync frontend build:', err);
  process.exit(1);
});
