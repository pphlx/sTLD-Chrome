/**
 * sTLD Anycast — Sovereign Web Resolver (Manifest V3 Service Worker)
 *
 * Routes all sovereign namespaces (*.pphlx, *.brand, and any non-ICANN sTLD)
 * directly through the local sTLD Anycast daemon on 127.0.0.1:53535.
 *
 * Direct Client-to-Origin Sockets • Zero Cloud Relay Bandwidth ($0.00)
 */

const LOCAL_DAEMON = "127.0.0.1:53535";
const LEGACY_TLDS = [
  "com", "org", "net", "edu", "gov", "mil", "io", "co", "dev", "app", "ai",
  "in", "uk", "de", "fr", "jp", "cn", "ru", "br", "info", "biz", "me", "tv",
  "xyz", "site", "online", "tech"
];
const COMMON_FILE_EXTS = new Set([
  "json", "html", "htm", "css", "js", "ts", "jsx", "tsx", "mjs", "cjs",
  "png", "jpg", "jpeg", "gif", "webp", "svg", "ico", "pdf", "zip", "tar",
  "gz", "rar", "7z", "exe", "msi", "dmg", "pkg", "deb", "rpm", "txt", "md",
  "xml", "yaml", "yml", "toml", "ini", "env", "log", "csv", "sql", "bak",
  "tmp", "php", "py", "rb", "rs", "c", "h", "cpp", "hpp", "java", "class",
  "dll", "so", "dylib", "wasm"
]);

const SEARCH_FILTERS = {
  url: [
    { hostContains: "google.", pathPrefix: "/search" },
    { hostSuffix: "bing.com", pathPrefix: "/search" },
    { hostSuffix: "duckduckgo.com" },
    { hostEquals: "search.brave.com", pathPrefix: "/search" },
    { hostSuffix: "ecosia.org", pathPrefix: "/search" },
    { hostEquals: "search.yahoo.com", pathPrefix: "/search" },
    { hostContains: "yandex.", pathPrefix: "/search" },
    { hostEquals: "ya.ru", pathPrefix: "/search" }
  ]
};

// Generates the universal sovereign PAC script (Zero Whitelist, Strict .com Anchor)
function generatePacScript() {
  return `
    function FindProxyForURL(url, host) {
      if (isPlainHostName(host) ||
          shExpMatch(host, "*.local") || shExpMatch(host, "*.localhost") ||
          shExpMatch(host, "127.*") || shExpMatch(host, "192.168.*") ||
          shExpMatch(host, "10.*") || shExpMatch(host, "172.16.*") ||
          shExpMatch(host, "172.17.*") || shExpMatch(host, "172.18.*") ||
          shExpMatch(host, "172.19.*") || shExpMatch(host, "172.20.*") ||
          shExpMatch(host, "172.21.*") || shExpMatch(host, "172.22.*") ||
          shExpMatch(host, "172.23.*") || shExpMatch(host, "172.24.*") ||
          shExpMatch(host, "172.25.*") || shExpMatch(host, "172.26.*") ||
          shExpMatch(host, "172.27.*") || shExpMatch(host, "172.28.*") ||
          shExpMatch(host, "172.29.*") || shExpMatch(host, "172.30.*") ||
          shExpMatch(host, "172.31.*")) {
        return "DIRECT";
      }

      if (shExpMatch(host, "*.com") || shExpMatch(host, "*.org") || shExpMatch(host, "*.net") ||
          shExpMatch(host, "*.edu") || shExpMatch(host, "*.gov") || shExpMatch(host, "*.mil") ||
          shExpMatch(host, "*.io")  || shExpMatch(host, "*.co")  || shExpMatch(host, "*.dev") ||
          shExpMatch(host, "*.app") || shExpMatch(host, "*.ai")  || shExpMatch(host, "*.in")  ||
          shExpMatch(host, "*.uk")  || shExpMatch(host, "*.de")  || shExpMatch(host, "*.fr")  ||
          shExpMatch(host, "*.jp")  || shExpMatch(host, "*.cn")  || shExpMatch(host, "*.ru")  ||
          shExpMatch(host, "*.br")  || shExpMatch(host, "*.info")|| shExpMatch(host, "*.biz") ||
          shExpMatch(host, "*.me")  || shExpMatch(host, "*.tv")  || shExpMatch(host, "*.xyz") ||
          shExpMatch(host, "*.site")|| shExpMatch(host, "*.online") || shExpMatch(host, "*.tech")) {
        return "DIRECT";
      }

      return "PROXY ${LOCAL_DAEMON}; DIRECT";
    }
  `;
}

