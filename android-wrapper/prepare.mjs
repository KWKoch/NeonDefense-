// Runs after `npx cap add android`: portrait lock, launcher icons from icons/res, version numbers.
import fs from 'node:fs'; import path from 'node:path';
const A='android/app/src/main', RES=A+'/res';
let m=fs.readFileSync(A+'/AndroidManifest.xml','utf8');
if(!m.includes('screenOrientation')) m=m.replace('<activity','<activity android:screenOrientation="portrait"');
fs.writeFileSync(A+'/AndroidManifest.xml',m);
/* launcher icons: drawn per density by icons/make-icons.mjs (legacy square + round, adaptive background/foreground layers) */
for(const d of fs.readdirSync(RES)){
  if(d==='mipmap-anydpi-v26'||d==='mipmap-anydpi'){ fs.rmSync(path.join(RES,d),{recursive:true}); continue; }
  if(d.startsWith('mipmap-')) for(const n of ['ic_launcher.png','ic_launcher_round.png','ic_launcher_foreground.png','ic_launcher_background.png']) fs.rmSync(path.join(RES,d,n),{force:true});
}
fs.cpSync('icons/res',RES,{recursive:true});
const run=process.env.GITHUB_RUN_NUMBER||'1', g='android/app/build.gradle';
let b=fs.readFileSync(g,'utf8');
b=b.replace(/versionCode \d+/,'versionCode '+run).replace(/versionName "[^"]*"/,'versionName "1.0.'+run+'"');
b+="\n/* the sign-in plugin pulls androidx.browser 1.9.0, which needs a newer Android Gradle plugin than Capacitor 7 ships: pin the last compatible one */\nconfigurations.all { resolutionStrategy { force 'androidx.browser:browser:1.8.0' } }\n";
fs.writeFileSync(g,b); console.log('prepared, build',run);
