import { test, expect } from '@playwright/test';

for (const theme of ['light','dark'] as const) test(`Avatar honors explicit variants without changing default identity colors in ${theme}`, async ({page}) => {
  await page.goto('/#/components/button');
  await expect(page.locator('.mf-root').first()).toBeVisible();
  await page.evaluate(async theme => {
    const reactUrl = '/node_modules/.vite/deps/react.js';
    const clientUrl = '/node_modules/.vite/deps/react-dom_client.js';
    const avatarUrl = '/src/kit/avatar.tsx';
    const providerUrl = '/src/kit/provider.tsx';
    const React = (await import(reactUrl)).default;
    const {createRoot} = (await import(clientUrl)).default;
    const {Avatar, AvatarGroup} = await import(avatarUrl);
    const {MaterialFluidProvider} = await import(providerUrl);
    const host = document.createElement('div'); host.id = 'avatar-variant-test';
    document.body.append(host);
    const root = createRoot(host);
    (window as unknown as {renderAvatar:(variant?:string,color?:string,group?:boolean)=>void}).renderAvatar = (variant, color, group) => {
      const avatar = React.createElement(Avatar,{ name:'Nora Chen', tooltip:false, color:color || undefined });
      const content = group ? React.createElement(AvatarGroup,{ label:'Team', variant }, avatar) : React.createElement(Avatar,{ name:'Nora Chen', tooltip:false, variant, color:color || undefined });
      root.render(React.createElement(MaterialFluidProvider,{theme, colorPreset:'neutral'},content));
    };
    (window as unknown as {renderAvatar:()=>void}).renderAvatar();
  },theme);
  const avatar = page.locator('#avatar-variant-test .mf-avatar').first();
  await expect(avatar).toBeVisible();
  const color = () => avatar.evaluate(element => { const style = getComputedStyle(element); return { background:style.backgroundColor, foreground:style.color }; });
  const original = await color();
  for (const variant of ['filled','tonal','outlined','ghost','danger']) {
    await page.evaluate(value => (window as unknown as {renderAvatar:(variant:string)=>void}).renderAvatar(value),variant);
    await expect(avatar).toHaveClass(new RegExp(`mf-variant--${variant}`));
    const actual = await color();
    expect(actual, variant).not.toEqual(original);
    if (variant !== 'outlined') await expect(avatar).toHaveCSS('border-top-width','0px');
  }
  await page.evaluate(() => (window as unknown as {renderAvatar:()=>void}).renderAvatar());
  await expect.poll(color).toEqual(original);
  await page.evaluate(() => (window as unknown as {renderAvatar:(variant?:string,color?:string)=>void}).renderAvatar(undefined,'blue'));
  await expect(avatar).toHaveAttribute('data-color','blue');
  const explicitColor = await color();
  await page.evaluate(() => (window as unknown as {renderAvatar:(variant?:string,color?:string)=>void}).renderAvatar('tonal','blue'));
  await expect(avatar).toHaveClass(/mf-variant--tonal/);
  expect(await color()).toEqual(explicitColor);
  await page.evaluate(() => (window as unknown as {renderAvatar:(variant?:string,color?:string,group?:boolean)=>void}).renderAvatar('tonal',undefined,true));
  await expect(avatar).toHaveClass(/mf-variant--tonal/);
});
