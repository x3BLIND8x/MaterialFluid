import {test,expect} from '@playwright/test';
test('Dialog grows and shrinks in place by default',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('materialfluid.preferences',JSON.stringify({locale:'en',theme:'light',motion:'expressive'})));await page.goto('/#/components/dialog');await page.getByRole('button',{name:'Open dialog',exact:true}).click();
 const panel=page.locator('.mf-dialog-source[data-state="open"]');await expect(panel).toHaveAttribute('data-dialog-animation','scale');
 const style=await panel.evaluate(node=>{const parent=getComputedStyle(node.parentElement!);return {x:parent.getPropertyValue('--mf-navigation-modal-offset').trim(),y:parent.getPropertyValue('--mf-navigation-modal-offset-y').trim(),scale:parent.getPropertyValue('--mf-navigation-modal-scale').trim()};});expect(style).toEqual({x:'0px',y:'0px',scale:'.95'});
 await panel.getByRole('button',{name:'Cancel',exact:true}).click();await expect(page.locator('.mf-dialog-source')).toHaveCSS('animation-name','mf-navigation-modal-exit');await expect(page.locator('.mf-dialog-source')).toBeHidden();
});
