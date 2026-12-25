import { chromium } from 'playwright-core';

export class FriendlyError extends Error {}

export async function openBrowser(extra = []) {
  const args = ['--disable-web-security', '--hide-scrollbars', '--mute-audio', '--force-color-profile=srgb', '--disable-blink-features=AutomationControlled', ...extra];
  const executablePath = process.env.FILMOTH_CHROME || undefined;
  const tries = executablePath ? [{ executablePath }] : [{ channel: 'chrome' }, { channel: 'msedge' }, { channel: 'chrome-beta' }, {}];
  for (const t of tries) { try { return await chromium.launch({ ...t, args }); } catch (e) { if (process.env.FILMOTH_DEBUG) console.error(e.message.split('\n')[0]); } }
  throw new FriendlyError('Filmoth films through Google Chrome and could not find it.\nInstall Chrome from google.com/chrome, or set FILMOTH_CHROME to the path of a Chromium browser.');
}
