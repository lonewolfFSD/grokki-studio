// Routes GitHub API/upload hosts to GitHub's official US/EU IPv4 endpoints
// when local ISP DNS returns an unreachable edge IP (e.g. 20.207.73.85 on JioFiber).
const dns = require('dns');

const GITHUB_HOST_OVERRIDES = {
  'api.github.com': ['140.82.114.6', '140.82.121.6'],
  'uploads.github.com': ['140.82.114.13', '140.82.121.13'],
  'github.com': ['140.82.114.4', '140.82.121.4'],
};

const origLookup = dns.lookup.bind(dns);

dns.lookup = function patchedLookup(hostname, options, callback) {
  const cb = typeof options === 'function' ? options : callback;
  const opts = typeof options === 'function' ? {} : (options || {});
  const key = String(hostname || '').toLowerCase();
  const ips = GITHUB_HOST_OVERRIDES[key];

  if (ips && typeof cb === 'function') {
    if (opts && opts.all) {
      return process.nextTick(() =>
        cb(
          null,
          ips.map((address) => ({ address, family: 4 }))
        )
      );
    }
    return process.nextTick(() => cb(null, ips[0], 4));
  }

  return origLookup(hostname, options, callback);
};

if (dns.promises && typeof dns.promises.lookup === 'function') {
  const origPromisesLookup = dns.promises.lookup.bind(dns.promises);
  dns.promises.lookup = async function patchedPromisesLookup(hostname, options) {
    const key = String(hostname || '').toLowerCase();
    const ips = GITHUB_HOST_OVERRIDES[key];
    if (ips) {
      if (options && typeof options === 'object' && options.all) {
        return ips.map((address) => ({ address, family: 4 }));
      }
      return { address: ips[0], family: 4 };
    }
    return origPromisesLookup(hostname, options);
  };
}
