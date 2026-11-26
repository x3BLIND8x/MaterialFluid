import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {TooltipController} from '../src/kit/tooltip-controller';

describe('Tooltip controller integration',()=>{
 it('does not rewrite identical content but repairs externally cleared content',()=>{const {controller}=setup();const original=controller.element.firstChild;const observer=new MutationObserver(()=>{});observer.observe(controller.element,{subtree:true,childList:true});controller.setText('Hint');expect(observer.takeRecords()).toHaveLength(0);expect(controller.element.firstChild).toBe(original);controller.element.replaceChildren();controller.setText('Hint');expect(controller.getText()).toBe('Hint');expect(controller.element.firstChild).toBe(original);observer.disconnect();});
 const controllers:TooltipController[]=[];
 beforeEach(()=>vi.useFakeTimers());
 afterEach(()=>{controllers.splice(0).forEach(controller=>controller.destroy());document.body.replaceChildren();vi.useRealTimers();});
 function setup(){const button=document.createElement('button');document.body.append(button);const controller=new TooltipController(document,{target:button,text:'Hint',showDelay:0});controllers.push(controller);return{button,controller};}
 it('renders avatar and image media, retaining accessible names and stable fallbacks',()=>{
  const {controller}=setup();controller.configure({variant:'rich',title:'Nora Chen',avatar:{name:'Nora Chen',src:'broken-avatar'},image:{src:'broken-cover',alt:'Project cover'}});
  const avatar=controller.element.querySelector('.mf-tooltip-avatar')!;expect(avatar.getAttribute('aria-label')).toBe('Nora Chen');expect(avatar.textContent).toBe('NC');expect(controller.getText()).toContain('Project cover');
  controller.element.querySelectorAll('img').forEach(image=>image.dispatchEvent(new Event('error')));expect(controller.element.querySelectorAll('img')).toHaveLength(0);
  controller.setText('Updated body');expect(controller.element.querySelectorAll('img')).toHaveLength(0);expect(controller.element.querySelector('.mf-tooltip-avatar')?.textContent).toBe('NC');
  controller.setAvatar({name:'Ava Reed',src:'replacement'});expect(controller.element.querySelector('img')?.getAttribute('src')).toBe('replacement');
  controller.setAvatar(undefined).setImage(undefined);expect(controller.element.querySelector('.mf-tooltip-avatar,.mf-tooltip-image')).toBeNull();
 });
 it('renders rich structure as literal content and includes it in the description',()=>{
  const {controller,button}=setup();controller.configure({variant:'rich',title:'Project details',text:'First line\nSecond line',items:['<b>Literal item</b>','Another item'],shortcut:'Ctrl + K'});
  expect(controller.element.querySelector('strong')?.textContent).toBe('Project details');
  expect(controller.element.querySelectorAll('li')).toHaveLength(2);expect(controller.element.querySelector('b')).toBeNull();
  expect(controller.element.querySelector('kbd')?.textContent).toBe('Ctrl + K');
  expect(controller.getText()).toContain('Project details\nFirst line\nSecond line\n<b>Literal item</b>\nAnother item\nCtrl + K');
  expect(button.getAttribute('aria-describedby')).toBe(controller.element.id);
 });
 it('updates rich fields imperatively and preserves them when body text changes',()=>{
  const {controller}=setup();controller.configure({variant:'rich'}).setTitle('Heading').setItems(['One','Two']).setShortcut('Alt + N').setText('Description');
  expect(controller.element.querySelector('strong')?.textContent).toBe('Heading');expect(controller.element.querySelectorAll('li')).toHaveLength(2);
  const observer=new MutationObserver(()=>{});observer.observe(controller.element,{subtree:true,childList:true});controller.setText('Description');expect(observer.takeRecords()).toHaveLength(0);observer.disconnect();
  controller.setTitle('').setItems([]).setShortcut('');expect(controller.element.querySelector('strong,ul,kbd')).toBeNull();expect(controller.getText()).toBe('Description');
 });
 it('keeps rich fields out of plain tooltips and restores them when rich is selected',()=>{
  const {controller}=setup(),content={title:'Heading',items:['Detail'],shortcut:'Ctrl + K'};
  controller.configure({variant:'plain',...content});expect(controller.element.querySelector('strong,ul,kbd')).toBeNull();expect(controller.getText()).toBe('Hint');
  controller.configure({variant:'rich',...content});expect(controller.element.querySelector('strong')?.textContent).toBe('Heading');
 });
 it('connects asynchronous hover, description and native dismissal',()=>{
  const {button,controller}=setup();
  expect(controller.element.getAttribute('aria-hidden')).toBe('true');
  expect(button.getAttribute('aria-describedby')).toBe(controller.element.id);
  button.dispatchEvent(new MouseEvent('mouseenter'));expect(controller.isVisible()).toBe(false);
  vi.runAllTimers();expect(controller.isVisible()).toBe(true);expect(controller.element.style.display).toBe('flex');
  expect(controller.element.getAttribute('aria-hidden')).toBe('false');
  button.click();expect(controller.isVisible()).toBe(false);expect(controller.element.style.display).toBe('none');
  expect(controller.element.getAttribute('aria-hidden')).toBe('true');
 });
 it('keeps setText literal after consumers empty the native surface',()=>{
  const {controller}=setup();controller.element.replaceChildren();controller.setText('<img src=x onerror=alert(1)>');
  expect(controller.getText()).toBe('<img src=x onerror=alert(1)>');expect(controller.element.querySelector('img')).toBeNull();
 });
 it('reads current native content while excluding arrow content',()=>{
  const {controller}=setup();controller.element.querySelector('.mf-tooltip-arrow')!.textContent='Decoration';
  controller.element.querySelector('.mf-tooltip-content')!.textContent='Consumer update';
  expect(controller.getText()).toBe('Consumer update');
 });
 it('retargets descriptions and destroys pending work without disturbing existing descriptions',()=>{
  const {button,controller}=setup(),other=document.createElement('button');other.setAttribute('aria-describedby','existing');document.body.append(other);
  controller.setTarget(other);expect(button.hasAttribute('aria-describedby')).toBe(false);
  expect(other.getAttribute('aria-describedby')).toBe(`existing ${controller.element.id}`);
  controller.show();controller.lifecycle.destroy();vi.runAllTimers();expect(controller.isVisible()).toBe(false);
  expect(other.getAttribute('aria-describedby')).toBe('existing');expect(controller.element.isConnected).toBe(false);
 });
});
