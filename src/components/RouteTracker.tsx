import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { startJourney, trackPageview, stopJourney } from "../utils/journey";
import { CONSENT_EVENT, hasAnalyticsConsent, readConsent } from "../lib/consent";
import { automated, shouldTrack, tagSafe } from "../lib/publicTracking";
import { forgetCampaign, observeCampaign } from "../lib/acquisition";

export default function RouteTracker() {
  const location = useLocation();
  const [choice, setChoice] = useState(readConsent);
  useEffect(() => {
    const onConsent = () => setChoice(readConsent());
    window.addEventListener(CONSENT_EVENT, onConsent);
    window.addEventListener("storage", onConsent);
    return () => {
      window.removeEventListener(CONSENT_EVENT, onConsent);
      window.removeEventListener("storage", onConsent);
    };
  }, []);

  useEffect(() => {
    if (!hasAnalyticsConsent()) {
      if (choice === "denied") forgetCampaign();
      stopJourney(true);
      return;
    }
    if (!shouldTrack(location.pathname) || automated()) {
      stopJourney(false);
      return;
    }
    startJourney();
    trackPageview(location.pathname);
    observeCampaign(location.pathname, location.search);
    if (!tagSafe()) return;
    window.dispatchEvent(new Event("bi:load-tags"));
    const w = window as Window & { dataLayer?: unknown[] };
    w.dataLayer?.push({
      event: "page_view", page_path: location.pathname,
      page_location: window.location.origin + location.pathname,
      page_title: document.title, timestamp: Date.now(),
    });
  }, [choice, location.pathname, location.search]);
  return null;
}
