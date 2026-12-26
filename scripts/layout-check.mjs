// Run with playwright-core and Chrome installed. Example: node scripts/layout-check.mjs 375x667 900x650 1154x706
import { standalone } from './standalone.mjs';
import { createRequire } from 'node:module';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const dir=mkdtempSync(tmpdir()+'/deus-check-');
console.log(dir)
await standalone('scripts/layout-audit.tsx',dir+'/audit.html','Проверка');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const specs=process.argv.slice(2);
  const workers=Number(process.env.WORKERS||1);
  await Promise.all(Array.from({length:workers},(_,i)=>specs.map(async spec=>{
    const [width,height]=spec.split('x').map(Number);
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    page.on('pageerror',e=>console.error(e.stack.slice(0,350)));
    await page.goto(pathToFileURL(dir+'/audit.html').href);
    const forms=await page.evaluate(async()=>{await document.fonts.ready;return window.forms});
    if(!forms)throw Error('Startup');
    for(const form of forms.slice(0,Number(process.env.LIMIT||46)).filter((_,j)=>j%workers===i)){

      const start=Date.now();
      const result=await page.evaluate(args=>window.scan(...args),[form,process.env.LEVEL||'normal',Number(process.env.EPISODE)||0,process.env.EVENT]);
      console.log(spec,form,Date.now()-start,JSON.stringify(result.counts),result.issues.length,result.shifts.length);
      if(result.issues.length||result.shifts.length)process.exitCode=1;
      writeFileSync(dir+'/'+spec+'-'+form+'.json',JSON.stringify(result));
    }
  })).flat());
}finally{await browser.close();rmSync(dir+'/audit.html');console.log(dir)}