// Configures the browser proxy system to route sovereign domains through the local daemon
function applyProxyRules() {
  const config = {
    mode: "pac_script",
    pacScript: {
      data: generatePacScript()
    }
  };

  chrome.proxy.settings.set({ value: config, scope: "regular" }, () => {
    if (chrome.runtime.lastError) {
      console.warn("[sTLD-Anycast] Proxy config error:", chrome.runtime.lastError.message);
      return;
    }
    console.log(`[sTLD-Anycast] Universal Sovereign PAC active via ${LOCAL_DAEMON}`);
  });
}

// Initialize immediately on load, installation, and startup
applyProxyRules();

chrome.runtime.onInstalled.addListener(() => {
  console.log("[sTLD-Anycast] Extension Installed / Updated. Registering sovereign routes...");
  applyProxyRules();
});

chrome.runtime.onStartup.addListener(() => {
  applyProxyRules();
});

/**
 * Check if the local sTLD Anycast daemon is running on 127.0.0.1:53535
 */
async function checkDaemonHealth() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1200);
    const resp = await fetch(`http://${LOCAL_DAEMON}/health`, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (resp.ok) {
      const data = await resp.json();
      return { online: true, ...data };
    }
  } catch (e) {
    // Daemon is offline or not installed
  }
  return { online: false };
}

/**
 * Query local daemon ZeroTrustSSL Dual-Signature & origin verification status
 */
async function verifyDomainWithDaemon(domain) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);
    const resp = await fetch(
      `http://${LOCAL_DAEMON}/api/verify?domain=${encodeURIComponent(domain)}`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);
    const data = await resp.json();
    return { ok: resp.ok, ...data };
  } catch (e) {
    return null;
  }
}

function extractSearchQuery(navUrl) {
  const host = navUrl.hostname.toLowerCase();
  const path = navUrl.pathname;

  if (host.includes("google.") && path === "/search") {
    return navUrl.searchParams.get("q");
  }
  if ((host === "bing.com" || host.endsWith(".bing.com")) && path === "/search") {
    return navUrl.searchParams.get("q");
  }
  if (host === "duckduckgo.com" || host.endsWith(".duckduckgo.com")) {
    return navUrl.searchParams.get("q");
  }
  if (host === "search.brave.com" && path === "/search") {
    return navUrl.searchParams.get("q");
  }
  if ((host === "ecosia.org" || host.endsWith(".ecosia.org")) && path === "/search") {
    return navUrl.searchParams.get("q");
  }
  if (host === "search.yahoo.com" && path.startsWith("/search")) {
    return navUrl.searchParams.get("p");
  }
  if ((host.includes("yandex.") || host === "ya.ru") && path.startsWith("/search")) {
    return navUrl.searchParams.get("text");
  }
  return null;
}

/**
 * Intercept Omnibox searches:
 * If a user types a sovereign domain (e.g. "stld.pphlx") without a scheme and
 * the browser falls back to a search engine, immediately navigate directly to
 * https://<domain>/.
 */
chrome.webNavigation.onBeforeNavigate.addListener((details) => {
  if (details.frameId !== 0) return;

  try {
    const navUrl = new URL(details.url);
    const queryParam = extractSearchQuery(navUrl);
    if (!queryParam) return;

    let cleanQuery = queryParam.trim().toLowerCase();
    cleanQuery = cleanQuery.replace(/^["']|["']$/g, "").replace(/^https?:\/\//, "").replace(/\/+$/, "");

    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(cleanQuery)) {
      const parts = cleanQuery.split(".");
      const tld = parts[parts.length - 1];
      if (/^[a-z]{2,}$/.test(tld) && !LEGACY_TLDS.includes(tld) && !COMMON_FILE_EXTS.has(tld)) {
        console.log(`[sTLD-Anycast] Intercepted search for sovereign domain: ${cleanQuery}`);
        chrome.tabs.update(details.tabId, { url: "https://" + cleanQuery + "/" });
      }
    }
  } catch (e) {
    // Ignore malformed URLs
  }
}, SEARCH_FILTERS);

// Telemetry & diagnostics listener for the popup UI
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "getStatus") {
    checkDaemonHealth().then((daemon) => {
      sendResponse({
        status: daemon.online ? "active" : "daemon_offline",
        daemon: daemon,
        primaryGateway: LOCAL_DAEMON,
        namespaces: "Universal Sovereign (Open to All sTLDs)"
      });
    });
    return true;
  }
  if (message.action === "verifyDomain" && message.domain) {
    verifyDomainWithDaemon(message.domain).then((verify) => {
      sendResponse({ verify });
    });
    return true;
  }
  if (message.action === "refresh") {
    applyProxyRules();
    checkDaemonHealth().then((daemon) => {
      sendResponse({ success: true, daemon: daemon, timestamp: Date.now() });
    });
    return true;
  }
  return false;
});
