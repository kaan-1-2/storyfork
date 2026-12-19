function hasControlCharacters(value, includeSpace = false) {
  return [...value].some(
    (character) =>
      character.charCodeAt(0) <= (includeSpace ? 32 : 31) || character.charCodeAt(0) === 127,
  );
}

export function safeReturnPath(value, fallback = '/library') {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    hasControlCharacters(value, true)
  )
    return fallback;
  try {
    const url = new URL(value, 'https://storyfork.invalid');
    if (
      url.origin !== 'https://storyfork.invalid' ||
      /^\/(login|register)(\/|$)/i.test(url.pathname)
    )
      return fallback;
    // Reject encoded redirects and backslashes before routers can decode them again.
    const decoded = decodeURIComponent(url.pathname);
    if (
      decoded.startsWith('//') ||
      decoded.includes('\\') ||
      /^\/(login|register)(\/|$)/i.test(decoded) ||
      hasControlCharacters(decoded)
    )
      return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
