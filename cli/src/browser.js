import { chromium } from 'playwright-core';

export class FriendlyError extends Error {}

export async function openBrowser(extra = []) {
  const args = ['--disable-web-security', '--hide-scrollbars', '--mute-audio', '--force-color-profile=srgb', '--disable-blink-features=AutomationControlled', ...extra];
  const executablePath = process.env.FILMOTH_CHROME || undefined;
  const tries = executablePath ? [{ executablePath }] : [{ channel: 'chrome' }, { channel: 'msedge' }, { channel: 'chrome-beta' }, {}];
  for (const t of tries) { try { return await chromium.launch({ ...t, args }); } catch (e) { if (process.env.FILMOTH_DEBUG) console.error(e.message.split('\n')[0]); } }
  throw new FriendlyError('شاپور با گوگل کروم فیلم می‌گیره ولی پیداش نکرد. کروم رو از اینجا نصب کن:\ngoogle.com/chrome\nاگه جای دیگه‌ای نصبه، مسیرش رو توی این متغیر بذار:\nFILMOTH_CHROME');
}
