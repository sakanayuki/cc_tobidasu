// The color scheme: Material 3's dynamic color, built from one seed color, 朱色 (vermilion). SchemeFidelity keeps the
// primary color close to the seed itself, so the buttons read as 朱色 rather than a softened pink.
import { Hct, MaterialDynamicColors, SchemeFidelity, hexFromArgb, argbFromHex } from "@material/material-color-utilities";

export const SEED = "#eb6101";

const roles = [
  "primary", "onPrimary", "primaryContainer", "onPrimaryContainer", "inversePrimary",
  "secondary", "onSecondary", "secondaryContainer", "onSecondaryContainer",
  "tertiary", "onTertiary", "tertiaryContainer", "onTertiaryContainer",
  "error", "onError", "errorContainer", "onErrorContainer",
  "background", "onBackground", "surface", "onSurface", "surfaceVariant", "onSurfaceVariant",
  "surfaceDim", "surfaceBright", "surfaceContainerLowest", "surfaceContainerLow", "surfaceContainer",
  "surfaceContainerHigh", "surfaceContainerHighest", "inverseSurface", "inverseOnSurface",
  "outline", "outlineVariant", "shadow", "scrim", "surfaceTint",
] as const;

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export function applyTheme(target: HTMLElement = document.documentElement) {
  const scheme = new SchemeFidelity(Hct.fromInt(argbFromHex(SEED)), false, 0);
  for (const role of roles) {
    const color = (MaterialDynamicColors as unknown as Record<string, { getArgb(s: SchemeFidelity): number }>)[role];
    target.style.setProperty(`--md-sys-color-${kebab(role)}`, hexFromArgb(color.getArgb(scheme)));
  }
  // The main buttons in 朱色 itself, as agreed. White on it is legible at the large bold sizes the app uses.
  target.style.setProperty("--md-sys-color-primary", SEED);
}
