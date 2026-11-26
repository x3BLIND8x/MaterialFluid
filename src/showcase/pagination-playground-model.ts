export interface PaginationExample { preset: string; page: number; totalPages: number; size: "sm" | "md" | "lg"; siblingCount: number; boundaryCount: number; showFirstLast: boolean; disabled: boolean; hideWhenSinglePage: boolean; label: string; }
export const paginationDefaults: PaginationExample = { preset: "standard", page: 3, totalPages: 12, size: "md", siblingCount: 1, boundaryCount: 1, showFirstLast: false, disabled: false, hideWhenSinglePage: false, label: "Results pages" };
export const paginationPresets = ["standard", "compact", "long", "first-last", "disabled", "single", "custom"] as const;
export function applyPaginationPreset(preset: string): PaginationExample {
  return { ...paginationDefaults, preset, ...(preset === "compact" ? { size: "sm", siblingCount: 0 } : {}), ...(preset === "long" ? { totalPages: 1000, page: 500 } : {}), ...(preset === "first-last" ? { showFirstLast: true } : {}), ...(preset === "disabled" ? { disabled: true } : {}), ...(preset === "single" ? { page: 1, totalPages: 1 } : {}) };
}
export function localizePagination(value: PaginationExample, fa: boolean) { return { ...value, label: fa && value.label === paginationDefaults.label ? "صفحه‌های نتایج" : value.label }; }
export function paginationExampleCode(value: PaginationExample, framework: "react" | "web") {
  if (framework === "web") return `<mf-pagination id="results-pages" page="${value.page}" total-pages="${value.totalPages}" size="${value.size}"
  sibling-count="${value.siblingCount}" boundary-count="${value.boundaryCount}" aria-label="${value.label.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;")}"${value.showFirstLast ? " show-first-last" : ""}${value.disabled ? " disabled" : ""}${value.hideWhenSinglePage ? " hide-when-single-page" : ""}></mf-pagination>
<script type="module">
  import { defineMaterialFluidPagination } from "materialfluid/elements";
  import "materialfluid/styles.css";
  defineMaterialFluidPagination();
  const pages = document.querySelector("#results-pages");
  pages.addEventListener("change", event => console.log(event.detail.page));
  // Quiet update: pages.setPage(2); await pages.updateComplete;
</script>`;
  return `import { useRef, useState } from "react";
import { Pagination, MaterialFluidProvider, type PaginationHandle } from "materialfluid";
import "materialfluid/styles.css";

export default function Example() {
  const [page, setPage] = useState(${value.page});
  const pagination = useRef<PaginationHandle>(null);
  return <MaterialFluidProvider>
    <Pagination ref={pagination} page={page} onPageChange={setPage}
      totalPages={${value.totalPages}} size="${value.size}" ariaLabel={${JSON.stringify(value.label)}}
      siblingCount={${value.siblingCount}} boundaryCount={${value.boundaryCount}}
      showFirstLast={${value.showFirstLast}} disabled={${value.disabled}} hideWhenSinglePage={${value.hideWhenSinglePage}} />
  </MaterialFluidProvider>;
}`;
}
