import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {verify,X509Certificate,createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {VERSION,BUILD} from '../docs/mychecklist/model.js';
const hash=data=>createHash('sha256').update(data).digest('hex');
const signed=JSON.parse(readFileSync('mychecklist/latest.json'));
const body=Buffer.from(signed.payload,'base64');
const cert=new X509Certificate(readFileSync('mychecklist/release.crt'));
const signer='31c34dc3fc90c253482ae924811d1af345afa7155ff827e51af1c951cfdcbb2f';
assert.equal(hash(cert.raw),signer);
assert.ok(verify('sha256',body,cert.publicKey,Buffer.from(signed.signature,'base64')));
const info=JSON.parse(body.toString());
const apk='mychecklist/MyChecklist-'+VERSION+'.apk',bytes=readFileSync(apk);
assert.equal(info.version,VERSION);assert.equal(info.code,BUILD);assert.equal(info.package,'my.kai.mychecklist');
assert.equal(info.size,bytes.length);assert.equal(info.sha256,hash(bytes));
assert.equal(info.notes,readFileSync('mychecklist/notes.txt','utf8').trim());
const bt=process.env.ANDROID_HOME+'/build-tools/35.0.0/';
const signing=execFileSync(bt+'apksigner',['verify','--print-certs',apk]).toString();
assert.ok(signing.includes('certificate SHA-256 digest: '+signer));
const badging=execFileSync(bt+'aapt',['dump','badging',apk]).toString();
assert.ok(badging.includes("name='"+info.package+"' versionCode='"+info.code+"' versionName='"+VERSION+"'"));
assert.ok(badging.includes("sdkVersion:'"+info.minSdk+"'"));
for(const entry of execFileSync('unzip',['-Z1',apk]).toString().split('\n')){
 if(entry.startsWith('assets/'))assert.equal(hash(execFileSync('unzip',['-p',apk,entry])),hash(readFileSync('docs/mychecklist/'+entry.slice(7))),entry);
}
console.log('Signature, release metadata, package, version, web assets and checksums verified.', info);
