import {writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {spawnSync} from 'node:child_process';
const dir=resolve('.cache/package-smoke');
const entries={'button':['Button'],'icon-button':['IconButton'],'checkbox':['Checkbox'],'provider':['MaterialFluidProvider','useMaterialFluid'],'list':['List'],'tree':['Tree'],'dialog':['Dialog'],'select':['Select']};
await writeFile(join(dir,'component-entries.mjs'),`
import * as kit from 'materialfluid';
for(const [path,names] of Object.entries(${JSON.stringify(entries)})){
 const entry=await import('materialfluid/'+path);
 for(const name of names)if(entry[name]!==kit[name])throw Error('Component identity changed: '+path+'/'+name);
}
console.log('8 installed component entries retain root export identity');
`);
await writeFile(join(dir,'component-entries.tsx'),Object.entries(entries).map(([path,names])=>`import {${names.join(',')}} from 'materialfluid/${path}';`).join('\n')+`
const list=<List virtualized items={[{id:'one',headline:'One'}]}/>;
const tree=<Tree virtualized label="Items" items={[{value:'one',label:'One'}]}/>;
const select=<Select virtualized label="Items" options={[{id:'one',text:'One'}]}/>;
const provider=<MaterialFluidProvider><Button>Action</Button><IconButton label="Action"/><Checkbox/></MaterialFluidProvider>;
void [list,tree,select,provider,Dialog,useMaterialFluid];
`);
for(const args of [[join(dir,'component-entries.mjs')],[resolve('node_modules/typescript/bin/tsc'),'--noEmit','--skipLibCheck','--module','ESNext','--moduleResolution','Bundler','--jsx','react-jsx','--target','ES2022',join(dir,'component-entries.tsx')]]){
 const result=spawnSync(process.execPath,args,{cwd:dir,encoding:'utf8'});
 if(result.status!==0)throw Error(result.stderr||result.stdout);
 if(result.stdout.trim())console.log(result.stdout.trim());
}
console.log('Installed component entry declarations and virtualized props compile');
