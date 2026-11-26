import type {CSSProperties} from 'react';
/** Copy the rendered roles, including custom algorithms, rather than guessing a seed. */
export function inheritedProviderTokens(source:HTMLElement|null):CSSProperties {if(!source)return {};return Object.fromEntries(Array.from(source.style).filter(name=>name.startsWith('--mf-')).map(name=>[name,source.style.getPropertyValue(name)])) as CSSProperties;}
