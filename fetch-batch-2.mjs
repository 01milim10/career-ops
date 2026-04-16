import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const urls = [
  'https://jobs.ashbyhq.com/lightdash/9efa292a-cc34-4388-90a2-2bed5126ace4',
  'https://jobs.ashbyhq.com/Cred%20Platform/89fb9e97-3d9b-4e67-ae7e-ca7216f2b088',
  'https://jobs.ashbyhq.com/notabene/f74812b6-72ec-4034-b3b3-24ffbab85b08',
  'https://jobs.ashbyhq.com/deel/5d786614-7454-43c0-b6e2-68ba0c0bbf10',
  'https://job-boards.greenhouse.io/wizardcommerce/jobs/5650793004',
  'https://job-boards.greenhouse.io/perfectserve/jobs/5844598004',
  'https://job-boards.greenhouse.io/truebill/jobs/7637297003'
];

const outputDir = 'jds/batch-2';
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const browser = await chromium.launch();
const page = await browser.newPage();

for (const url of urls) {
  try {
    console.log(`Fetching: ${url}`);

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000); // Wait for dynamic content

    const content = await page.evaluate(() => {
      // Try multiple selectors for job description
      const selectors = [
        'main',
        '[role="main"]',
        'article',
        '.job-description',
        '#job-description',
        '[class*="job"]',
        '[class*="posting"]',
        '[class*="description"]',
        'section',
        'body'
      ];

      for (const selector of selectors) {
        const el = document.querySelector(selector);
        if (el && el.innerText.length > 300) {
          // Filter out EEO survey text
          let text = el.innerText;
          if (text.includes('Why are you being asked to complete this form?')) {
            // Skip EEO section
            const sections = text.split(/__|~~|##|For government reporting/);
            for (const section of sections) {
              if (section.length > 300 && !section.includes('disability') && !section.includes('veteran')) {
                return section.trim();
              }
            }
          }
          return text;
        }
      }

      return document.body.innerText;
    });

    // Extract company/role from URL for filename
    const urlParts = url.split('/');
    const company = urlParts[3].replace(/job-boards\.greenhouse\.io/, 'greenhouse-' + urlParts[4]);
    const id = urlParts[6]?.substring(0, 8) || Date.now().toString();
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
