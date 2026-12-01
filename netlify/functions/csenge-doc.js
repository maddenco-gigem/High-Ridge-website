// High Ridge Advisory - Csenge document link with fallback
// ========================================================
// Every Csenge disclosure link on the site points at /csenge/<doc> (see the
// redirect in netlify.toml). This function checks that Csenge still serves the
// PDF and sends the visitor there; if it does not (a redirect elsewhere, a 404,
// an error or a timeout), the visitor goes to Csenge's disclosures page instead.
//
// Why: on 2026-11-30 every 2025 Csenge PDF URL started redirecting to
// hesssegal.com, so the site's Form CRS / ADV / Wrap / Privacy links landed on
// another firm's homepage. When Csenge publishes new versions, update DOCS.

const DOCS = {
  'privacy': 'https://csenge.com/wp-content/uploads/2025/05/Privacy-Policy-2026.pdf',
  'form-crs': 'https://csenge.com/wp-content/uploads/2025/05/Form-CRS-2026.pdf',
  'adv-2a': 'https://csenge.com/wp-content/uploads/2025/05/CAG-ADV-2A-2026.pdf',
  'wrap-brochure': 'https://csenge.com/wp-content/uploads/2025/05/Wrap-Brochure-2026.pdf',
};
const FALLBACK = 'https://csenge.com/disclosures/';

async function pdfIsLive(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    // redirect: 'manual' -> a redirect (e.g. to hesssegal.com) is NOT followed and counts as broken.
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'manual',
      signal: ctrl.signal,
      headers: { 'Range': 'bytes=0-1023', 'User-Agent': 'Mozilla/5.0 (compatible; HighRidgeAdvisory-linkcheck)' },
    });
    const type = res.headers.get('content-type') || '';
    return (res.status === 200 || res.status === 206) && type.includes('pdf');
  } catch (e) {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

exports.handler = async (event) => {
  const doc = ((event.queryStringParameters || {}).doc || '').toLowerCase();
  const url = DOCS[doc];
  const target = url && (await pdfIsLive(url)) ? url : FALLBACK;
  return {
    statusCode: 302,
    headers: {
      'Location': target,
      'Cache-Control': 'no-store',
      // Re-check Csenge at most every 10 minutes per document.
      'Netlify-CDN-Cache-Control': 'public, durable, max-age=600',
    },
    body: '',
  };
};
