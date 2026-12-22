/**
 * Counts visits to the docs in the GA4 property that flatkey.ai and
 * console.flatkey.ai report to, and keeps the campaign tags of an ad or a
 * partner link on the way to the console, so a sign-up is credited to the page
 * that sent the reader and not to the guide they read in between.
 *
 * A reader who turned analytics off on flatkey.ai has the shared cookie
 * `flatkey_analytics_consent=denied`. Nothing below runs for them.
 */
(() => {
  const MEASUREMENT_ID = "G-30RCEP2CVH";
  const DOCS_HOST = "docs.flatkey.ai";
  const CONSOLE_HOST = "console.flatkey.ai";
  const STORAGE_KEY = "flatkey-docs-campaign-tags";
  const CAMPAIGN_TAG =
    /^(?:utm_[a-z_]+|hsa_[a-z_]+|gad_source|gad_campaignid|gclid|gbraid|wbraid|fbclid|msclkid|ttclid)$/;

  if (window.location.hostname !== DOCS_HOST) return;
  if (
    /(?:^|;\s*)flatkey_analytics_consent=denied(?:;|$)/.test(document.cookie)
  ) {
    return;
  }

  const startAnalytics = () => {
    window.dataLayer = window.dataLayer || [];
    window.gtag =
      window.gtag ||
      function gtag() {
        window.dataLayer.push(arguments);
      };
    window.gtag("js", new Date());
    window.gtag("config", MEASUREMENT_ID);

    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
    document.head.appendChild(script);
  };

  const tagsFromAddress = () =>
    [...new URLSearchParams(window.location.search)].filter(
      ([name, value]) => CAMPAIGN_TAG.test(name) && value,
    );

  // The address loses its query on the first move to another page, so the tags
  // are kept for the rest of the visit.
  const readTags = () => {
    const current = tagsFromAddress();
    try {
      if (current.length > 0) {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(current));
        return current;
      }
      return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "[]");
    } catch {
      return current;
    }
  };

  const carryTags = (event) => {
    const link = event.target?.closest?.("a[href]");
    if (!link || link.hostname !== CONSOLE_HOST) return;
    const tags = readTags();
    if (tags.length === 0) return;

    const url = new URL(link.href);
    for (const name of [...url.searchParams.keys()]) {
      if (CAMPAIGN_TAG.test(name)) url.searchParams.delete(name);
    }
    for (const [name, value] of tags) url.searchParams.set(name, value);
    link.href = url.href;
  };

  readTags();
  startAnalytics();
  // Capture phase: the address must be complete before the browser follows it,
  // also for a middle click or a new tab.
  document.addEventListener("click", carryTags, true);
  document.addEventListener("auxclick", carryTags, true);
})();
