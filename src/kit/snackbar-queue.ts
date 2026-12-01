/** FIFO snackbar queue, adapted from floor/material (MIT). */
import type {SnackbarQueueEntry,SnackbarQueue,SnackbarQueueBehavior} from './snackbar-types';

export function createSnackbarQueue(gap=200):SnackbarQueue {
 const pending:SnackbarQueueEntry[]=[];
 const active=new Map<SnackbarQueueEntry,()=>void>();
 let advance:ReturnType<typeof setTimeout>|undefined;
 let clearing=false;
 const stop=()=>{clearTimeout(advance);advance=undefined;};
 const detach=(entry:SnackbarQueueEntry)=>{const listener=active.get(entry);if(listener)entry.off('dismiss',listener);active.delete(entry);};
 const fill=()=>{
  stop();
  while(!clearing&&active.size<1&&pending.length){
   const entry=pending.shift()!;
   const dismissed=()=>{detach(entry);schedule();};
   active.set(entry,dismissed);entry.on('dismiss',dismissed);
   try{entry._show();}catch(error){detach(entry);schedule();throw error;}
  }
 };
 const schedule=()=>{if(!clearing&&pending.length&&advance===undefined)advance=setTimeout(fill,Math.max(0,gap));};
 const clear=()=>{
  clearing=true;stop();
  const waiting=pending.splice(0),shown=[...active.keys()];
  shown.forEach(detach);
  for(const entry of [...waiting,...shown]){try{entry._hide?.();}catch{/* A detached document cannot hold the queue. */}}
  clearing=false;
 };
 return {
  add(entry:SnackbarQueueEntry,options:{behavior?:SnackbarQueueBehavior}={}){
   if(!entry._show)throw Error('Snackbar must implement _show method');
   if(active.has(entry)||pending.includes(entry))return;
   for(const shown of [...active.keys()])if(shown.element&&!shown.element.isConnected){detach(shown);try{shown._hide?.();}catch{/* Stale document. */}}
   if(options.behavior==='replace')clear();
   pending.push(entry);
   if(advance===undefined)fill();
  },
  remove(entry){if(active.has(entry)){detach(entry);schedule();}else{const index=pending.indexOf(entry);if(index>=0)pending.splice(index,1);}},
  clear,
  getLength:()=>pending.length+active.size,
 };
}
