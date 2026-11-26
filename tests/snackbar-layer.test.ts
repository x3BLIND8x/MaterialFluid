import {afterEach,describe,expect,it,vi} from 'vitest';
import {attachSnackbarLayer} from '../src/kit/snackbar-layer';
import {registerDialog} from '../src/kit/dialog-dom';
import {SnackbarModel} from '../src/kit/snackbar-state';
import {createSnackbarQueue} from '../src/kit/snackbar-queue';

describe('Snackbar modal placement',()=>{
 const cleanups:(()=>void)[]=[];
 afterEach(()=>{cleanups.reverse().splice(0).forEach(clean=>clean());document.body.replaceChildren();});
 function setup(top=true){const scope=document.createElement('span'),element=document.createElement('div');scope.append(element);document.body.append(scope);const model=new SnackbarModel({message:'Saved',duration:0,layer:top?'top':undefined},createSnackbarQueue());const placement=attachSnackbarLayer(element,scope,model.getSnapshot);cleanups.push(()=>{placement.destroy();model.destroy();});model.show();placement.refresh();return{scope,element,model,placement};}
 it('follows owned nested modal boundaries and returns after they close',()=>{
  const {scope}=setup(),outer=document.createElement('div'),inner=document.createElement('div');document.body.append(outer);outer.append(inner);
  const closeOuter=registerDialog(outer,true);expect(scope.parentNode).toBe(outer);expect(scope.inert).toBe(false);
  const closeInner=registerDialog(inner,true);expect(scope.parentNode).toBe(inner);closeInner();expect(scope.parentNode).toBe(outer);closeOuter();expect(scope.parentNode).toBe(document.body);
 });
 it('keeps ordinary non-top-layer snackbars on the body',()=>{
  const {scope}=setup(false),dialog=document.createElement('div');document.body.append(dialog);const close=registerDialog(dialog,true);expect(scope.parentNode).toBe(document.body);close();
 });
 it('uses the owned focus-trap panel for a native-layer dialog',()=>{
  const {scope}=setup(),panel=document.createElement('div');panel.setAttribute('aria-modal','true');document.body.append(panel);
  const close=registerDialog(panel,false);expect(scope.parentNode).toBe(panel);close();expect(scope.parentNode).toBe(document.body);
 });
 it('carries source styles across an open shadow boundary and removes the copies on return',()=>{
  const style=document.createElement('style');style.textContent='.mf-snackbar{color:rgb(1,2,3)}';document.head.append(style);cleanups.push(()=>style.remove());
  const {scope}=setup(),host=document.createElement('div');document.body.append(host);const shadow=host.attachShadow({mode:'open'}),dialog=document.createElement('div');shadow.append(dialog);
  const close=registerDialog(dialog,true);expect(scope.getRootNode()).toBe(shadow);expect([...scope.querySelectorAll('style')].some(item=>item.textContent===style.textContent)).toBe(true);
  close();expect(scope.parentNode).toBe(document.body);expect(scope.querySelectorAll('style')).toHaveLength(0);
 });
 it('does not remove a top-layer surface before its exit completes',()=>{
  const {element,model,placement}=setup(),show=vi.fn(),hide=vi.fn();let shown=false;
  element.showPopover=()=>{shown=true;show();};element.hidePopover=()=>{shown=false;hide();};const original=element.matches.bind(element);element.matches=selector=>selector===':popover-open'?shown:original(selector);
  placement.refresh();expect(show).toHaveBeenCalledTimes(1);model.close();placement.refresh();expect(hide).not.toHaveBeenCalled();placement.hide();expect(hide).toHaveBeenCalledTimes(1);expect(element.hasAttribute('popover')).toBe(false);
 });
});
