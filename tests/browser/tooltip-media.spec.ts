import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import type {MaterialFluidAvatarElement} from '../../src/kit/identity-disclosure-elements';

test('Rich Tooltip profile and image previews load, fall back and stay inside a narrow RTL viewport',async({page})=>{
 await page.setViewportSize({width:390,height:900});await page.addInitScript(()=>localStorage.setItem('materialfluid.preferences',JSON.stringify({locale:'fa',theme:'dark'})));await page.goto('/#/components/tooltip');
 await page.locator('#example-presets button[data-value="profile"]').click();await page.getByRole('button',{name:'نمایش راهنما',exact:true}).click();const tip=page.locator('.mf-tooltip-native:visible');
 await expect(tip.locator('.mf-tooltip-avatar')).toHaveAttribute('aria-label','نورا رضایی');await expect(tip.locator('.mf-tooltip-title')).toHaveText('نورا رضایی');await expect(tip.locator('.mf-tooltip-avatar')).toHaveText('نر');
 await page.screenshot({path:'.work/tooltip-profile-fa.png'});expect((await new AxeBuilder({page}).include('.mf-tooltip-native').analyze()).violations).toEqual([]);
 await page.getByRole('button',{name:'پنهان کردن',exact:true}).click();await page.locator('#example-presets button[data-value="image"]').click();await page.getByRole('button',{name:'نمایش راهنما',exact:true}).click();
 const image=tip.locator('.mf-tooltip-image img');await expect(image).toBeVisible();expect(await image.evaluate((image:HTMLImageElement)=>image.complete&&image.naturalWidth>0)).toBe(true);await expect(tip.locator('.mf-tooltip-image')).toHaveAttribute('aria-label','پیش‌نمایش پروژه');
 const before=(await tip.locator('.mf-tooltip-image').boundingBox())!;await page.locator('#tooltip-content').getByLabel('نشانی تصویر',{exact:true}).fill('data:image/png;base64,broken');await expect(tip.locator('.mf-tooltip-image img')).toHaveCount(0);const after=(await tip.locator('.mf-tooltip-image').boundingBox())!;expect(Math.abs(before.height-after.height)).toBeLessThan(1);
 const box=(await tip.boundingBox())!;expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(390);
});

test('Avatar supports default, rich profile and disabled tooltip modes',async({page})=>{
 await page.goto('/#/components/avatar');let avatar=page.locator('.demo-primary > .mf-avatar,.demo-primary [data-mf-tooltip-trigger] > .mf-avatar').first();
 await avatar.focus();await expect(page.getByRole('tooltip')).toContainText('Nora Chen');await page.keyboard.press('Escape');
 await page.locator('#avatar-behavior button[data-value="off"]').click();avatar=page.locator('.demo-primary .mf-avatar').first();await avatar.focus();await expect(page.getByRole('tooltip')).toHaveCount(0);
 await page.locator('#avatar-behavior button[data-value="profile"]').click();await page.locator('.demo-primary .mf-avatar').first().focus();const tip=page.locator('.mf-tooltip-native:visible');await expect(tip.locator('.mf-tooltip-title')).toHaveText('Nora Chen');await expect(tip.locator('.mf-tooltip-avatar')).toHaveText('NC');await expect(tip).toContainText('Product designer');
 await page.screenshot({path:'.work/avatar-profile.png'});
});

test('Web Avatar tooltip options and Tooltip media setters share the React behavior',async({page})=>{
 await page.goto('/#/components/avatar');
 await page.evaluate(async()=>{const {defineMaterialFluidAvatar}=await import(/* @vite-ignore */ String('/src/kit/identity-disclosure-elements.tsx'));defineMaterialFluidAvatar();const host=document.createElement('mf-avatar');host.id='web-profile-test';host.setAttribute('name','Ava Reed');host.setAttribute('tooltip','rich');host.setAttribute('tooltip-text','Design lead');document.querySelector('.mf-root')!.append(host);await host.updateComplete;});
 const host=page.locator('#web-profile-test');await host.locator('.mf-avatar').focus();const tip=page.locator('.mf-tooltip-native:visible');await expect(tip.locator('.mf-tooltip-title')).toHaveText('Ava Reed');await expect(tip.locator('.mf-tooltip-avatar')).toHaveText('AR');
 await page.evaluate(async()=>{const host=document.querySelector<MaterialFluidAvatarElement>('mf-avatar#web-profile-test')!;host.tooltip=false;await host.updateComplete;});await expect(tip).toHaveCount(0);
 const result=await page.evaluate(async()=>{const {defineMaterialFluidTooltip}=await import(/* @vite-ignore */ String('/src/kit/tooltip-elements.ts'));defineMaterialFluidTooltip();const target=document.createElement('button'),host=document.createElement('mf-tooltip');target.textContent='Profile';host.target=target;host.setAttribute('variant','rich');host.setTitle('Ava Reed').setAvatar({name:'Ava Reed'}).setImage({src:'./notification-preview.svg',alt:'Project cover'});document.body.append(target,host);await host.updateComplete;host.show(true);const avatar=host.element?.querySelector('.mf-tooltip-avatar')?.textContent,alt=host.element?.querySelector('.mf-tooltip-image')?.getAttribute('aria-label'),description=host.getAttribute('aria-label');host.setAvatar(undefined).setImage(undefined);await host.updateComplete;const cleared=host.element?.querySelectorAll('img,.mf-tooltip-avatar,.mf-tooltip-image').length;host.destroy();host.remove();target.remove();return{avatar,alt,description,cleared};});
 expect(result.avatar).toBe('AR');expect(result.alt).toBe('Project cover');expect(result.description).toContain('Project cover');expect(result.cleared).toBe(0);
});
