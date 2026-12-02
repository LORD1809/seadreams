import fs from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const cache=path.join(root,'.vinext/fonts');
for(const family of await fs.readdir(cache)){
  const folder=path.join(cache,family);
  const cssFile=path.join(folder,'style.css');
  let css;try{css=await fs.readFile(cssFile,'utf8');}catch{continue;}
  const output=path.join(root,'public/fonts/cached',family);
  await fs.mkdir(output,{recursive:true});
  css=css.replace(/url\(([^)]+\.woff2)\)/g,(_,url)=>{
    const file=path.basename(url);
    if(!/^[a-z0-9-]+\.woff2$/.test(file))throw Error('Unexpected cached font filename');
    return `url(/fonts/cached/${family}/${file})`;
  });
  for(const file of await fs.readdir(folder))if(file.endsWith('.woff2'))await fs.copyFile(path.join(folder,file),path.join(output,file));
  await fs.writeFile(cssFile,css);
}
console.log('Prepared cached font files at stable public URLs.');
