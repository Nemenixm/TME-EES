// A single official embed URL, shared by both roles. No paid API calls.
export function widgetUrl(value) {
  if (!value || typeof value !== 'string') return null;
  try {
    const u = new URL(value.trim().replace(/&amp;/g, '&'));
    if (u.protocol !== 'https:' || u.username || u.password || u.port || !['shyppy.cy','www.shyppy.cy','shyppynew.vercel.app'].includes(u.hostname)) return null;
    return u.href;
  } catch { return null; }
}
