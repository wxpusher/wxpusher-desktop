import type { WebContents } from 'electron';

// 这两个函数在各自的 iframe 内执行，不能引用模块里的变量。
function installDetailShellListener() {
  const body = document.querySelector<HTMLIFrameElement>('#wxp-content-frame');
  if (!body?.hasAttribute('srcdoc') || !document.documentElement.hasAttribute('data-wxp-sandbox')) return false;

  window.addEventListener('message', (event) => {
    if (event.source !== body.contentWindow || event.origin !== 'null' || !navigator.userActivation.isActive) return;
    const data = event.data;
    if (data?.type !== 'wxp-desktop:open-body-link' || typeof data.url !== 'string') return;
    const url = URL.parse(data.url);
    if (url?.protocol === 'https:' || url?.protocol === 'http:') window.location.assign(url.href);
  });
  return true;
}

function installDetailBodyListener(shellOrigin: string) {
  document.addEventListener('click', (event) => {
    if (!event.isTrusted || event.defaultPrevented || event.button !== 0
      || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href], area[href]') : null;
    const href = link?.getAttribute('href')?.trim();
    if (!link || !href || href.startsWith('#') || link.hasAttribute('download')) return;
    const target = (link.getAttribute('target') || document.querySelector('base[target]')?.getAttribute('target') || '_self').toLowerCase();
    if (target !== '_self' && target !== '_parent' && target !== '_top') return;
    const url = URL.parse(href, document.baseURI);
    if (url?.protocol !== 'https:' && url?.protocol !== 'http:') return;

    event.preventDefault();
    window.parent.postMessage({ type: 'wxp-desktop:open-body-link', url: url.href }, shellOrigin);
  });
}

export function attachMessageDetailLinks(contents: WebContents, getApiBaseUrl: () => string): void {
  contents.on('frame-created', (_, { frame }) => {
    frame?.on('dom-ready', async () => {
      if (frame.isDestroyed() || frame.detached || frame.url !== 'about:srcdoc') return;
      const detail = frame.parent;
      if (!detail || detail.parent !== contents.mainFrame) return;
      const url = URL.parse(detail.url);
      const apiUrl = URL.parse(getApiBaseUrl());
      if (!url || (url.protocol !== 'https:' && url.protocol !== 'http:') || url.origin !== apiUrl?.origin
        || !/^\/api\/message\/v2\/[a-zA-Z0-9]+$/.test(url.pathname)) return;
      try {
        // 先装好外壳接收器。切换消息可能在执行期间销毁 iframe。
        const installed = await detail.executeJavaScript(`(${installDetailShellListener.toString()})()`);
        if (installed && !frame.isDestroyed() && !frame.detached && frame.url === 'about:srcdoc'
          && !detail.isDestroyed() && detail.url === url.href) {
          await frame.executeJavaScript(`(${installDetailBodyListener.toString()})(${JSON.stringify(url.origin)})`);
        }
      } catch {
        // 正文或外壳在导航后可能已被销毁。
      }
    });
  });
}
