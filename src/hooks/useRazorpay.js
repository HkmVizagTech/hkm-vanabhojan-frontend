import { useCallback } from 'react';
import { RAZORPAY_SCRIPT_URL } from '../config/env';

const LOAD_TIMEOUT_MS = 12000;
let loader = null;

const inject = src =>
  new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    const fail = message => {
      clearTimeout(timer);
      script.remove();
      reject(new Error(message));
    };
    // Some blockers neither load nor fail the script, which would leave the button spinning for ever.
    const timer = setTimeout(() => fail('The payment gateway took too long to load.'), LOAD_TIMEOUT_MS);
    script.onload = () => {
      clearTimeout(timer);
      // A privacy extension can serve an empty stub: loaded, but no Razorpay inside.
      if (typeof window.Razorpay === 'function') resolve(window.Razorpay);
      else fail('The payment gateway was blocked by the browser.');
    };
    script.onerror = () => fail('Could not load the payment gateway.');
    document.body.appendChild(script);
  });

/** Loads checkout.js once; on failure tries once more with a fresh URL, then rejects (callers fall back to redirect checkout). */
const loadScript = () => {
  if (typeof window.Razorpay === 'function') return Promise.resolve(window.Razorpay);
  if (!loader) {
    loader = inject(RAZORPAY_SCRIPT_URL)
      .catch(() => inject(`${RAZORPAY_SCRIPT_URL}?retry=${Date.now()}`))
      .catch(err => {
        loader = null; // allow a later retry
        throw err;
      });
  }
  return loader;
};

/** Returns `loadRazorpay()`; the checkout script is fetched once, on first use. */
export function useRazorpay() {
  return useCallback(loadScript, []);
}

export const preloadRazorpay = () => loadScript().catch(() => {});
