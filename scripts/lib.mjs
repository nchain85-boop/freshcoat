import { chromium } from 'playwright-core';
export const U = process.env.URL_BASE ?? 'http://localhost:5210/';
export const open = () => chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force-color-profile=srgb'] });
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-GB' }, DESK = { viewport: { width: 1280, height: 800 }, locale: 'en-GB' };
