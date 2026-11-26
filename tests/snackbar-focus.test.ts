import {afterEach,describe,expect,it,vi} from 'vitest';
import {SnackbarModel} from '../src/kit/snackbar-state';
import {createSnackbarQueue} from '../src/kit/snackbar-queue';
import {attachSnackbarFocus} from '../src/kit/snackbar-focus';

describe('Snackbar keyboard focus',()=>{
 const cleanups:(()=>void)[]=[];
 afterEach(()=>{cleanups.splice(0).forEach(clean=>clean());document.body.replaceChildren();});
 function setup(shortcut?:string|false){
  const before=document.createElement('button'),later=document.createElement('button'),root=document.createElement('div'),action=document.createElement('button');root.append(action);document.body.append(before,later,root);
  const model=new SnackbarModel({message:'Saved',action:'Undo',duration:0,focusShortcut:shortcut},createSnackbarQueue());
  const focus=attachSnackbarFocus(model,root,()=>action);model.setHooks({beforeOpen:focus.remember,beforeClose:focus.restore});cleanups.push(()=>{focus.destroy();model.destroy();});
  return {before,later,root,action,model};
 }
 it('does not steal focus on open and restores the shortcut origin on close',()=>{
  const {before,later,action,model}=setup(),focused=vi.fn();before.focus();model.show();expect(document.activeElement).toBe(before);
  later.focus();model.on('focus',focused);const key=new KeyboardEvent('keydown',{key:'F8',bubbles:true,cancelable:true});later.dispatchEvent(key);
  expect(document.activeElement).toBe(action);expect(key.defaultPrevented).toBe(true);expect(focused).toHaveBeenCalledWith({originalEvent:key});model.close();expect(document.activeElement).toBe(later);
 });
 it('ignores modifiers, disabled shortcuts and shortcut presses already inside',()=>{
  const {before,action,model}=setup(),focused=vi.fn();before.focus();model.show();model.on('focus',focused);
  before.dispatchEvent(new KeyboardEvent('keydown',{key:'F8',ctrlKey:true,bubbles:true}));expect(document.activeElement).toBe(before);
  action.focus();action.dispatchEvent(new KeyboardEvent('keydown',{key:'F8',bubbles:true}));expect(focused).not.toHaveBeenCalled();
  model.sync({focusShortcut:false},['focusShortcut']);before.focus();before.dispatchEvent(new KeyboardEvent('keydown',{key:'F8',bubbles:true}));expect(document.activeElement).toBe(before);
 });
 it('Escape closes only from the snackbar and leaves unrelated focus untouched',()=>{
  const {before,later,action,model}=setup(),closed=vi.fn();before.focus();model.show();model.on('close',closed);
  later.focus();later.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));expect(model.getSnapshot().state).toBe('visible');
  action.focus();const event=new KeyboardEvent('keydown',{key:'Escape',bubbles:true});action.dispatchEvent(event);
  expect(closed).toHaveBeenCalledWith({reason:'escape',originalEvent:event});expect(document.activeElement).toBe(before);
 });
 it('does not restore focus after the user has moved outside',()=>{
  const {before,later,model}=setup();before.focus();model.show();later.focus();model.close();expect(document.activeElement).toBe(later);
 });
});
