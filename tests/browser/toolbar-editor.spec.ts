import {test,expect} from '@playwright/test';

test('editor toolbar formats content, supports undo/redo and opens shared menus',async({page})=>{
 await page.goto('/#/components/toolbar');
 const bar=page.locator('.toolbar-editor').getByRole('toolbar'),slide=page.getByRole('textbox',{name:'Slide text',exact:true});
 await expect(bar.locator('.mf-toolbar-group')).toHaveCount(5);
 await expect(bar.getByRole('separator')).toHaveCount(4);
 const undo=bar.getByRole('button',{name:'Undo',exact:true}),redo=bar.getByRole('button',{name:'Redo',exact:true}),bold=bar.getByRole('button',{name:'Bold',exact:true});
 await expect(undo).toBeDisabled();await bold.click();await expect(bold).toHaveAttribute('aria-pressed','true');await expect(slide).toHaveCSS('font-weight','800');
 await undo.click();await expect(slide).toHaveCSS('font-weight','400');await redo.click();await expect(slide).toHaveCSS('font-weight','800');
 await bar.getByRole('button',{name:'Font family',exact:true}).click();await page.getByRole('menuitem',{name:'Google Sans Code',exact:true}).click();await expect(slide).toHaveCSS('font-family','"Google Sans Code"');
 await bar.getByRole('button',{name:'Align center',exact:true}).click();await expect(slide).toHaveCSS('text-align','center');
 const size=bar.getByRole('spinbutton',{name:'Font size',exact:true});await size.fill('36');await expect(slide).toHaveCSS('font-size','36px');
 await bar.getByRole('button',{name:'Zoom',exact:true}).click();await page.getByRole('menuitem',{name:'125%',exact:true}).click();await expect(page.locator('.toolbar-editor-slide')).toHaveCSS('zoom','1.25');
 await slide.fill('A working editing toolbar.');await expect(slide).toHaveValue('A working editing toolbar.');
 await undo.click();await page.keyboard.press('ArrowRight');await expect(redo).toBeFocused();
});

test('grouped toolbar fits narrow Persian layouts and keeps editing keys native',async({page})=>{
 await page.goto('/#/components/toolbar');await page.getByRole('button',{name:'Switch to Persian',exact:true}).click();await page.setViewportSize({width:390,height:950});
 const editor=page.locator('.toolbar-editor');await expect(editor).toBeVisible();
 expect(await editor.evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 const size=editor.getByRole('spinbutton');await size.focus();await page.keyboard.press('ArrowUp');await expect(size).toBeFocused();
 const text=editor.getByRole('textbox',{name:'متن اسلاید',exact:true});await text.fill('سلام');await expect(text).toHaveValue('سلام');
 await page.emulateMedia({reducedMotion:'reduce'});await expect(editor.locator('.mf-toolbar-bar')).toHaveCSS('transition-duration','0s');
});
