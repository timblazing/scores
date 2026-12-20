// ESPN client shared with the iOS app (../../shared/espn.ts). Endpoint reference:
// https://github.com/pseudo-r/Public-ESPN-API
// On the website, site.api.espn.com requests go through the Worker's edge cache
// (/api/espn/site/*, see worker/index.ts) and fall back to ESPN if the proxy fails.
// site.web.api.espn.com (athletes, search) blocks Cloudflare, so it's always direct.
// Every endpoint used here sends `Access-Control-Allow-Origin: *`.
import { setEspnFetch } from '../../shared/espn'

export * from '../../shared/espn'

setEspnFetch(async (url, signal) => {
  const u = new URL(url)
  if (u.host === 'site.api.espn.com') {
    try {
      const res = await fetch(`/api/espn/site${u.pathname}${u.search}`, { signal })
      if (res.ok || res.status === 404) return res
    } catch (e) {
      if (signal?.aborted) throw e
    }
  }
  return fetch(url, { signal })
})
