// Emails a contact-form message to the site owner.
//
// The site has no server, so this uses FormSubmit (formsubmit.co), a form-to-email service:
// POSTing JSON to /ajax/<address> emails the fields to that address, with the visitor's
// "email" field set as the reply-to. The first submission ever sent makes FormSubmit email
// the owner an activation link; the form only delivers after that link is clicked.
//
// The address ends up in the public JavaScript, so it can be scraped. FormSubmit's activation
// email contains a random alias for the same inbox: put it in VITE_CONTACT_EMAIL (.env.local)
// to keep the real address out of the page.
export const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || 'brandon_g_johnson@outlook.com';

const TIMEOUT_MS = 15000;

export const sendContactEmail = async ({ name, email, message }, fetchFn = fetch) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetchFn(`https://formsubmit.co/ajax/${CONTACT_EMAIL}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        name,
        email,
        message,
        _subject: `PageSort contact form: ${name}`,
        _template: 'table',
        _captcha: 'false',
      }),
      signal: controller.signal,
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.success === false || body.success === 'false') {
      throw new Error(body.message || `Email service responded ${res.status}`);
    }
  } finally {
    clearTimeout(timer);
  }
};
