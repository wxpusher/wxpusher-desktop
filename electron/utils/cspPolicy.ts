function isMessageDetailUrl(url: string, apiBaseUrl: string): boolean {
  try {
    const detail = new URL(url);
    return detail.protocol === 'https:'
      && detail.origin === new URL(apiBaseUrl).origin
      && /^\/api\/message\/v2\/[a-zA-Z0-9]+$/.test(detail.pathname);
  } catch {
    return false;
  }
}

export function getProductionWindowCsp(detailFrame?: { url: string; apiBaseUrl: string }): string {
  const httpImages = detailFrame && isMessageDetailUrl(detailFrame.url, detailFrame.apiBaseUrl) ? ' http:' : '';
  return "default-src 'self'; script-src 'self' https://static.zjiecode.com https://wxpusher.zjiecode.com; "
    + "style-src 'self' 'unsafe-inline'; "
    + `img-src 'self' data: https:${httpImages}; frame-src 'self' https:`;
}
