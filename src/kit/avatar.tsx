import {forwardRef,useState,useImperativeHandle,useRef,Children,isValidElement,type HTMLAttributes} from 'react';
import {flushSync} from 'react-dom';
import {useAppearanceProps,type AppearanceProps} from './appearance';
import {identityColor,miscColorStyle,type MiscColor} from './misc-colors';
import {Tooltip} from './overlays';
import {cx} from './utils';
import {avatarInitials} from './avatar-content';
import type {SourceTooltipProps} from './tooltip';
export type AvatarTooltipOptions=Omit<SourceTooltipProps,'children'|'target'|'for'>;
export interface AvatarHandle extends HTMLSpanElement {
 readonly element:HTMLSpanElement;setName(name:string):AvatarHandle;getName():string;setSrc(src:string|undefined):AvatarHandle;getSrc():string|undefined;setColor(color:MiscColor|undefined):AvatarHandle;setTooltip(tooltip:boolean|AvatarTooltipOptions):AvatarHandle;setSize(size:'sm'|'md'|'lg'):AvatarHandle;destroy():void;
}
export interface AvatarProps
  extends HTMLAttributes<HTMLSpanElement>, AppearanceProps {
  name: string;
  tooltip?: boolean | AvatarTooltipOptions;
  color?: MiscColor;
  src?: string;
  size?: "sm" | "md" | "lg";
}
export const Avatar = forwardRef<HTMLSpanElement|AvatarHandle, AvatarProps>(
  function Avatar(rawProps, ref) {
    const [override,setOverride]=useState<Partial<AvatarProps>>({}),[destroyed,setDestroyed]=useState(false),root=useRef<HTMLSpanElement>(null),dead=useRef(false);
    const resolved={...rawProps,...override};
    const {
      name,
      tooltip = true,
      color = identityColor(resolved.name),
      src,
      size = "md",
      className,
      children,
      ...props
    } = useAppearanceProps({ ...resolved, variant: "primary" }, { preserveSize: true });

    const [failedSource, setFailedSource] = useState<string>();
    const failed = failedSource === src;
    useImperativeHandle(ref,()=>{const element=root.current! as AvatarHandle;const chain=(patch:Partial<AvatarProps>)=>{if(!dead.current)flushSync(()=>setOverride(old=>({...old,...patch})));return element;};Object.defineProperty(element,'element',{configurable:true,get:()=>element});return Object.assign(element,{setName:(name:string)=>chain({name}),getName:()=>root.current?.getAttribute('aria-label')??'',setSrc:(src:string|undefined)=>chain({src}),getSrc:()=>root.current?.querySelector('img')?.getAttribute('src')??undefined,setColor:(color:MiscColor|undefined)=>chain({color}),setTooltip:(tooltip:boolean|AvatarTooltipOptions)=>chain({tooltip}),setSize:(size:'sm'|'md'|'lg')=>chain({size}),destroy:()=>{dead.current=true;setDestroyed(true);}});});
    if(destroyed)return null;
    const avatar = (
      <span
        {...props}
        ref={root}
        tabIndex={props.tabIndex ?? 0}
        role="img"
        aria-label={name}
        draggable={false}
        data-color={color}
        style={{ ...miscColorStyle(color), ...props.style }}
        className={cx("mf-avatar", `mf-avatar--${size}`, className)}
      >
        {src && !failed ? (
          <img key={src} src={src} alt="" draggable={false} onError={() => setFailedSource(src)} />
        ) : (
          children ?? avatarInitials(name)
        )}
      </span>
    );
    return tooltip===false?avatar:typeof tooltip==='object'?<Tooltip {...tooltip} text={tooltip.text??name}>{avatar}</Tooltip>:<Tooltip content={name}>{avatar}</Tooltip>;
  },
);
export interface AvatarGroupProps extends HTMLAttributes<HTMLDivElement>, AppearanceProps {
  label: string;
  max?: number;
}
export const AvatarGroup = forwardRef<HTMLDivElement, AvatarGroupProps>(function AvatarGroup(rawProps, ref) {
  const { children, label, max = 4, className, ...props } = useAppearanceProps({ ...rawProps, variant: "primary" });
  const avatars = Children.toArray(children);
  const groupSize=rawProps.size??(isValidElement<AvatarProps>(avatars[0])?avatars[0].props.size:undefined)??'md';
  const limit = Number.isFinite(max)?Math.max(1, Math.floor(max)):4;
  const remaining = Math.max(0, avatars.length - limit);
  return <div {...props} ref={ref} role="group" aria-label={label} className={cx("mf-avatar-group", className)}>
    {avatars.slice(0, limit)}
    {remaining > 0 && <Avatar name={`${remaining} ${label}`} size={groupSize as AvatarProps['size']} tabIndex={-1} className="mf-avatar-overflow" style={{background:'var(--mf-outline-surface)',color:'var(--mf-on-outline-surface)'}}>+{remaining}</Avatar>}
  </div>;
});

