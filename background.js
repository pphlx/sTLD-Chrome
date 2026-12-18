/**
 * sTLD Anycast — Sovereign Web Resolver (Manifest V3 Service Worker)
 *
 * Routes true sovereign namespaces (*.pphlx, *.loohive, and any non-ICANN sTLD)
 * through the local sTLD Anycast daemon on 127.0.0.1:53535, while bypassing
 * all official IANA/ICANN TLDs (static 1,435+ list + live daemon sync) DIRECT.
 */

importScripts("icann-tlds.js");

const LOCAL_DAEMON = "127.0.0.1:53535";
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

let dynamicExtraTlds = [];

function isKnownIcannWithExtras(tld) {
  const clean = String(tld || "").toLowerCase();
  if (!clean) return false;
  if (isKnownIcannTld(clean)) return true;
  return dynamicExtraTlds.includes(clean);
}

// Generates the O(1) universal sovereign PAC script using full IANA root TLDs
function generatePacScript() {
  const combinedTlds = dynamicExtraTlds.length > 0
    ? `${ICANN_TLD_LIST} ${dynamicExtraTlds.join(" ")}`
    : ICANN_TLD_LIST;

  return `
    var ICANN_TLD_LIST = ${JSON.stringify(combinedTlds)};
    var ICANN_TLD_SET = Object.create(null);
    (function () {
      var parts = ICANN_TLD_LIST.split(" ");
      for (var i = 0; i < parts.length; i++) {
        if (parts[i]) ICANN_TLD_SET[parts[i]] = 1;
      }
    })();

    function FindProxyForURL(url, host) {
      var h = (host || "").toLowerCase();
      var colonIdx = h.indexOf(":");
      if (colonIdx !== -1) h = h.slice(0, colonIdx);

      if (isPlainHostName(h) ||
          shExpMatch(h, "*.local") || shExpMatch(h, "*.localhost") ||
          shExpMatch(h, "127.*") || shExpMatch(h, "192.168.*") ||
          shExpMatch(h, "10.*") || shExpMatch(h, "172.16.*") ||
          shExpMatch(h, "172.17.*") || shExpMatch(h, "172.18.*") ||
          shExpMatch(h, "172.19.*") || shExpMatch(h, "172.20.*") ||
          shExpMatch(h, "172.21.*") || shExpMatch(h, "172.22.*") ||
          shExpMatch(h, "172.23.*") || shExpMatch(h, "172.24.*") ||
          shExpMatch(h, "172.25.*") || shExpMatch(h, "172.26.*") ||
          shExpMatch(h, "172.27.*") || shExpMatch(h, "172.28.*") ||
          shExpMatch(h, "172.29.*") || shExpMatch(h, "172.30.*") ||
          shExpMatch(h, "172.31.*") ||
          /^[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+$/.test(h)) {
        return "DIRECT";
      }

      var dotIdx = h.lastIndexOf(".");
      if (dotIdx > 0 && dotIdx < h.length - 1) {
        var tld = h.slice(dotIdx + 1);
        if (ICANN_TLD_SET[tld] === 1) {
          return "DIRECT";
        }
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

// Pull any newly delegated ICANN TLDs discovered by the local daemon (no extra host_permissions)
async function syncDynamicTldsFromDaemon() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1200);
    const resp = await fetch(`http://${LOCAL_DAEMON}/api/tlds`, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!resp.ok) return;
    const data = await resp.json();
    if (Array.isArray(data.extraTlds) && data.extraTlds.length > 0) {
      const normalized = data.extraTlds
        .map((t) => String(t || "").trim().toLowerCase())
        .filter((t) => /^[a-z0-9-]+$/.test(t) && !isKnownIcannTld(t))
        .sort();
      if (normalized.join(",") !== dynamicExtraTlds.join(",")) {
        dynamicExtraTlds = normalized;
        applyProxyRules();
      }
    }
  } catch (e) {
    // Daemon offline or older daemon without /api/tlds; static 1,435+ IANA TLDs still active
  }
}

// Initialize immediately on load, installation, and startup
applyProxyRules();
syncDynamicTldsFromDaemon();

chrome.runtime.onInstalled.addListener(() => {
  console.log("[sTLD-Anycast] Extension Installed / Updated. Registering sovereign routes...");
  applyProxyRules();
  syncDynamicTldsFromDaemon();
});

chrome.runtime.onStartup.addListener(() => {
  applyProxyRules();
  syncDynamicTldsFromDaemon();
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
      if (/^[a-z]{2,}$/.test(tld) && !isKnownIcannWithExtras(tld) && !COMMON_FILE_EXTS.has(tld)) {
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
    syncDynamicTldsFromDaemon();
    checkDaemonHealth().then((daemon) => {
      sendResponse({ success: true, daemon: daemon, timestamp: Date.now() });
    });
    return true;
  }
  return false;
});
