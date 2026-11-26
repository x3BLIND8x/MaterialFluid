export type CodeToken='keyword'|'string'|'number'|'comment'|'function'|'punctuation';
export interface CodeSyntax {keywords?:readonly string[];commentPrefix?:string;}
export type CodeColors=Partial<Record<CodeToken,string>>;
export const codeLanguages=['text','javascript','typescript','jsx','tsx','python','html','css','json','bash','sql','java','csharp','cpp','go','rust','custom'] as const;
const common='if else for while return break continue switch case default true false null new class const let var function import export from async await try catch throw public private static void this';
const extra:Record<string,string>={python:'def elif None True False in is not and or lambda with as pass print self',html:'DOCTYPE',css:'important inherit none auto',sql:'SELECT FROM WHERE INSERT INTO VALUES UPDATE SET DELETE JOIN ON AS AND OR ORDER BY GROUP LIMIT CREATE TABLE',java:'package extends implements int double boolean String',csharp:'using namespace string int bool get set',cpp:'include int double bool namespace using auto struct',go:'package func defer range map struct interface nil',rust:'fn mut impl pub use mod struct enum match Some None'};
const aliases:Record<string,string>={js:'javascript',ts:'typescript',py:'python',sh:'bash',shell:'bash','c#':'csharp','c++':'cpp',cs:'csharp',plaintext:'text'};
export function normalizeCodeLanguage(language:string){const lower=language.toLowerCase();return aliases[lower]??lower;}
/** Small lexical coloring, deliberately not a parser. Never evaluates source or accepts executable rules. */
export function tokenizeCode(code:string,language:string,syntax?:CodeSyntax):{text:string;token?:CodeToken}[]{
 const lang=normalizeCodeLanguage(language);if(lang==='text'||(!codeLanguages.includes(lang as typeof codeLanguages[number])&&!syntax))return [{text:code}];
 const keywords=new Set((syntax?.keywords??`${common} ${extra[lang]??''}`.split(/\s+/)).map(word=>lang==='sql'?word.toLowerCase():word));
 const prefix=syntax?.commentPrefix??(['python','bash'].includes(lang)?'#':lang==='sql'?'--':['json','html','css'].includes(lang)?'':'//');
 const escaped=prefix.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const pattern=new RegExp(`${prefix?escaped+'[^\\n]*|':''}<!--[^]*?-->|/\\*[^]*?\\*/|"(?:\\\\[^]|[^"\\\\])*"|'(?:\\\\[^]|[^'\\\\])*'|\x60(?:\\\\[^]|[^\x60\\\\])*\x60|\\b\\d+(?:\\.\\d+)?\\b|[A-Za-z_$][\\w$-]*|[^\\w\\s]`,'g');
 const result:{text:string;token?:CodeToken}[]=[];let end=0;
 for(const match of code.matchAll(pattern)){const index=match.index!,text=match[0];if(index>end)result.push({text:code.slice(end,index)});const token:CodeToken|undefined=(prefix&&text.startsWith(prefix))||text.startsWith('/*')||text.startsWith('<!--')?'comment':/^["'`]/.test(text)?'string':/^\d/.test(text)?'number':keywords.has(lang==='sql'?text.toLowerCase():text)?'keyword':/^[A-Za-z_$]/.test(text)?(/^\s*\(/.test(code.slice(index+text.length))?'function':undefined):'punctuation';result.push({text,token});end=index+text.length;}
 if(end<code.length)result.push({text:code.slice(end)});return result;
}
