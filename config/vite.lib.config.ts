import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import {libraryPurity} from '../scripts/library-purity';
export default defineConfig({
  plugins: [libraryPurity(),react()],
  build: {
    outDir: "dist",
    lib: {
      entry: { index: "src/kit/index.ts", icons: "src/kit/material-icons.ts", elements: "src/kit/elements.tsx", "menu-deferred": "src/kit/menu-deferred.ts", button:'src/kit/entries/button.ts', 'icon-button':'src/kit/entries/icon-button.ts', checkbox:'src/kit/entries/checkbox.ts', provider:'src/kit/entries/provider.ts', list:'src/kit/entries/list.ts', tree:'src/kit/entries/tree.ts', dialog:'src/kit/entries/dialog.ts', select:'src/kit/entries/select.ts' },
      formats: ["es"],
      fileName: (_format, entry) => `${entry}.js`,
      cssFileName: "styles",
    },
    rollupOptions: {
      output: { preserveModules: true, preserveModulesRoot: "src/kit" },
      external: (id) =>
        id !== "@material/material-color-utilities" && !id.startsWith(".") && !id.startsWith("/") && !id.includes(":"),
    },
  },
});
