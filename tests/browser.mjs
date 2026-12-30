import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {chromium} from 'playwright';
const assets = {'/':['index.html','text/html'], '/styles.css':['styles.css','text/css'], '/app.js':['app.js','text/javascript']};
const server = createServer(async(req,res)=>{
 const a=assets[req.url]; if(!Array.isArray(a)){res.writeHead(404).end();return;}
 try{res.writeHead(200,{'content-type':a[1]}).end(await readFile(new URL('../'+a[0],import.meta.url)));}catch{res.destroy();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url=process.env.BLUEPRINT_TEST_URL||`http://127.0.0.1:${server.address().port}/`;
let browser;
try {
 browser=await chromium.launch();
 const context=await browser.newContext({reducedMotion:'reduce',viewport:{width:1440,height:900},permissions:['clipboard-read','clipboard-write']});
 const page=await context.newPage();
 const errors=[]; const requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
 await page.clock.setFixedTime(new Date('2027-02-01T12:00:00'));
 assert.equal((await page.goto(url)).status(),200);
 assert.match(await page.locator('#days-left').textContent(),/days left in 2027/);
 await page.locator('#word-input').fill('Momentum');
 const names=['Complete a portfolio project','Build a savings buffer','Plan a national park trip','Take a weekly long walk','Finish a photography course','Start a reading journal'];
 for(const [index,text] of names.entries()){
  await page.getByRole('button',{name:'+ Add Goal',exact:true}).nth(index).click();
  await page.locator('#goal-text').fill(text);
  await page.locator('#goal-quarter').selectOption(`Q${index%4+1}`);
  await page.locator('.btn-primary').click();
 }
 await page.locator('.goal-check').first().click();await page.reload();
 assert.equal(await page.locator('.goal-check.done').count(),1);
 assert.equal(await page.locator('.tl-pill').count(),names.length);
 await page.getByRole('button',{name:/Copy Summary/}).click();
 await page.getByText(/Copied to clipboard/).waitFor();
 assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Word of the Year: Momentum/);
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:/Save Blueprint/}).click()]);
 const data=await readFile(await download.path());
 assert.equal(JSON.parse(data).goals.length,names.length);
 const upload=(p,bytes)=>p.locator('#file-input').setInputFiles({name:'blueprint.json',mimeType:'application/json',buffer:bytes});
 await upload(page,Buffer.from('{"word":"Invalid","goals":[42]}'));
 await page.getByText(/Invalid blueprint/).waitFor();
 assert.equal(await page.locator('.goal-item').count(),names.length);
 const phone=await browser.newPage({reducedMotion:'reduce',viewport:{width:390,height:844}});
 await phone.goto(url);await upload(phone,data);await phone.getByText(/Blueprint loaded/).waitFor();
 assert.equal(await phone.locator('.goal-check.done').count(),1);
 phone.once('dialog',d=>d.dismiss());await upload(phone,Buffer.from('{"word":"","goals":[]}'));
 assert.equal(await phone.locator('.goal-item').count(),names.length);
 for(const width of [390,320]){await phone.setViewportSize({width,height:844});assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Overflow at ${width}`);}
 assert.deepEqual(errors,[]);assert(requests.every(x=>new URL(x).origin===new URL(url).origin));
 if(process.env.BLUEPRINT_SOCIAL_PREVIEW==='1'){
  const preview=await context.newPage({viewport:{width:1200,height:630}});
  await preview.setViewportSize({width:1200,height:630});
  await preview.clock.setFixedTime(new Date('2027-01-01T12:00:00'));
  await preview.goto(url);
  await preview.locator('h1').waitFor();
  assert.equal(await preview.evaluate(()=>scrollY),0);
  await preview.screenshot({path:'social-preview.png',animations:'disabled'});
 }
 console.log('Browser checks passed: goals, timeline, completion, persistence, clipboard, import/export, invalid file rejection, replacement confirmation, mobile widths and no external requests.');
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
