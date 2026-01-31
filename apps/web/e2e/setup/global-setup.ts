import { chromium, FullConfig } from '@playwright/test';

async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL || 'http://localhost:3000';
  const apiURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  console.log('🔧 Setting up E2E tests...');
  console.log(`Web App URL: ${baseURL}`);
  console.log(`API URL: ${apiURL}`);

  // Launch browser for setup
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  // Check if services are running
  try {
    await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 10000 });
    console.log('✅ Web app is accessible');
  } catch (error) {
    console.error('❌ Web app is not accessible. Make sure to run `pnpm dev:web`');
    throw error;
  }

  await browser.close();

  console.log('✅ Setup complete');
}

export default globalSetup;
