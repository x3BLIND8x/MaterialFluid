import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createRef} from 'react';
import {List,ListItem,type ListHandle} from '../src/kit/list';
describe('List public React contracts',()=>{
 it('keeps generic custom data and typed native APIs without requiring a built-in item shape',()=>{const ref=createRef<ListHandle<number>>();const markup=renderToStaticMarkup(<List ref={ref} items={[10,20]} renderItem={value=><span>Number {value}</span>} ariaLabel="Numbers"/>);expect(markup).toContain('aria-label="Number 10"');expect(markup).toContain('Number 20');expect(markup).toContain('role="listitem"');});
 it('reads item declarations with stable values, structural entries and escaped text',()=>{const markup=renderToStaticMarkup(<List ariaLabel="Declared" initialSelection={['a']}><ListItem value="a" supportingText="Support">{'<literal>'}</ListItem><ListItem kind="divider" inset/><ListItem kind="subheader">Group</ListItem></List>);expect(markup).toContain('&lt;literal&gt;');expect(markup).toContain('aria-pressed="true"');expect(markup).toContain('role="separator"');expect(markup).toContain('Group');});
});
// @ts-expect-error Square remains excluded.
const _square=<List variant="square"/>;
// @ts-expect-error Elevated remains excluded.
const _elevated=<List variant="elevated"/>;
// @ts-expect-error Public motion tuning remains excluded.
const _motion=<List animationDuration={200}/>;
