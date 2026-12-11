// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { existsSync, readFileSync } from 'node:fs';

// 도메인 연결: public/CNAME 파일에 도메인(예: example.com) 한 줄을 넣으면
// 주소와 기본 경로가 자동으로 그 도메인 기준으로 바뀐다.
const cname = existsSync('public/CNAME') ? readFileSync('public/CNAME', 'utf8').trim() : '';

export default defineConfig({
  site: cname ? `https://${cname}` : 'https://csk112514.github.io',
  base: cname ? '/' : '/phoneclimb',
  trailingSlash: 'always',
  integrations: [sitemap()],
});
