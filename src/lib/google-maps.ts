/* eslint-disable @typescript-eslint/no-explicit-any */

declare global {
  interface Window {
    google?: any;
  }
}

let loadPromise: Promise<any> | null = null;

/** Load Google Maps JS API once on the client using the referrer-restricted key from /api/config/maps-key */
export function loadGoogleMaps(): Promise<any> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser only"));
  }
  if (window.google?.maps) {
    return Promise.resolve(window.google.maps);
  }
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const res = await fetch("/api/config/maps-key");
    const data = (await res.json()) as { apiKey?: string };
    const apiKey = data.apiKey?.trim();
    if (!apiKey) {
      throw new Error("GOOGLE_MAPS_JS_API_KEY is not configured");
    }

    await new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[data-google-maps-loader="true"]'
      );
      if (existing) {
        if (window.google?.maps) {
          resolve();
          return;
        }
        existing.addEventListener("load", () => resolve());
        existing.addEventListener("error", () =>
          reject(new Error("Failed to load Google Maps script"))
        );
        return;
      }

      const script = document.createElement("script");
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
        apiKey
      )}&v=weekly`;
      script.async = true;
      script.defer = true;
      script.dataset.googleMapsLoader = "true";
      script.onload = () => resolve();
      script.onerror = () =>
        reject(new Error("Failed to load Google Maps script"));
      document.head.appendChild(script);
    });

    return window.google.maps;
  })().catch((err) => {
    loadPromise = null;
    throw err;
  });

  return loadPromise;
}
