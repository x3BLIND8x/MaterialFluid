import {createRoot} from 'react-dom/client';
import {Button} from './controls';

/** Native and React tooltips share the exported Button, including its motion. */
export function mountTooltipAction(container:HTMLElement,label:string,onClick:()=>void){
  const root=createRoot(container);
  root.render(<Button variant="ghost" size="md" onClick={onClick}>{label}</Button>);
  return ()=>queueMicrotask(()=>root.unmount());
}
