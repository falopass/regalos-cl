(() => {
  if (window.__rjSnifferInstalled) return;
  window.__rjSnifferInstalled = true;

  const SHORT_URL_RE = /https?:\/\/(?:meli\.la\/[A-Za-z0-9_-]{4,}|(?:www\.)?mercadolibre\.cl\/sec\/[A-Za-z0-9_-]{4,})/i;
  const INTERESTING_URL_RE = /affiliate|linkbuilder|createLink|shortener|stripe|share|social/i;

  function emitCapture(payload) {
    try {
      window.postMessage({ __rj_sniffer: true, capturedAt: new Date().toISOString(), ...payload }, '*');
    } catch {
      // ignore postMessage errors
    }
  }

  function extractSafeHeaders(rawHeaders) {
    const out = {};
    if (!rawHeaders) return out;
    try {
      const entries =
        rawHeaders instanceof Headers
          ? Array.from(rawHeaders.entries())
          : Array.isArray(rawHeaders)
            ? rawHeaders
            : Object.entries(rawHeaders);
      for (const [k, v] of entries) {
        const lower = String(k).toLowerCase();
        if (lower === 'content-type' || lower === 'x-csrf-token' || lower === 'x-requested-with' || lower.startsWith('x-meli')) {
          out[lower] = String(v);
        }
      }
    } catch {
      // ignore
    }
    return out;
  }

  const origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = async function patchedFetch(input, init) {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input?.url || '';
      const method = (init?.method || (typeof input === 'object' && input?.method) || 'GET').toUpperCase();
      const reqBody = typeof init?.body === 'string' ? init.body.slice(0, 1500) : null;
      const reqHeaders = extractSafeHeaders(init?.headers);

      const response = await origFetch.apply(this, arguments);

      try {
        if (INTERESTING_URL_RE.test(url) || method === 'POST') {
          const clone = response.clone();
          clone
            .text()
            .then((text) => {
              const m = text.match(SHORT_URL_RE);
              if (m) {
                emitCapture({
                  transport: 'fetch',
                  url,
                  method,
                  requestHeaders: reqHeaders,
                  requestBody: reqBody,
                  shortUrl: m[0],
                  responseSample: text.slice(0, 1200),
                });
              }
            })
            .catch(() => {});
        }
      } catch {
        // non-fatal
      }

      return response;
    };
  }

  const origOpen = XMLHttpRequest.prototype.open;
  const origSetHeader = XMLHttpRequest.prototype.setRequestHeader;
  const origSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function patchedOpen(method, url) {
    this.__rjMeta = {
      method: String(method || 'GET').toUpperCase(),
      url: String(url || ''),
      headers: {},
    };
    return origOpen.apply(this, arguments);
  };

  XMLHttpRequest.prototype.setRequestHeader = function patchedSetHeader(key, value) {
    if (this.__rjMeta) {
      const lower = String(key).toLowerCase();
      if (lower === 'content-type' || lower === 'x-csrf-token' || lower === 'x-requested-with' || lower.startsWith('x-meli')) {
        this.__rjMeta.headers[lower] = String(value);
      }
    }
    return origSetHeader.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function patchedSend(body) {
    const meta = this.__rjMeta;
    const reqBody = typeof body === 'string' ? body.slice(0, 1500) : null;
    this.addEventListener('load', () => {
      try {
        if (!meta) return;
        const text = typeof this.responseText === 'string' ? this.responseText : '';
        const m = text.match(SHORT_URL_RE);
        if (m) {
          emitCapture({
            transport: 'xhr',
            url: meta.url,
            method: meta.method,
            requestHeaders: meta.headers,
            requestBody: reqBody,
            shortUrl: m[0],
            responseSample: text.slice(0, 1200),
          });
        }
      } catch {
        // ignore
      }
    });
    return origSend.apply(this, arguments);
  };
})();
