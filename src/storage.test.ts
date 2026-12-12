import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadLang, saveLang } from './storage';

afterEach(() => vi.unstubAllGlobals());

describe('language storage', () => {
  it('survives storage that throws', () => {
    const blocked = () => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });
    expect(loadLang()).toBe('pl');
    expect(() => saveLang('en')).not.toThrow();
  });
});
