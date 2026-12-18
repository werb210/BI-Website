// Never send dynamic paths (including application IDs), private links or form data to tags.
export const shouldTrack = (path: string) =>
  /^\/(?:us|us-lenders|us-brokers|lenders|brokers|questions|sba|what-is-pgi|privacy|terms|contact)?$/.test(path);

export function tagSafe() {
  const url = new URL(window.location.href);
  return shouldTrack(url.pathname) && (!url.hash || url.hash === "#how") &&
    [...url.searchParams].every(([k, v]) =>
      /^(utm_(source|medium|campaign|content|term)|gclid)$/.test(k) && /^[\w-]{1,100}$/.test(v));
}

export const automated = () => navigator.webdriver ||
  /bot|crawler|spider|preview|scanner|prefetch|headless/i.test(navigator.userAgent) ||
  Boolean((document as Document & { prerendering?: boolean }).prerendering);
