import type { NextApiRequest, NextApiResponse } from 'next';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const name = process.env.NEXT_PUBLIC_APP_NAME;
  const shortName = process.env.NEXT_PUBLIC_APP_SHORT_NAME;
  const description = process.env.NEXT_PUBLIC_APP_DESCRIPTION;
  const startUrl = process.env.NEXT_PUBLIC_PWA_START_URL;
  const scope = process.env.NEXT_PUBLIC_PWA_SCOPE;
  const display = process.env.NEXT_PUBLIC_PWA_DISPLAY;
  const themeColor = process.env.NEXT_PUBLIC_THEME_COLOR;
  const backgroundColor = process.env.NEXT_PUBLIC_BACKGROUND_COLOR;
  const lang = process.env.NEXT_PUBLIC_APP_LANG;
  const dir = process.env.NEXT_PUBLIC_APP_DIR;
  const iconsJson = process.env.NEXT_PUBLIC_PWA_ICONS;

  let icons: any[] | undefined = undefined;
  if (iconsJson) {
    try {
      const parsed = JSON.parse(iconsJson);
      if (Array.isArray(parsed)) {
        icons = parsed;
      }
    } catch {}
  }

  const manifest: Record<string, any> = {};
  if (name) manifest.name = name;
  if (shortName) manifest.short_name = shortName;
  if (description) manifest.description = description;
  if (startUrl) manifest.start_url = startUrl;
  if (scope) manifest.scope = scope;
  if (display) manifest.display = display;
  if (themeColor) manifest.theme_color = themeColor;
  if (backgroundColor) manifest.background_color = backgroundColor;
  if (lang) manifest.lang = lang;
  if (dir) manifest.dir = dir;
  if (icons) manifest.icons = icons;

  res.setHeader('Content-Type', 'application/manifest+json');
  res.status(200).send(JSON.stringify(manifest));
}


