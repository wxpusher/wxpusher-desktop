import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getProductionWindowCsp } from './cspPolicy.ts';

const apiBaseUrl = 'https://wxpusher.zjiecode.com/';
const detailUrl = new URL('/api/message/v2/ExampleMessage123', apiBaseUrl).href;

test('只给 WxPusher 消息详情 iframe 的 img-src 添加 HTTP', () => {
  const defaultCsp = getProductionWindowCsp();
  assert.equal(
    getProductionWindowCsp({ url: `${detailUrl}?iframe=true&wxpClient=unknown`, apiBaseUrl }),
    defaultCsp.replace("img-src 'self' data: https:;", "img-src 'self' data: https: http:;"),
  );
});

test('外链、非详情路径及无效地址保留生产环境默认 CSP', () => {
  const defaultCsp = getProductionWindowCsp();
  assert.ok(defaultCsp.includes("img-src 'self' data: https:;"));
  for (const url of [
    'https://wxpusher.zjiecode.com.example.org/api/message/v2/ExampleMessage123',
    'https://wxpusher.zjiecode.com:8443/api/message/v2/ExampleMessage123',
    'http://wxpusher.zjiecode.com/api/message/v2/ExampleMessage123',
    new URL('/api/message/mc/ExampleMessage123', apiBaseUrl).href,
    new URL('/API/message/v2/ExampleMessage123', apiBaseUrl).href,
    `${detailUrl}/other`,
    `${detailUrl}%2Fother`,
    'about:srcdoc',
    'invalid-url',
  ]) {
    assert.equal(getProductionWindowCsp({ url, apiBaseUrl }), defaultCsp, url);
  }
});
