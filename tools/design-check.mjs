import { chromium } from '/Users/ury/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1600,height:1000}});
for(const view of ['accounts','profile','signin']){await page.goto(`file://${root}/design/prototype.html?view=${view}`);await page.screenshot({path:`${root}/design/${view}-desktop.png`,fullPage:true});console.log(view,await page.evaluate(()=>({title:document.querySelector('h1').textContent,overflow:document.documentElement.scrollWidth>innerWidth})));}
await page.setViewportSize({width:390,height:844});await page.goto(`file://${root}/design/prototype.html`);await page.screenshot({path:`${root}/design/accounts-mobile.png`,fullPage:true});console.log('mobile',await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth})));await browser.close();
