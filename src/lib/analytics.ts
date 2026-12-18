import { hasAnalyticsConsent } from "./consent";
import { automated, shouldTrack } from "./publicTracking";
import { trackResource } from "../utils/journey";

export function track(event: string, data?: Record<string, any>) {
  if (!hasAnalyticsConsent() || automated() || !shouldTrack(location.pathname)) return;
  trackResource(event);
  if ((window as any).gtag) {
    (window as any).gtag("event", event, data || {});
  }

  if ((window as any).uetq) {
    (window as any).uetq.push("event", event);
  }
}
