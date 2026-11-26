import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {Badge} from '../src/kit/badge';
import {MaterialFluidProvider} from '../src/kit/provider';
const render=(props:React.ComponentProps<typeof Badge>)=>renderToStaticMarkup(<MaterialFluidProvider><Badge {...props}/></MaterialFluidProvider>);
describe('Badge shared renderer',()=>{
 it('announces capped counts as a status',()=>{const html=render({label:1200,max:99});expect(html).toContain('99+');expect(html).toContain('role="status"');expect(html).toContain('data-overflow="true"');});
 it('hides zero counts while keeping named dots visible',()=>{expect(render({label:0})).toContain('hidden=""');const dot=render({variant:'small',label:'New messages'});expect(dot).toContain('aria-label="New messages"');expect(dot).not.toContain('hidden=""');});
 it('preserves legacy label and dot designs',()=>{expect(render({children:'Legacy'})).not.toContain('mf-badge-source');expect(render({presentation:'dot'})).toContain('data-presentation="dot"');});
 it('uses paired accent roles without changing content',()=>{const html=render({label:'New',color:'secondary'});expect(html).toContain('--mf-secondary-fill');expect(html).toContain('--mf-on-secondary-fill');});
});
