import type {DialogMotionSettings} from "./motion-engine";
import { createContext } from "react";
import type { MotionValue } from "motion/react";
import type { AccordionMotionSettings } from "./surfaces";
import type { MenuMotionSettings } from "./overlays";
import type { ButtonMotionSettings, TextMorphSettings } from "./provider";

// Private composition behavior and isolated showcase experiments; no package export.
export const ButtonCompositionContext = createContext<{size:boolean;color:boolean;press:boolean;ripple:boolean;selection?:boolean;radius?:number|MotionValue<number>;corners?:{first:boolean;last:boolean;vertical:boolean;inner:number|MotionValue<number>;rounded?:MotionValue<number>}}>({ size: true, color: true, press: true, ripple: true });
export const MotionPreviewContext = createContext<{ buttonMotion?: Partial<ButtonMotionSettings>; textMorph?: Partial<TextMorphSettings>; accordion?: Partial<AccordionMotionSettings>; dialog?: Partial<DialogMotionSettings>; menu?: Partial<MenuMotionSettings> }>({});
/** Quiet header layout, independent of an app-owned FAB's explicit compact state. */
export const RailHeaderCompactContext = createContext<boolean | null>(null);
