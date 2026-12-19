// Run from the repository root with an offline owner keystore outside the project.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash,sign,createPrivateKey} from 'node:crypto';
import {VERSION,BUILD} from '../docs/mychecklist/model.js';
const dir=process.env.MYCHECKLIST_SIGNING_DIR;
if(!dir)throw Error('Set MYCHECKLIST_SIGNING_DIR to your private signing folder.');
const apk='mychecklist/MyChecklist-'+VERSION+'.apk',p12=dir+'/MyChecklist.p12',pass='file:'+dir+'/password';
execFileSync(process.env.ANDROID_HOME+'/build-tools/35.0.0/apksigner',['sign','--ks',p12,'--ks-key-alias','mychecklist','--ks-pass',pass,'--v4-signing-enabled','false','--out',apk,'build/aligned.apk'],{stdio:'inherit'});
const bytes=readFileSync(apk);
const payload=Buffer.from(JSON.stringify({package:'my.kai.mychecklist',version:VERSION,code:BUILD,minSdk:26,size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),notes:readFileSync('mychecklist/notes.txt','utf8').trim()}));
const privatePem=execFileSync('openssl',['pkcs12','-in',p12,'-nocerts','-nodes','-passin',pass]);
const key=createPrivateKey(privatePem);privatePem.fill(0);
const signature=sign('sha256',payload,key);
writeFileSync('mychecklist/latest.json',JSON.stringify({payload:payload.toString('base64'),signature:signature.toString('base64')},null,2)+'\n');
await import('./verify.mjs');
