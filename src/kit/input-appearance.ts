export type InputFieldAppearance = "neutral" | "surface" | "outlined" | "filled" | "tonal";

export function parseInputFieldAppearance(value: string | null): InputFieldAppearance {
  return value === "tonal" ? "surface" : value === "outlined" || value === "surface" ? value : "neutral";
}

export function parseMenuAppearance(value: string | null): "neutral" | "surface" | "filled" | "tonal" {
  return value === "tonal" || value === "surface" ? "surface" : "neutral";
}
