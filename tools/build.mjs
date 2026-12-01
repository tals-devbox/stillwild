import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'dist');
await fs.mkdir(out,{recursive:true});
for(const name of ['index.html','style.css','src','assets'])await fs.cp(path.join(root,name),path.join(out,name),{recursive:true});
await fs.writeFile(path.join(out,'.nojekyll'),'');
console.log('Static game built to dist/');
