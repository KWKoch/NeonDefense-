// Runs after `npx cap add android`: portrait lock, launcher icon from the game's icon, version numbers.
import fs from 'node:fs'; import path from 'node:path';
const A='android/app/src/main', RES=A+'/res';
let m=fs.readFileSync(A+'/AndroidManifest.xml','utf8');
if(!m.includes('screenOrientation')) m=m.replace('<activity','<activity android:screenOrientation="portrait"');
fs.writeFileSync(A+'/AndroidManifest.xml',m);
const icon=fs.readFileSync('../icon-512.png');
for(const d of fs.readdirSync(RES)){
  if(d==='mipmap-anydpi-v26'||d==='mipmap-anydpi'){ fs.rmSync(path.join(RES,d),{recursive:true}); continue; }
  if(d.startsWith('mipmap-')) for(const n of ['ic_launcher.png','ic_launcher_round.png','ic_launcher_foreground.png']) fs.writeFileSync(path.join(RES,d,n),icon);
}
const run=process.env.GITHUB_RUN_NUMBER||'1', g='android/app/build.gradle';
let b=fs.readFileSync(g,'utf8');
b=b.replace(/versionCode \d+/,'versionCode '+run).replace(/versionName "[^"]*"/,'versionName "1.0.'+run+'"');
fs.writeFileSync(g,b); console.log('prepared, build',run);
