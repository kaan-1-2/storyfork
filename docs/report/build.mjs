// Prints report.html and presentation.html to PDF with the installed Google Chrome.
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();

for (const name of ['report', 'presentation']) {
  await page.goto(new URL(`${name}.html`, import.meta.url).href, { waitUntil: 'networkidle' });
  const report = name === 'report';
  await page.pdf({
    path: file(`${name}.pdf`),
    printBackground: true,
    preferCSSPageSize: true,
    tagged: true,
    outline: report,
    displayHeaderFooter: report,
    headerTemplate: '<span></span>',
    footerTemplate:
      '<div style="width:100%;text-align:center;font:8px Arial;color:#777">StoryFork &middot; <span class="pageNumber"></span></div>',
  });
  console.log(`docs/report/${name}.pdf`);
}
await browser.close();
