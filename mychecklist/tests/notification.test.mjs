import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BUILD} from '../../docs/mychecklist/model.js';

// The native bridge is simulated. Android verifies the real signed metadata independently.
test('Foreground update prompts wait for edits, suppress duplicates, retry after reconnect and skip same/older builds',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const tick=ms=>t.mock.timers.tick(ms);
 let open=false,editing=true,checks=0,prompts=0,online,answer;
 const next=code=>({phase:'offer',code,version:'9.0.0',notes:'Versi ujian'});
 answer=next(BUILD+1);
 globalThis.document={hidden:false,querySelector:()=>open};
 globalThis.window={
  addEventListener(type,fn){if(type==='online')online=fn},
  MyChecklistNative:{request(id,method){
   assert.equal(method,'check');checks++;window.mcReply(id,true,answer);
  }}
 };
 const {updates}=await import('../../docs/mychecklist/update.js');
 const u=updates({
  panel(title){assert.match(title,/tersedia/);open=true;prompts++},
  action:()=>'',esc:String,local:{get:()=>null,set:()=>{}},tell:()=>{},
  canShow:()=>!editing&&!open&&!document.hidden
 });
 u.start();tick(350);await new Promise(ok=>setImmediate(ok));
 tick(2500);assert.equal(prompts,0);
 editing=false;tick(1000);assert.equal(prompts,1);assert.equal(checks,1);
 open=false;window.mcUpdate(answer);tick(2000);assert.equal(prompts,1);
 u.pause();u.pause();await Promise.all([u.resume(),u.resume()]);tick(1000);
 assert.equal(prompts,2);assert.equal(checks,2);
 open=false;
 for(const code of [BUILD,BUILD-1,undefined]){
  answer=next(code);u.pause();await u.resume();tick(1500);
  assert.equal(u.status(),'Versi terkini');assert.equal(prompts,2);
 }
 answer={phase:'offline'};u.pause();await u.resume();tick(1000);assert.equal(prompts,2);
 answer=next(BUILD+2);online();online();await new Promise(ok=>setImmediate(ok));tick(1000);
 assert.equal(prompts,3);assert.equal(checks,7);
 open=false;u.pause();window.mcUpdate(next(BUILD+3));tick(800);assert.equal(prompts,3);
 delete globalThis.window;delete globalThis.document;
});
