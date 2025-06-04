const { chromium } = require('@playwright/test');
const axeCore = require('axe-core');

async function runA11yAudit() {
  const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
  const pages = ['/', '/dashboard', '/trading'];
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const results = [];

  for (const path of pages) {
    const page = await context.newPage();
    await page.goto(`${baseUrl}${path}`);
    await page.addScriptTag({ content: axeCore.source });
    const axeResults = await page.evaluate(async () => {
      return await window.axe.run();
    });
    results.push({ path, violations: axeResults.violations });
    await page.close();
  }

  await browser.close();

  console.log('Accessibility Audit Results');
  results.forEach(({ path, violations }) => {
    console.log(`\nPage: ${path}`);
    if (violations.length === 0) {
      console.log('No violations found');
    } else {
      violations.forEach(v => {
        console.log(`- ${v.id}: ${v.description} (${v.nodes.length} instances)`);
      });
    }
  });
}

runA11yAudit().catch(err => {
  console.error(err);
  process.exit(1);
});
