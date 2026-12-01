# MaterialFluid

A React/TypeScript component kit with rounded Material-inspired styling, authored fluid motion and English/Persian support.

## Run

Requires Node.js 22.12+ and npm. Open **scripts/Open Showcase.cmd** on Windows or **scripts/Open Showcase.sh** on Linux. The launcher prints the address and opens the default browser; close its terminal to stop it.

```sh
npm ci
npm run dev
```

## Use

```tsx
import { MaterialFluidProvider, Button } from 'materialfluid';
import 'materialfluid/styles.css';
import 'materialfluid/fonts.css'; // optional

export default function App() {
  return <MaterialFluidProvider locale="en" theme="system" motion="expressive" accentSeed="#eedd96">
    <Button>Save</Button>
  </MaterialFluidProvider>;
}
```

React/ReactDOM are peer dependencies. Build with npm run build and package with npm pack when needed. Outputs: dist for the library, showcase-dist for the showcase. Publishing is separate.

## Essentials

- Provider controls English/Persian, LTR/RTL, theme, seed colors and expressive motion; system reduced motion is respected.
- Bundled typography: Google Sans Flex and Vazirmatn Soft for text; Google Sans Code and Vazir Code for code; Noto Sans, Noto Sans Mono, Noto Color Emoji, Noto Sans Math and Noto Sans Symbols as script-specific fallbacks. Language-specific Noto Sans CJK faces are included. Import `materialfluid/fonts.css` to load bundled fonts; assets are requested only when their glyphs are needed. Theme tokens/overlays stay scoped to their provider.
- Source types and showcase Documentation define APIs and React/Web Components examples.
- Optional Web Components: materialfluid/elements. Optional full icon pack: materialfluid/icons with registerMaterialIcons.
- Large List, Tree, Select and Search collections support opt-in virtualization. Use stable IDs/arrays.
- DatePicker includes range/multiple selection; TextField includes multiline. Localized display retains canonical form values.
- The isolated #/motion playground does not change component defaults.

Guidance: AGENTS.md, PRODUCT.md, DESIGN.md, docs/COMPONENT_POLICY.md. [Component APIs and grouped features](docs/API.md), [Material layout](docs/MATERIAL_DESIGN.md), validation guidance and source handoff instructions live in [docs/](docs/). Licensing and source provenance: LICENSE, THIRD_PARTY_NOTICES.md, licenses/. Generated QA output under reports/ and .work/ stays local and is excluded from Git and handoff archives.
