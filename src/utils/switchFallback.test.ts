import { describe, expect, it } from 'vitest';
import { applySwitchFallback } from './switchFallback';

describe('applySwitchFallback', () => {
  it('enables fallback only when HTMLInputElement prototype lacks switch', () => {
    const el = { dataset: {} as Record<string, string | undefined> };
    applySwitchFallback(el, {});
    expect(el.dataset.switchFallback).toBe('true');

    const safariEl = { dataset: {} as Record<string, string | undefined> };
    applySwitchFallback(safariEl, { switch: false });
    expect(safariEl.dataset.switchFallback).toBeUndefined();

    const nonDomEl = { dataset: {} as Record<string, string | undefined> };
    applySwitchFallback(nonDomEl, undefined);
    expect(nonDomEl.dataset.switchFallback).toBeUndefined();
  });
});
