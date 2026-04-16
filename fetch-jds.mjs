import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const urls = [
  'https://jobs.ashbyhq.com/solace/019c9ce5-4053-4f5b-a639-d75a9e862c56',
  'https://jobs.ashbyhq.com/sitemate/387b6a46-d81d-4d2d-b460-3c94631b96d8',
  'https://jobs.ashbyhq.com/maxrewards/bfbee29a-33b5-4029-b5f4-77103ed503d1',
  'https://jobs.ashbyhq.com/Jerry/a49a9b4b-a250-4fff-bc06-1caf0f1ff666',
  'https://jobs.ashbyhq.com/VST/dd498061-640d-4671-bed8-4acb7cce4677',
  'https://jobs.ashbyhq.com/maxrewards/d4d17346-6cac-4673-bb36-2588ddf371df'
];

const outputDir = 'jds/batch-1';
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const browser = await chromium.launch();
const page = await browser.newPage();

for (const url of urls) {
  try {
    console.log(`Fetching: ${url}`);

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000); // Wait for dynamic content

    const content = await page.evaluate(() => {
      // Try to get the main job description content
      const selectors = [
        'main',
        '[role="main"]',
        'article',
        '.job-description',
        '#job-description',
        '[class*="job"]',
        '[class*="posting"]',
        'body'
      ];

      for (const selector of selectors) {
        const el = document.querySelector(selector);
        if (el && el.innerText.length > 200) {
          return el.innerText;
        }
      }

      return document.body.innerText;
    });

    // Extract company/role from URL for filename
    const urlParts = url.split('/');
    const company = urlParts[3];
    const id = urlParts[4].substring(0, 8);
    const filename = `${company}-${id}.txt`;

    const filepath = path.join(outputDir, filename);
    fs.writeFileSync(filepath, content, 'utf8');
    console.log(`✅ Saved: ${filename}`);

  } catch (error) {
    console.error(`❌ Error fetching ${url}:`, error.message);
  }
}

await browser.close();
console.log('\nDone!');
