import ts from 'typescript';import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const compile=path=>ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText.replace(/^import .*$/mg,'').replaceAll('export ','');
const samples=new Function(compile('src/kit/foundations/shape-samples.ts')+';return shapeSamples;')();
const draw=new Function('shapeSamples',compile('src/kit/loading-indicator-geometry.ts')+';return drawLoadingIndicator;')(samples);
const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
let start=performance.now();draw(ctx,48,{index:0,progress:.5,rotation:20},false,'black');const coldMs=performance.now()-start;
const times=[];for(let j=0;j<7;j++){start=performance.now();for(let i=0;i<10000;i++)draw(ctx,48,{index:i%7,progress:(i%100)/100,rotation:i%360},false,'black');times.push(performance.now()-start);}
mkdirSync('.cache/benchmarks',{recursive:true});
const result={frames:10000,coldMs,times,medianMs:[...times].sort((a,b)=>a-b)[3],scope:'Node geometry CPU microbenchmark; fake canvas; not browser paint or FPS'};writeFileSync(`.cache/benchmarks/geometry-${process.argv[2]}.json`,JSON.stringify(result,null,2));console.log(result);
