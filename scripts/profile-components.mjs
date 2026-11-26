import {chromium} from '@playwright/test';
import {createServer} from 'node:http';
import {readFileSync,writeFileSync,existsSync,mkdirSync,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {catalogue} from '../src/showcase/catalogue.ts';
const phase=process.argv[2]??'before';
const root=resolve('showcase-dist');const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer((req,res)=>{let path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(path===root)path=resolve(root,'index.html');if(!path.startsWith(root)||!existsSync(path)||!statSync(path).isFile()){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',mime[extname(path)]??'application/octet-stream');res.end(readFileSync(path));});
await new Promise(r=>server.listen(5178,'127.0.0.1',r));
const browser=await chromium.launch({channel:'msedge',headless:true});const context=await browser.newContext({viewport:{width:1440,height:900}});const page=await context.newPage();
await page.addInitScript(()=>{localStorage.setItem('materialfluid.preferences',JSON.stringify({locale:'en',theme:'light'}));window.auditLong=[];new PerformanceObserver(list=>window.auditLong.push(...list.getEntries().map(x=>({start:x.startTime,duration:x.duration})))).observe({type:'longtask',buffered:true});});
const cdp=await context.newCDPSession(page);await cdp.send('Performance.enable');
const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
const results=process.env.MF_PROFILE_RESUME==='1'?JSON.parse(readFileSync(`.cache/profiles/performance-${phase}.json`)).results:[];
try{
 for(const entry of catalogue){
  if(results.some(row=>row.id===entry.id))continue;
  const errors=[];const listener=e=>errors.push(e.message);page.on('pageerror',listener);
  const loadStart=performance.now();await page.goto('http://127.0.0.1:5178/?profile='+entry.id+'#/components/'+entry.id,{waitUntil:'domcontentloaded'});await page.locator('main').first().waitFor({state:'attached',timeout:30000});await page.waitForTimeout(1000);const readyMs=performance.now()-loadStart;
  const start=await metrics();const idleStart=await page.evaluate(()=>performance.now());await page.waitForTimeout(500);const idle=await metrics();
  const button=page.locator('.demo-primary button:not([disabled]),.demo-primary input:not([disabled]),.demo-primary [role="slider"],.timepicker-preview button:not([disabled]),.timepicker-preview input:not([disabled])').first();let interaction='none';
  const before=await metrics();if(await button.count()){try{await button.click({timeout:3000});interaction='click';}catch(e){interaction=e.message.split('\n')[0];}}await page.waitForTimeout(700);const after=await metrics();page.off('pageerror',listener);
  const runtime=await page.evaluate(s=>({longTasks:window.auditLong.filter(x=>x.start>=s),nodes:document.getElementsByTagName('*').length,resources:performance.getEntriesByType('resource').filter(x=>x.initiatorType==='script').map(x=>({name:new URL(x.name).pathname,bytes:x.encodedBodySize})),heap:performance.memory?.usedJSHeapSize}),idleStart);
  const row={id:entry.id,readyMs,idleTaskMs:(idle.TaskDuration-start.TaskDuration)*1000,idleLayouts:idle.LayoutCount-start.LayoutCount,interaction,interactionTaskMs:(after.TaskDuration-before.TaskDuration)*1000,interactionLayouts:after.LayoutCount-before.LayoutCount,errors,...runtime};results.push(row);console.log(entry.id,Math.round(row.idleTaskMs),Math.round(row.interactionTaskMs));
 }
}finally{mkdirSync('.cache/profiles',{recursive:true});writeFileSync(`.cache/profiles/performance-${phase}.json`,JSON.stringify({phase,engine:'Microsoft Edge headless',viewport:'1440x900',environment:'local production showcase; unthrottled; sequential warm cache; default presets; one first-control click; 500ms idle + 700ms interaction observation',results},null,2));await browser.close();server.close();}
