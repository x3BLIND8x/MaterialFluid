/** Insert the live scalar configuration after the example's authored props. */
export function configuredReactExample(code: string, componentName: string, overrides: Record<string, unknown>): string {
  const normalized = { ...overrides };
  if (componentName === 'Accordion' && overrides.type === 'multiple' && normalized.defaultValue === undefined) normalized.defaultValue = ['details'];
  if (componentName === 'CardGroup' && overrides.selectionMode === 'multiple' && normalized.defaultValue === undefined) normalized.defaultValue = ['design'];
  const values = Object.entries(normalized).filter(([, value]) => value !== undefined);
  if (!values.length) return code;
  const name = componentName === 'Sidebar' ? 'SidebarLayout' : componentName;
  const match = new RegExp(`<${name}(?=[\\s/>])`).exec(code);
  if (!match) return code;
  let depth = 0;
  let quote = '';
  let escaped = false;
  for (let index = match.index + match[0].length; index < code.length; index++) {
    const character = code[index];
    if (quote) {
      if (escaped) escaped = false;
      else if (character === '\\') escaped = true;
      else if (character === quote) quote = '';
      continue;
    }
    if (character === '"' || character === "'" || character === '`') { quote = character; continue; }
    if (character === '{') { depth++; continue; }
    if (character === '}') { depth--; continue; }
    if (character === '>' && depth === 0) {
      const insertion = code[index - 1] === '/' ? index - 1 : index;
      let opening = code.slice(match.index, insertion);
      for (const [property] of values) {
        const escapedName = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const attribute = new RegExp(`\\s+${escapedName}(?:\\s*=\\s*(?:"[^"]*"|'[^']*'|\\{[^{}]*(?:\\{[^{}]*\\}[^{}]*)*\\}|[^\\s>]+))?(?=\\s|$)`, 'g');
        opening = opening.replace(attribute, '');
      }
      const attributes = values.map(([property, value]) => {
        if (property === 'style' && hasCustomStyle(value)) {
          return `style={${JSON.stringify(value)} as CSSProperties}`;
        }
        const rendered = typeof value === 'string' && !/["\r\n]/.test(value)
          ? JSON.stringify(value)
          : `{${JSON.stringify(value)}}`;
        return `${property}=${rendered}`;
      }).join(' ');
      return `${code.slice(0, match.index)}${opening.trimEnd()} ${attributes}${code.slice(insertion)}`;
    }
  }
  return code;
}
function hasCustomStyle(style: unknown): boolean {
  return !!style && typeof style === 'object' && Object.keys(style).some(key => key.startsWith('--'));
}
const fixtureDefinitions: Record<string, string> = {
  options:'const options = [{ value: "standard", label: "Standard" }, { value: "express", label: "Express" }];',
  roles:'const roles = [{ value: "editor", label: "Editor" }, { value: "viewer", label: "Viewer" }];',
  countries:'const countries = [{ value: "ir", label: "Iran" }, { value: "de", label: "Germany" }];',
  skills:'const skills = [{ value: "design", label: "Design" }, { value: "build", label: "Build" }];',
  destinations:'const destinations = [{ id: "home", value: "home", label: "Home" }, { id: "projects", value: "projects", label: "Projects" }];',
  actions:'const actions = [{ id: "edit", label: "Edit" }, { id: "delete", label: "Delete" }];',
  tabs:'const tabs = [{ value: "overview", label: "Overview", content: <p>Overview</p> }, { value: "details", label: "Details", content: <p>Details</p> }];',
  steps:'const steps = [{ value: "details", label: "Details" }, { value: "review", label: "Review" }];',
  sections:'const sections = [{ value: "details", title: "Details", content: "Project details" }];',
  items:'const items = [{ id: "first", value: "first", label: "First" }, { id: "second", value: "second", label: "Second" }];',
  people:'const people = [{ id: "1", name: "Nora" }, { id: "2", name: "Alex" }];',
  columns:'const columns = [{ accessorKey: "name" as const, header: "Name" }];',
  uploadFile:'const uploadFile = async () => {};',
};
const persianCopy: Record<string, string> = {
  'Open example':'باز کردن نمونه', 'Save changes':'ذخیره تغییرات', 'Notifications':'اعلان‌ها', 'Calendar view':'نمای تقویم', 'Calendar system':'نوع تقویم', 'Save options':'گزینه‌های ذخیره', 'Save a copy':'ذخیره یک نسخه', 'Create project':'ایجاد پروژه', 'Create':'ایجاد', 'Interests':'علاقه‌مندی‌ها', 'Receive updates':'دریافت به‌روزرسانی‌ها', 'Topics':'موضوع‌ها', 'Start date':'تاریخ شروع', 'Delivery':'تحویل', 'Search projects':'جستجوی پروژه‌ها', 'Search':'جستجو', 'Role':'نقش', 'Volume':'صدا', 'Wi-Fi':'وای‌فای', 'Project name':'نام پروژه', 'Untitled project':'پروژه بدون نام', 'Meeting time':'زمان جلسه', 'Country':'کشور', 'Skills':'مهارت‌ها', 'Verification code':'کد تأیید', 'Attachment':'پیوست', 'Page location':'موقعیت صفحه', 'Main navigation':'پیمایش اصلی', 'Navigation':'پیمایش', 'Workspace':'فضای کار', 'Document tools':'ابزار سند', 'Setup':'راه‌اندازی', 'On this page':'در این صفحه', 'Choose an action':'یک اقدام انتخاب کنید', 'Select an option to continue.':'برای ادامه یک گزینه انتخاب کنید.', 'Project notes':'یادداشت‌های پروژه', 'A place for ideas.':'جایی برای ایده‌ها.', 'Edit project':'ویرایش پروژه', 'Update the project details.':'جزئیات پروژه را تغییر دهید.', 'Supporting information.':'اطلاعات تکمیلی.', 'Open details':'باز کردن جزئیات', 'Team members':'اعضای تیم', 'Choose a focus':'انتخاب حوزه', 'Project settings':'تنظیمات پروژه', 'Manage your project settings.':'تنظیمات پروژه را مدیریت کنید.', 'Changes saved':'تغییرات ذخیره شد', 'Your work is up to date.':'کار شما به‌روز است.', 'Open notifications':'باز کردن اعلان‌ها', 'Loading projects':'در حال بارگیری پروژه‌ها', 'Uploading':'در حال بارگذاری', 'Project saved':'پروژه ذخیره شد', 'Ready':'آماده',
};

/** A complete React example matching the selected scalar settings. */
export function reactRecipe(entry: { id:string; name:string; code:string }, overrides: Record<string, unknown>, fa:boolean, options?: { state?: string[]; usesStyleType?: boolean }): string {
  const body = configuredReactExample(entry.code, entry.name, overrides);
  const components = new Set([...body.matchAll(/<([A-Z][A-Za-z0-9]*)\b/g)].map(match => match[1]));
  components.add('MaterialFluidProvider');
  const fixtures = Object.entries(fixtureDefinitions).filter(([name]) => new RegExp(`\\{\\s*${name}\\s*\\}`).test(body)).map(([, declaration]) => declaration);
  const state = [...(options?.state ?? [])];
  if (/\{open\}|\{setOpen\}/.test(body)) state.push('  const [open, setOpen] = useState(false);');
  if (/\{enabled\}|\{setEnabled\}/.test(body)) state.push('  const [enabled, setEnabled] = useState(true);');
  const builtinButtonIcons = ['plus', 'heart', 'arrow-right', 'mail', 'settings'];
  const hasSelectedIcon = ['icon','selectedIcon','unselectedIcon','name'].some(name => {
    const value = overrides[name];
    return typeof value === 'string' && !builtinButtonIcons.includes(value);
  }) || (Array.isArray(overrides.buttons) && overrides.buttons.some(button => typeof button.icon === 'string'));
  const registration = hasSelectedIcon ? '\nimport { materialIcons } from "materialfluid/icons";\nimport { registerMaterialIcons } from "materialfluid";\n\nregisterMaterialIcons(materialIcons);' : '';
  let result = `${state.length ? 'import { useState } from "react";\n' : ''}${hasCustomStyle(overrides.style) || options?.usesStyleType ? 'import type { CSSProperties } from "react";\n' : ''}import { ${[...components].sort().join(', ')} } from "materialfluid";\nimport "materialfluid/styles.css";\nimport "materialfluid/fonts.css";${registration}\n\n${fixtures.length ? `${fixtures.join('\n')}\n\n` : ''}export function Example() {\n${state.length ? `${state.join('\n')}\n` : ''}  return (\n    <MaterialFluidProvider>\n      ${body}\n    </MaterialFluidProvider>\n  );\n}`;
  if (fa) for (const [en, persian] of Object.entries(persianCopy).sort((a,b) => b[0].length-a[0].length)) result = result.replaceAll(`"${en}"`, `"${persian}"`).replaceAll(`>${en}<`, `>${persian}<`);
  return result;
}
