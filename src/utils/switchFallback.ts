interface SwitchFallbackRoot {
  dataset: Record<string, string | undefined>;
}

/**
 * Progressive enhancement: apply CSS pill switch styling only when native
 * `<input type="checkbox" switch>` support is unavailable.
 */
export function applySwitchFallback(
  root: SwitchFallbackRoot,
  inputProto: object | undefined,
): void {
  if (inputProto !== undefined && !('switch' in inputProto)) {
    root.dataset.switchFallback = 'true';
  }
}
