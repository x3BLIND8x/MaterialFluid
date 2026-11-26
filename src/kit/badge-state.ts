/** Source count formatting, shared by React and the optional Web adapter. */
export type BadgeVariant = 'small' | 'large';
export type BadgePosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top' | 'bottom' | 'left' | 'right' | 'center' | 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end' | 'start' | 'end';
export type BadgePlacement = 'inside' | 'overlap' | 'outside';
export interface BadgeOffset {x?:number;y?:number;}
export type BadgeColor = 'error' | 'primary' | 'secondary' | 'success' | 'warning' | 'info';
export function formatBadgeLabel(label: string | number | undefined, max?: number): string {
  if (label === undefined || label === '') return '';
  let text = String(label);
  const numeric = Number(label);
  if (max !== undefined && !Number.isNaN(numeric) && numeric > max) text = `${max}+`;
  if (text.length > 4) {
    text = Number.isNaN(numeric) ? text.slice(0, 4) : numeric >= 1000 ? '999+' : `${text.slice(0, 3)}+`;
  }
  return text;
}
export function badgeLabelIsEmpty(label: string): boolean { return label === '' || label === '0'; }
export function badgeLabelOverflows(label: string | number, max?: number): boolean {
  return max !== undefined && label !== '' && !Number.isNaN(Number(label)) && Number(label) > max;
}
export function badgeDotLabel(label: string | number | undefined, fallback: string): string {
  return typeof label === 'string' && Number.isNaN(Number(label)) ? label.trim() : fallback;
}

/** Physical anchors remain physical; logical start/end mirror with direction. */
export function badgeAnchor(position:BadgePosition,placement:BadgePlacement,offset:BadgeOffset={},dir='ltr') {
 const resolved=position.replace('start',dir==='rtl'?'right':'left').replace('end',dir==='rtl'?'left':'right');
 const x=resolved.includes('left')?'left':resolved.includes('right')?'right':'center',y=resolved.includes('top')?'top':resolved.includes('bottom')?'bottom':'center';
 const inset=placement==='inside'?4:0,overlap=placement==='overlap'?50:placement==='outside'?100:0;
 return {insetInlineStart:'auto',insetInlineEnd:'auto',left:x==='left'?`${inset+(offset.x??0)}px`:x==='center'?`calc(50% + ${offset.x??0}px)`:'auto',right:x==='right'?`${inset-(offset.x??0)}px`:'auto',top:y==='top'?`${inset+(offset.y??0)}px`:y==='center'?`calc(50% + ${offset.y??0}px)`:'auto',bottom:y==='bottom'?`${inset-(offset.y??0)}px`:'auto',transform:`translate(${x==='center'?-50:x==='left'?-overlap:overlap}%, ${y==='center'?-50:y==='top'?-overlap:overlap}%)`};
}
