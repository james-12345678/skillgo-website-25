export const API_BASE_URL = import.meta.env.VITE_API_ENV === 'staging'
? 'https://skillgo.africa/staging'
: import.meta.env.VITE_API_ENV === 'local'
? 'http://localhost:5012'
: 'https://skillgo.africa/v1';

/**
 * Check if the response indicates the user has been logged out.
 * Used to show appropriate messaging instead of generic errors.
 */
export function isAuthExpired(response: Response): boolean {
  return response.status === 401;
}

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const clean = path.replace(/^\/+/, '');
  // Use relative URL in development to leverage Vite proxy and avoid CORS
  if (import.meta.env.DEV) {
    return `/${clean}`;
  }
  return `${API_BASE_URL}/${clean}`;
}

export async function apiFetch(path: string, options: RequestInit = {}) {
  // Entire function is defensive: always return a Response instead of throwing where possible.
  try {
    // Short-circuit repeated failing attempts to the configured API by caching an "unreachable" flag.

    const cleanPath = typeof path === 'string' ? path.replace(/^\/+/, '') : '';
    const isAbsolute = /^https?:\/\//i.test(path);
    const relUrl = cleanPath ? `/${cleanPath}` : null;
    const fullUrl = isAbsolute ? path : `${API_BASE_URL}/${cleanPath}`;

    const headers = {
      Accept: 'application/json',
      ...(options.headers || {}),
    } as Record<string,string>;
    try {
      try {
        const storedToken = localStorage.getItem('auth_token');
        if (storedToken && !headers['Authorization']) {
          headers['Authorization'] = `Bearer ${storedToken}`;
        }
      } catch (e) {
        // ignore localStorage errors
      }

      // Use a robust wrapper around global fetch to avoid synchronous throws from patched fetch implementations
    let globalFetch: any;
    try {
      globalFetch = (globalThis as any).fetch;
    } catch (e) {
      // some instrumentation (eg fullstory) may throw when accessing window.fetch; treat as unavailable
      globalFetch = undefined;
    }

    // Detect if global fetch is native or instrumented. Instrumented wrappers (FullStory) often break by throwing synchronously.
    const isNativeFetch = typeof globalFetch === 'function' && /\[native code\]/.test(String(globalFetch));

    const nativeFetch = isNativeFetch
      ? (async (input: RequestInfo, init?: RequestInit) => {
          try {
            // call native fetch inside microtask
            return await Promise.resolve().then(() => (globalFetch as any).call(globalThis, input, init));
          } catch (err) {
            throw err;
          }
        })
      : undefined;

    // Helper to call nativeFetch safely and return Response or null on failure. If nativeFetch is not available, return null
    const safeCall = async (input: RequestInfo, init?: RequestInit) => {
      if (typeof nativeFetch !== 'function') return null;
      try {
        const p = Promise.resolve().then(() => nativeFetch(input, init));
        const r = await p;
        return r as Response;
      } catch (err: any) {
        console.debug('safeCall fetch failed for', input, err);
        return null;
      }
    };

      // Helper to attempt XHR when fetch is unavailable or patched
      const xhrFetch = (url: string, init?: RequestInit) => new Promise<Response>((resolve) => {
        try {
          const xhr = new XMLHttpRequest();
          const method = (init && (init.method as string)) || 'GET';
          xhr.open(method, url, true);
          xhr.responseType = 'blob'; // Use blob for binary safety
          const hdrs = (init && (init.headers as Record<string,string>)) || {};
          try {
            for (const k of Object.keys(hdrs)) xhr.setRequestHeader(k, hdrs[k]);
          } catch (e) {}
          xhr.onreadystatechange = () => {
            if (xhr.readyState === 4) {
              // Build headers defensively — if parsing fails, still return the response text with status.
              let headers = new Headers();
              try {
                const raw = xhr.getAllResponseHeaders() || '';
                raw.trim().split(/\r?\n/).forEach((line) => {
                  const idx = line.indexOf(':');
                  if (idx > 0) {
                    const name = line.slice(0, idx).trim();
                    const value = line.slice(idx + 1).trim();
                    headers.append(name, value);
                  }
                });
              } catch (e) {
                // ignore header parsing errors and continue with empty headers
                console.debug('xhr header parse failed', e);
                headers = new Headers();
              }

              try {
                // Create response using blob
                const status = xhr.status || 0;
                // Status codes 204, 205, and 304 cannot have a body
                const noBodyCodes = [204, 205, 304];
                const body = noBodyCodes.includes(status) ? null : (xhr.response || new Blob([]));
                const res = new Response(body, { status, headers });
                resolve(res);
              } catch (e) {
                // If creating with blob fails, retry with empty body
                const status = xhr.status || 0;
                console.debug('xhr response creation failed, retrying:', e, { status });
                try {
                  const noBodyCodes = [204, 205, 304];
                  const body = noBodyCodes.includes(status) ? null : '';
                  const res = new Response(body, { status, headers });
                  resolve(res);
                } catch (e2) {
                  // Last resort: return status 599 with empty body
                  console.debug('xhr response creation failed again:', e2);
                  resolve(new Response(null, { status: 599, headers }));
                }
              }
            }
          };
          xhr.onerror = () => {
            console.debug('xhr network error for', url);
            resolve(new Response(JSON.stringify({ message: 'xhr network error' }), { status: 599, headers: { 'Content-Type': 'application/json' } }));
          };
          xhr.send(init && init.body ? (init.body as any) : null);
        } catch (e) {
          resolve(new Response(JSON.stringify({ message: 'xhr exception' }), { status: 599, headers: { 'Content-Type': 'application/json' } }));
        }
      });

      // In development, try relative URL first to use Vite proxy
      if (!isAbsolute && relUrl) {
        try {
          console.log('apiFetch trying relative URL (proxy)', relUrl);
          let res = await safeCall(relUrl, { ...options, headers });
          if (!res) {
            res = await xhrFetch(relUrl, { ...options, headers });
          }

          if (res && res.status !== 0 && res.status !== 599) {
            console.log('apiFetch relative-url response', relUrl, res.status);
            return res;
          }
        } catch (err) {
          console.log('apiFetch relative-url attempt failed', relUrl, err);
        }
      }

      // Try full API base URL
      try {
        console.log('apiFetch trying full URL', fullUrl, { path, options });
        let res = await safeCall(fullUrl, { ...options, headers });
        if (!res) {
          res = await xhrFetch(fullUrl, { ...options, headers });
        }
        console.log('apiFetch full-url response', fullUrl, res && res.status, res && res.statusText);

        // Global handler for unauthorized responses
        if (res && res.status === 401) {
          console.warn('API returned 401 Unauthorized. Clearing session.');
          try {
            localStorage.setItem('logoutReason', 'session_expired');
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user');
            // Notify system that auth has changed
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new Event('authTokenUpdated'));
            }
          } catch (e) {}
        }

        if (res && res.status !== 0) {
          return res;
        }
      } catch (err: any) {
        console.log('apiFetch full-url attempt failed for', fullUrl, err);
      }

      console.debug('apiFetch network error for', fullUrl);
      return new Response('', { status: 599, headers: {} });
    } catch (fatalErr) {
      console.error('apiFetch fatal error:', fatalErr);
      try {
        return new Response(JSON.stringify({ message: String(fatalErr) }), { status: 599, headers: { 'Content-Type': 'application/json' } });
      } catch (e) {
        throw fatalErr;
      }
    }
  } catch (fatalErr) {
    // As a last resort, ensure we always return a Response object rather than throwing.
    console.error('apiFetch fatal error:', fatalErr);
    try {
      return new Response(JSON.stringify({ message: String(fatalErr) }), { status: 599, headers: { 'Content-Type': 'application/json' } });
    } catch (e) {
      // Unable to create a Response (very unlikely). Re-throw so the caller can see the original problem.
      throw fatalErr;
    }
  }
}

export async function apiFetchWithTimeout(path: string, options: RequestInit = {}, timeoutMs = 15000) {
  // Implement timeout without aborting the fetch signal to avoid AbortError messages from wrapped fetch implementations.
  const timeoutPromise = new Promise<Response>((resolve) => {
    const id = setTimeout(() => {
      resolve(new Response(JSON.stringify({ message: 'timeout' }), { status: 599, headers: { 'Content-Type': 'application/json' } }));
      clearTimeout(id);
    }, timeoutMs);
  });

  try {
    const fetchPromise = apiFetch(path, options);
    const res = await Promise.race([fetchPromise, timeoutPromise]);
    return res as Response;
  } catch (err: any) {
    console.debug('apiFetchWithTimeout network error for', path, err);
    try {
      return new Response(JSON.stringify({ message: err?.message || String(err) }), { status: 599, headers: { 'Content-Type': 'application/json' } });
    } catch (e) {
      return new Response(JSON.stringify({ message: 'network error' }), { status: 599, headers: { 'Content-Type': 'application/json' } });
    }
  }
}
