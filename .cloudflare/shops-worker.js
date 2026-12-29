// Hileon shops: opens each shop on its customer's own domain, such as clearwell.com.
// The domain typed in the shop's settings decides which shop opens.
// Only the page itself comes through here. Pictures and code load straight from hileonapp.com.
const DB = 'https://pswmpojnwheuipxdaunf.supabase.co/rest/v1/live?select=slug,domain,name,template,data,look,paused&limit=1&';
const KEY = 'sb_publishable_bpTtP3NDKWZGRjnXykE2Xg_IwySyVwM'; // public key, the same one every browser uses
const HOME = 'https://hileonapp.com/sites/', PHOTOS = 'https://pswmpojnwheuipxdaunf.supabase.co/storage/v1/object/public/photos/';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const say = (status, title, text) => new Response(`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><body style="margin:0;display:grid;place-content:center;min-height:100vh;padding:30px;box-sizing:border-box;text-align:center;font:500 20px/1.5 system-ui,sans-serif;background:#f6efe4;color:#2a2117"><b style="font-size:30px;line-height:1.2">${title}</b><p>${text}</p>`, { status, headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' } });
const json = async (url, ms, headers) => { const r = await fetch(url, { headers, signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error(r.status); return r.json(); };

async function findShop(value) {
  try { return (await json(`${DB}domain=eq.${encodeURIComponent(value)}`, 4000, { apikey: KEY }))[0] || null; }
  catch (e) { return json(`${HOME}shared/copies/${value}.json`, 5000); } // the copy saved twice a day
}
function fill(html, shop, host) {
  const url = `https://${host}/`, name = esc(shop.name), top = shop.data && shop.data.top, image = typeof top === 'string' && top.startsWith(PHOTOS) ? top : `${HOME}${shop.template}/img/share.jpg`;
  const meta = (kind, key, text) => { html = html.replace(new RegExp(`(<meta ${kind}="${key}" content=")[^"]*`), (_, a) => a + esc(text)); };
  html = html.replace(/<title>[^<]*/, () => '<title>' + name).replace(/<meta name="robots"[^>]*>\s*/, '');
  meta('property', 'og:title', shop.name); meta('property', 'og:url', url); meta('property', 'og:image', image); meta('property', 'og:image:alt', shop.name);
  if (image === top) html = html.replace(/<meta property="og:image:(width|height)"[^>]*>/g, '');
  const data = JSON.stringify(shop).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');
  return html.replace('<head>', () => `<head>\n<base href="${HOME}${shop.template}/"><link rel="canonical" href="${url}"><script>window.SHOP=${data}</script>`);
}
export default {
  async fetch(req) {
    const u = new URL(req.url), host = u.hostname.toLowerCase(), bare = host.replace(/^www\./, '');
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('', { status: 405 });
    if (u.protocol === 'http:' || host !== bare) return Response.redirect(`https://${bare}${u.pathname}${u.search}`, 301);
    if (u.pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /\n');
    if (u.pathname === '/favicon.ico') return Response.redirect(HOME + 'img/icon.png', 302);
    // the Hileon page asks this to see whether a domain is connected
    if (u.pathname === '/hileon-check') return new Response('ok', { headers: { 'access-control-allow-origin': '*', 'cache-control': 'no-store' } });
    if (u.pathname !== '/') return Response.redirect(`https://${bare}/`, 302);
    if (!/^[a-z0-9.-]{4,120}$/.test(bare) || bare.includes('..')) return say(404, 'There is no shop here', 'Check the address, or ask the shop to send it again.');
    try {
      const shop = await findShop(bare);
      if (!shop || !/^[a-z0-9-]{2,40}$/.test(shop.template)) return say(404, 'There is no shop here', 'Check the address, or ask the shop to send it again.');
      const page = await fetch(`${HOME}${shop.template}/`, { signal: AbortSignal.timeout(8000) });
      if (!page.ok) throw new Error(page.status);
      return new Response(fill(await page.text(), shop, bare), { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' } });
    } catch (e) { return say(503, 'We could not load this shop', 'Please try again in a minute.'); }
  }
};
