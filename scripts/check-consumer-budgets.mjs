import {build} from 'esbuild';
import {gzipSync} from 'node:zlib';
import {relative} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';

const cases=[
 {name:'button',code:"import {Button} from './dist/index.js';console.log(Button)",budget:900000},
 {name:'checkbox',code:"import {Checkbox} from './dist/index.js';console.log(Checkbox)",budget:900000},
 {name:'button-provider',code:"import {Button,MaterialFluidProvider} from './dist/index.js';console.log(Button,MaterialFluidProvider)",budget:900000},
 {name:'direct-button',code:"import {Button} from './dist/button.js';console.log(Button)",budget:350000,strictOptional:true},
 {name:'direct-button-provider',code:"import {Button} from './dist/button.js';import {MaterialFluidProvider} from './dist/provider.js';console.log(Button,MaterialFluidProvider)",budget:650000,strictOptional:true},
];
const results=[];
for(const item of cases){
 const result=await build({stdin:{contents:item.code,resolveDir:process.cwd(),sourcefile:'consumer.js'},bundle:true,write:false,minify:true,splitting:true,format:'esm',platform:'browser',external:['react','react-dom','react/*','react-dom/*'],metafile:true,outdir:'.cache/budget-consumer',logLevel:'silent'});
 const outputs=result.metafile.outputs,entry=Object.keys(outputs).find(key=>outputs[key].entryPoint==='consumer.js');
 if(!entry)throw Error('Missing consumer entry');
 const initial=new Set();
 function visit(key){if(initial.has(key))return;initial.add(key);for(const dep of outputs[key].imports)if(dep.kind!=='dynamic-import'&&outputs[dep.path])visit(dep.path);}
 visit(entry);
 let bytes=0,gzipBytes=0;const inputs=new Set();
 for(const file of result.outputFiles){const key=relative(process.cwd(),file.path).replaceAll('\\','/');if(initial.has(key)){bytes+=file.contents.length;gzipBytes+=gzipSync(file.contents).length;for(const input of Object.keys(outputs[key].inputs))inputs.add(input);}}
 const forbidden=[...inputs].filter(path=>path.includes('metadata.max.json')||path.endsWith('dist/icons.js'));
 results.push({name:item.name,initialBytes:bytes,gzipBytes,budget:item.budget,strictOptional:!!item.strictOptional,optionalInitialInputs:forbidden});
 console.log(`${item.name}: ${bytes} initial bytes (${gzipBytes} gzip), budget ${item.budget}`);
}
await mkdir('.cache/bundle-budgets',{recursive:true});
await writeFile('.cache/bundle-budgets/consumer-budgets.json',JSON.stringify({method:'Production esbuild ESM static closure; minified; React external; deferred modules excluded; CSS separate. Budgets are regression ceilings, not target sizes.',results},null,2));
if(results.some(row=>row.initialBytes>row.budget||row.strictOptional&&row.optionalInitialInputs.length))throw Error('Consumer bundle budget or optional-dependency boundary failed');
