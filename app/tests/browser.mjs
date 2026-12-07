import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase } from '../src/database.mjs';
import { createApp } from '../src/server.mjs';
const playwrightSource=process.env.MEMBERDESK_PLAYWRIGHT_PATH || 'playwright';
const { chromium }=await import(playwrightSource);
const playwrightVersion=JSON.parse(readFileSync(new URL('./package.json',import.meta.resolve(playwrightSource)),'utf8')).version;
const root=path.resolve(import.meta.dirname,'../..'),tmp=mkdtempSync(path.join(os.tmpdir(),'memberdesk-browser-'));
const db=openDatabase(path.join(tmp,'browser.sqlite')),{server,service}=createApp({db});
const password='MemberDeskDemo!26';
const admin=await service.register({email:'admin@memberdesk.test',name:'Club Administrator',password});
db.prepare("UPDATE users SET role='admin',status='active' WHERE id=?").run(admin.id);
for(const [name,email,state] of [['Alex Brooks','alex@memberdesk.test','active'],['Jordan Lee','jordan@memberdesk.test','active'],['Sam Rivera','sam@memberdesk.test','suspended']]){const u=await service.register({email,name,password});db.prepare('UPDATE users SET status=? WHERE id=?').run(state,u.id);}
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const url=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({headless:true});const errors=[],external=[],checks=[];mkdirSync(path.join(root,'evidence'),{recursive:true});mkdirSync(path.join(root,'ppt/images'),{recursive:true});
const context=async()=>{const c=await browser.newContext({viewport:{width:1600,height:1000},timezoneId:'Asia/Bangkok'});await c.route('**/*',route=>{if(route.request().url().startsWith(url)||route.request().url().startsWith('data:'))route.continue();else{external.push(route.request().url());route.abort();}});c.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));return c;};
const memberContext=await context(),adminContext=await context(),member=await memberContext.newPage(),staff=await adminContext.newPage();
async function visible(page,text){await page.getByText(text,{exact:true}).waitFor({state:'visible'});}
async function login(page,email){await page.goto(`${url}/#/login`);await page.getByLabel('Email address').fill(email);await page.getByLabel('Password',{exact:true}).fill(password);await page.getByRole('button',{name:'Sign in',exact:true}).click();}
async function shot(page,name){await page.screenshot({path:path.join(root,'ppt/images',name+'.png'),fullPage:true});
  if(name==='04-account-directory')await page.locator('.table-wrap').screenshot({path:path.join(root,'ppt/images/directory-detail.png')});
  if(name==='10-audit-history'){await page.evaluate(()=>scrollTo(0,0));const a=await page.locator('.audit-item').nth(0).boundingBox(),b=await page.locator('.audit-item').nth(1).boundingBox();await page.screenshot({path:path.join(root,'ppt/images/audit-detail.png'),clip:{x:a.x,y:a.y,width:a.width,height:b.y+b.height-a.y}});}
}
try{
  await member.goto(`${url}/#/register`);await member.getByLabel('Display name').fill('Maya Chen');await member.getByLabel('Email address').fill('maya@memberdesk.test');await member.getByLabel('Password',{exact:true}).fill(password);
  await member.getByRole('button',{name:'Submit application'}).click();await visible(member,'Application submitted. Sign in to view your review status.');checks.push('Registration creates a pending account');
  await login(member,'maya@memberdesk.test');await visible(member,'Your application is awaiting review.');await shot(member,'05-pending-member');
  await member.getByRole('button',{name:'Open member resources →'}).click();await visible(member,'This area is not available.');checks.push('Pending resource access is denied');
  await member.getByRole('button',{name:'Back to my profile'}).click();await member.getByLabel('About you').fill('Software engineering student and photography enthusiast.');await member.getByRole('button',{name:'Save profile'}).click();await visible(member,'Your profile has been saved.');await member.reload();await visible(member,'Your application is awaiting review.');assert.equal(await member.getByLabel('About you').inputValue(),'Software engineering student and photography enthusiast.');checks.push('Profile changes survive page reload');
  await login(staff,'admin@memberdesk.test');await visible(staff,'Account directory');await shot(staff,'04-account-directory');
  await staff.getByLabel('Search accounts').fill('zz-no-match');await staff.getByRole('button',{name:'Search',exact:true}).click();await visible(staff,'No accounts match this search.');await staff.getByRole('button',{name:'Clear filters'}).click();await visible(staff,'Account directory');checks.push('Account search has a usable empty state');
  await staff.getByRole('button',{name:'Review Maya Chen'}).click();await visible(staff,'Membership decision');await staff.getByLabel('Decision reason').fill('Student roster verified for club membership.');await shot(staff,'06-account-review');
  const stale=await adminContext.newPage();await stale.goto(staff.url());await visible(stale,'Membership decision');
  await staff.getByRole('button',{name:'Approve account',exact:true}).click();await visible(staff,'Decision saved. The account status and audit history are up to date.');checks.push('Administrator approval updates the account');
  await stale.getByLabel('Decision reason').fill('A conflicting review from an older tab.');await stale.getByRole('button',{name:'Reject application'}).click();await visible(stale,'Another update was saved first. Refresh and review the latest account.');await stale.close();checks.push('A stale review shows a conflict instead of overwriting');
  await member.reload();await visible(member,'You have access to member resources.');await shot(member,'07-active-member');await member.getByRole('button',{name:'Open member resources →'}).click();await visible(member,'Welcome to the club.');await shot(member,'08-member-resources');checks.push('Approved member accesses protected resources');
  await staff.getByLabel('Decision reason').fill('Membership ended after the demonstration.');await staff.getByRole('button',{name:'Suspend account',exact:true}).click();await visible(staff,'Decision saved. The account status and audit history are up to date.');
  await member.getByRole('button',{name:'Refresh member access'}).click();await visible(member,'Your session has ended. Please sign in again.');await shot(member,'09-session-ended');checks.push('Suspension rejects an existing browser session');
  await member.getByLabel('Email address').fill('maya@memberdesk.test');await member.getByLabel('Password',{exact:true}).fill(password);await member.getByRole('button',{name:'Sign in',exact:true}).click();await visible(member,'This account is suspended. Contact the club administrator.');checks.push('Suspended member cannot sign in again');
  await staff.getByRole('button',{name:'View full account history →'}).click();await visible(staff,'Every decision has a history.');await visible(staff,'Reason: Membership ended after the demonstration.');await shot(staff,'10-audit-history');checks.push('Audit history closes the lifecycle with a reason');
  const mobile=await adminContext.newPage();await mobile.setViewportSize({width:390,height:844});await mobile.goto(`${url}/#/accounts`);await visible(mobile,'Account directory');assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await mobile.screenshot({path:path.join(root,'evidence/mobile-accounts.png'),fullPage:true});await mobile.goto(`${url}/#/profile`);await visible(mobile,'Personal profile');assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await mobile.screenshot({path:path.join(root,'evidence/mobile-profile.png'),fullPage:true});checks.push('Mobile accounts and profile fit the viewport');
  const texts=await Promise.all([staff.locator('body').innerText(),member.locator('body').innerText(),mobile.locator('body').innerText()]);assert(!texts.some(s=>/[\u4e00-\u9fff]/.test(s)));assert.deepEqual(errors,[]);assert.deepEqual(external,[]);checks.push('English UI has no JavaScript errors or external requests');
  const report={date:'2026-11-24',passed:checks.length,checks,errors,externalRequests:external,screenshotSource:'An isolated SQLite test instance with fictional club accounts. Actual browser captures.',playwrightVersion,browser:await browser.version()};writeFileSync(path.join(root,'evidence/browser-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));db.close();rmSync(tmp,{recursive:true,force:true});}
