import { afterEach, describe, expect, it, vi } from 'vitest';
import { isSafari } from './icsProvider';

const UA = {
  iphoneSafari:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  ipadSafari:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
  iphoneChrome:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  iphoneFirefox:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/133.0 Mobile/15E148 Safari/605.1.15',
  inAppWebView:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/490.0]',
};

function withUserAgent(userAgent: string) {
  vi.stubGlobal('navigator', { userAgent });
}

afterEach(() => vi.unstubAllGlobals());

describe('isSafari', () => {
  it('accepts Safari on iPhone and iPad', () => {
    withUserAgent(UA.iphoneSafari);
    expect(isSafari()).toBe(true);
    withUserAgent(UA.ipadSafari);
    expect(isSafari()).toBe(true);
  });

  it('rejects other iOS browsers and in-app browsers', () => {
    for (const ua of [UA.iphoneChrome, UA.iphoneFirefox, UA.inAppWebView]) {
      withUserAgent(ua);
      expect(isSafari(), ua).toBe(false);
    }
  });
});
