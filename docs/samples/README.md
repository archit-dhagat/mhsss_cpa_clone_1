# Sample document

`public/samples/sample-document.pdf` is a one-page A4 placeholder opened by every "View" button
(`src/components/ui/ViewDocumentButton.tsx`) until uploads keep real files. It carries the Ksquare
logo (`public/brand/ksquare-logo.png`), the MHSSS seal (`public/brand/ministry-logo.png`) and a
diagonal "Sample Document" watermark.

It was printed from HTML with playwright-core `page.pdf()`. Regenerate with
`node make-sample-pdf.js <repoRoot> <preview.png>` (set the playwright-core and Chromium paths first):

```js
// Throwaway generator for public/samples/sample-document.pdf
// Usage: node make-sample-pdf.js <repoRoot> <pngOut>
const fs = require("fs");
const path = require("path");
const { chromium } = require("C:/Users/ArchitDhagat/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core");
const repo = process.argv[2];
const pngOut = process.argv[3];
const b64 = (p) => fs.readFileSync(path.join(repo, p)).toString("base64");
const ks = b64("public/brand/ksquare-logo.png");
const mh = b64("public/brand/ministry-logo.png");
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; }
body { font-family: "Segoe UI", Arial, sans-serif; color: #1f2933; }
.page { position: relative; width: 210mm; height: 297mm; padding: 18mm 20mm; overflow: hidden; }
header { display: flex; align-items: center; justify-content: space-between; padding-bottom: 8mm; border-bottom: 1px solid #d5dbe1; }
header img.ks { height: 12mm; }
header img.mh { height: 22mm; }
h1 { font-size: 26pt; margin: 14mm 0 2mm; font-weight: 700; }
.sub { font-size: 11pt; color: #5b6670; margin: 0 0 10mm; }
p.body { font-size: 11pt; line-height: 1.6; margin: 0 0 5mm; }
footer { position: absolute; left: 20mm; right: 20mm; bottom: 16mm; border-top: 1px solid #d5dbe1; padding-top: 4mm; font-size: 9pt; color: #5b6670; }
.wm { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%) rotate(-35deg); font-size: 72pt; font-weight: 700; color: rgba(120,130,140,0.16); white-space: nowrap; pointer-events: none; }
</style></head><body><div class="page">
<header><img class="ks" id="ks" src="data:image/png;base64,${ks}" alt="Ksquare"><img class="mh" id="mh" src="data:image/png;base64,${mh}" alt="MHSSS"></header>
<h1>Sample Document</h1>
<p class="sub">Childcare Portal · Demonstration file</p>
<p class="body">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
<p class="body">Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.</p>
<p class="body">Curabitur pretium tincidunt lacus. Nulla gravida orci a odio. Nullam varius, turpis et commodo pharetra, est eros bibendum elit, nec luctus magna felis sollicitudin mauris. Integer in mauris eu nibh euismod gravida.</p>
<div class="wm">Sample Document</div>
<footer>This is a placeholder document for demonstration. It is not an official record.</footer>
</div>
<script>
// Downscale the large Ministry seal so the PDF stays small.
(function(){ const img = document.getElementById("mh"); let done = false; const go = () => { if (done) return; done = true; const c = document.createElement("canvas"); const s = 260; c.width = s; c.height = Math.round(s * img.naturalHeight / img.naturalWidth); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height); img.src = c.toDataURL("image/jpeg", 0.85); document.body.dataset.ready = "1"; }; img.complete ? go() : img.onload = go; })();
</script></body></html>`;
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.LOCALAPPDATA + "/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe" });
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
  await page.setContent(html);
  await page.waitForSelector("body[data-ready='1']");
  await page.waitForTimeout(200);
  fs.mkdirSync(path.join(repo, "public/samples"), { recursive: true });
  await page.pdf({ path: path.join(repo, "public/samples/sample-document.pdf"), format: "A4", printBackground: true, preferCSSPageSize: true });
  await page.screenshot({ path: pngOut });
  await browser.close();
})();
```
