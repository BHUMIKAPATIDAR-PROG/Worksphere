// Some networks (ISP / router / office Wi-Fi) block the DNS "SRV" lookup that a mongodb+srv:// URI needs
// (error: "querySrv ECONNREFUSED"). The same lookup over HTTPS (port 443) is never blocked, so as a fallback we
// resolve the SRV + TXT records via DNS-over-HTTPS and turn the URI into a normal mongodb:// one.
const ENDPOINTS = ['https://cloudflare-dns.com/dns-query', 'https://dns.google/resolve'];

async function doh(name, type) {
  let lastErr;
  for (const ep of ENDPOINTS) {
    try {
      const res = await fetch(`${ep}?name=${encodeURIComponent(name)}&type=${type}`, { headers: { accept: 'application/dns-json' }, signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`DoH ${res.status}`);
      const json = await res.json();
      return json.Answer || [];
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('DNS-over-HTTPS lookup failed');
}

async function srvToStandardUri(uri) {
  const u = new URL(uri);
  const host = u.hostname;
  const srv = (await doh(`_mongodb._tcp.${host}`, 'SRV')).filter((a) => a.type === 33);
  if (!srv.length) throw new Error(`No SRV records found for ${host}`);
  const hosts = srv.map((a) => { const [, , port, target] = String(a.data).trim().split(/\s+/); return `${target.replace(/\.$/, '')}:${port}`; });
  const params = new URLSearchParams();
  try {
    const txt = (await doh(host, 'TXT')).filter((a) => a.type === 16).map((a) => String(a.data).replace(/^"|"$/g, '').replace(/"\s*"/g, ''));
    txt.forEach((t) => new URLSearchParams(t).forEach((v, k) => params.set(k, v)));
  } catch { /* TXT is optional */ }
  u.searchParams.forEach((v, k) => params.set(k, v));
  if (!params.has('tls') && !params.has('ssl')) params.set('tls', 'true');
  const auth = u.username ? `${u.username}${u.password ? ':' + u.password : ''}@` : '';
  return `mongodb://${auth}${hosts.join(',')}/${u.pathname.replace(/^\//, '')}?${params.toString()}`;
}

const isSrvDnsError = (e) => /querySrv|queryTxt|ENOTFOUND|ECONNREFUSED|ETIMEOUT|EAI_AGAIN/i.test(`${e?.message} ${e?.code} ${e?.syscall}`);

// connect(uri) -> tries the URI as given; on an SRV DNS problem retries through DNS-over-HTTPS
async function connectWithFallback(mongoose, uri, options = {}) {
  try {
    await mongoose.connect(uri, options);
  } catch (err) {
    if (!/^mongodb\+srv:\/\//i.test(uri) || !isSrvDnsError(err)) throw err;
    console.warn('! Your network blocked the MongoDB SRV DNS lookup. Retrying via DNS-over-HTTPS...');
    const fixed = await srvToStandardUri(uri);
    await mongoose.connect(fixed, options);
    console.log('  Connected using the DNS-over-HTTPS fallback.');
  }
}
module.exports = { srvToStandardUri, connectWithFallback, isSrvDnsError };
