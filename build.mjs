// Publish runtime assets only; source documents and verification reports stay private.
import {mkdir,copyFile,readdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname,resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
const root=dirname(fileURLToPath(import.meta.url));
const source=resolve(root,'simulasi-kredit-main');
const target=resolve(root,'dist');
if(relative(root,target)!=='dist')throw Error('Unexpected output directory');
const files=['index.html','pegawai-plus.html','kendaraan.html','kredit-usaha-prk.html','deposito.html',
 'kalkulator-nim/index.html','firebase-monitor.js','online-funding-admin.js','report-export.js',
 'user-management.js','vehicle-calc.js','vehicle-ui.js','theme.css','theme.js',
 'premium-v2.css','premium-v2.js','manifest.webmanifest','sw.js','icon-192.png','icon-512.png','apple-touch-icon.png'];
await mkdir(target,{recursive:true});
const hashes=[];
for(const file of files){
 const output=resolve(target,file);
 if(relative(target,output).startsWith('..'))throw Error('Unexpected asset path');
 await mkdir(dirname(output),{recursive:true});
 await copyFile(resolve(source,file),output);
 const data=await readFile(output);
 hashes.push({file,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')});
}
async function verifyDirectory(dir){
 for(const entry of await readdir(dir,{withFileTypes:true})){
  const path=resolve(dir,entry.name);
  if(entry.isDirectory())await verifyDirectory(path);
  else if(!files.includes(relative(target,path).replaceAll('\\','/')))throw Error('Unexpected file in dist: '+entry.name);
 }
}
await verifyDirectory(target);
await writeFile(resolve(root,'build-manifest.json'),JSON.stringify({files:hashes},null,2)+'\n');
console.log('Build complete: '+files.length+' runtime files in dist/.');
