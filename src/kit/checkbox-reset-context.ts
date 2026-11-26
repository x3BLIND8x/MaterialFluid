import { createContext } from "react";
/** Groups reset their selection atomically rather than through each child. */
export const CheckboxResetContext = createContext(false);
