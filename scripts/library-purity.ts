import ts from 'typescript';
import type {Plugin} from 'vite';

/** React's component/context factories have no externally observable production effects.
 * Preserve that fact in distributed ESM so consumers can discard unused exports.
 * Never mark arbitrary initialization, imperative setup or module registration pure. */
export function libraryPurity():Plugin {
 return {name:'materialfluid-react-factory-purity',enforce:'pre',transform(code,id){
  if(!/src[\\/]kit[\\/].*\.tsx?$/.test(id)||!/(forwardRef|createContext|memo|lazy)/.test(code))return;
  const source=ts.createSourceFile(id,code,ts.ScriptTarget.Latest,true,id.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
  const factories=new Set<string>();
  for(const statement of source.statements)if(ts.isImportDeclaration(statement)&&ts.isStringLiteral(statement.moduleSpecifier)&&statement.moduleSpecifier.text==='react'){
   const bindings=statement.importClause?.namedBindings;
   if(bindings&&ts.isNamedImports(bindings))for(const item of bindings.elements)if(['forwardRef','createContext','memo','lazy'].includes((item.propertyName??item.name).text))factories.add(item.name.text);
  }
  const offsets:number[]=[];
  const visit=(node:ts.Node)=>{if(ts.isFunctionLike(node))return;if(ts.isCallExpression(node)&&ts.isIdentifier(node.expression)&&factories.has(node.expression.text))offsets.push(node.getStart(source));ts.forEachChild(node,visit);};visit(source);
  for(const offset of offsets.sort((a,b)=>b-a))code=code.slice(0,offset)+'/* @__PURE__ */'+code.slice(offset);
  return {code,map:null};
 }};
}
