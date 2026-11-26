export interface ToastExample {
  preset: string;
  title: string;
  description: string;
  size: "sm" | "md" | "lg";
  duration: number;
  dismissible: boolean;
  closeLabel: string;
  action: string;
  image: boolean;
  reply: boolean;
}
export const toastPresets = [
  "message",
  "action",
  "image",
  "reply",
  "long-message",
] as const;
export function applyToastPreset(preset: string): ToastExample {
  return {
    preset,
    title: "Project saved",
    description:
      preset === "long-message"
        ? "Your latest changes have been saved. Continue editing while this notification remains available in your notification history."
        : "Your latest changes are ready.",
    size: "md",
    duration: 5000,
    dismissible: true,
    closeLabel: "Dismiss notification",
    action: preset === "action" ? "Undo" : "",
    image: preset === "image",
    reply: preset === "reply",
  };
}
export function localizeToast(value: ToastExample, fa: boolean): ToastExample {
  if (!fa) return value;
  const strings: Record<string, string> = {
    "Project saved": "پروژه ذخیره شد",
    "Your latest changes are ready.": "آخرین تغییرات شما آماده‌اند.",
    "Your latest changes have been saved. Continue editing while this notification remains available in your notification history.":
      "آخرین تغییرات ذخیره شدند. به ویرایش ادامه دهید؛ این اعلان در سابقه اعلان‌ها در دسترس می‌ماند.",
    Undo: "واگرد",
    "Dismiss notification": "بستن اعلان",
  };
  return {
    ...value,
    title: strings[value.title] ?? value.title,
    description: strings[value.description] ?? value.description,
    action: strings[value.action] ?? value.action,
    closeLabel: strings[value.closeLabel] ?? value.closeLabel,
  };
}
export function toastExampleCode(
  value: ToastExample,
  framework: "react" | "web",
) {
  const q = JSON.stringify,
    e = (text: string) =>
      text
        .replaceAll("&", "&amp;")
        .replaceAll('"', "&quot;")
        .replaceAll("<", "&lt;");
  if (framework === "react")
    return `import {useRef} from "react";
import {Toast,Button,MaterialFluidProvider,type ToastHandle} from "materialfluid";
import "materialfluid/styles.css";
export default function Example(){const toast=useRef<ToastHandle>(null);return <MaterialFluidProvider><Button onClick={()=>toast.current?.show()}>Show toast</Button><Toast apiRef={toast} defaultOpen={false} title={${q(value.title)}} description={${q(value.description)}} size="${value.size}" duration={${value.duration}} dismissible={${value.dismissible}} closeLabel={${q(value.closeLabel)}}${value.action ? ` actions={[{label:${q(value.action)},onClick:()=>console.log("Action completed")}]} ` : ""}${value.image ? ' image={{src:"./notification-preview.svg",alt:"Project preview"}}' : ""}${value.reply ? " onReply={message=>console.log(message)}" : ""}/></MaterialFluidProvider>;}`;
  return `<button id="show-toast" type="button">Show toast</button>
<mf-toast id="example-toast" title="${e(value.title)}" description="${e(value.description)}" size="${value.size}" duration="${value.duration}" dismissible="${value.dismissible}" close-label="${e(value.closeLabel)}"></mf-toast>
<script type="module">import {defineMaterialFluidToast} from "materialfluid/elements";import "materialfluid/styles.css";defineMaterialFluidToast();const toast=document.querySelector("#example-toast");await toast.updateComplete;${value.action ? `toast.actions=[{label:${q(value.action).replaceAll("<", "\\u003c")},onClick:()=>console.log("Action completed")}];` : ""}${value.image ? 'toast.image={src:"./notification-preview.svg",alt:"Project preview"};' : ""}${value.reply ? "toast.onReply=message=>console.log(message);" : ""}document.querySelector("#show-toast").addEventListener("click",()=>toast.show());</script>`;
}
