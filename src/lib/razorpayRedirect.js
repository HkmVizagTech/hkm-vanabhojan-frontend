import { API_URL } from '../config/env';

const REDIRECT_CHECKOUT_URL = 'https://api.razorpay.com/v1/checkout/embedded';

/**
 * Razorpay's redirect checkout: the payment page opens as a normal page instead of a pop-up window, so it works where
 * the window is blocked (privacy settings, extensions, in-app browsers). Razorpay posts the result to our server,
 * which confirms it and sends the person back to the thank-you page (or to the form if it failed).
 */
export function redirectToRazorpay({ key, orderId, name, description, prefill = {} }) {
  const fields = {
    key_id: key,
    order_id: orderId,
    name,
    description,
    'prefill[name]': prefill.name,
    'prefill[email]': prefill.email,
    'prefill[contact]': prefill.contact,
    callback_url: `${API_URL.replace(/\/+$/, '')}/users/payment-return?to=${encodeURIComponent(window.location.origin)}`,
    cancel_url: `${window.location.origin}/?payment=failed&reason=${encodeURIComponent('The payment was cancelled.')}`,
  };
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = REDIRECT_CHECKOUT_URL;
  Object.entries(fields).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = k;
    input.value = String(v);
    form.appendChild(input);
  });
  document.body.appendChild(form);
  form.submit();
}

/**
 * Resolves true once Razorpay's checkout frame is on the page, false if it never appears within `ms`
 * (opened but silently blocked). `stop()` reports whether the person already closed it, so a dismissal is not
 * mistaken for a block.
 */
export function checkoutAppeared(ms = 6000, stop = () => false) {
  return new Promise(resolve => {
    const started = Date.now();
    const tick = () => {
      if (stop()) return resolve(true);
      const frame = document.querySelector('iframe.razorpay-checkout-frame, .razorpay-container iframe');
      if (frame && frame.getBoundingClientRect().height > 0) return resolve(true);
      if (Date.now() - started > ms) return resolve(false);
      return setTimeout(tick, 250);
    };
    tick();
  });
}
