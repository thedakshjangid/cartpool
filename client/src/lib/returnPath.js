// Only allow same-site paths after login (e.g. /join/demoA12345) so a crafted
// ?next= value cannot send the user to another origin.
export function safeReturnPath(value, fallback = '/') {
  if (typeof value !== 'string') return fallback;
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback;
  if ([...value].some((ch) => ch.charCodeAt(0) < 32)) return fallback;
  if (value.startsWith('/login') || value.startsWith('/register')) return fallback;
  return value;
}
