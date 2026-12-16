document.addEventListener("DOMContentLoaded", () => {
  const globalPill = document.getElementById("global-status-pill");
  const globalLabel = document.getElementById("global-label");

  const daemonOnlineSection = document.getElementById("daemon-online-section");
  const daemonOfflineSection = document.getElementById("daemon-offline-section");

  const hostDisplay = document.getElementById("host-display");
  const tabIp = document.getElementById("tab-ip");
  const tabAnchor = document.getElementById("tab-anchor");
  const tabBandwidth = document.getElementById("tab-bandwidth");
  const tabDaemon = document.getElementById("tab-daemon");
  const tabBadge = document.getElementById("tab-badge");
  const tabCard = document.getElementById("tab-card");

  const refreshBtn = document.getElementById("refresh-btn");
  const refreshLabel = document.getElementById("refresh-label");
  const copyBtn = document.getElementById("copy-btn");
  const copyLabel = document.getElementById("copy-label");

  const LEGACY_TLDS = [
    "com", "org", "net", "edu", "gov", "mil", "io", "co", "dev", "app", "ai",
    "in", "uk", "de", "fr", "jp", "cn", "ru", "br", "info", "biz", "me", "tv",
    "xyz", "site", "online", "tech"
  ];

  chrome.runtime.sendMessage({ action: "getStatus" }, (response) => {
    const isDaemonOnline = response && response.daemon && response.daemon.online;

    if (isDaemonOnline) {
      globalPill.className = "status-pill";
      globalLabel.textContent = "DAEMON ACTIVE";
      daemonOnlineSection.style.display = "block";
      daemonOfflineSection.style.display = "none";

      inspectActiveTab();
    } else {
      globalPill.className = "status-pill offline";
      globalLabel.textContent = "DAEMON OFFLINE";
      daemonOnlineSection.style.display = "none";
      daemonOfflineSection.style.display = "block";
    }
  });

  function inspectActiveTab() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || !tabs[0] || !tabs[0].url) {
        showInactive();
        return;
      }

      try {
        const url = new URL(tabs[0].url);
        const host = url.hostname.toLowerCase();

        if (!host || (url.protocol !== "http:" && url.protocol !== "https:")) {
          hostDisplay.textContent = "Browser Internal Page";
          tabIp.textContent = "Localhost";
          tabAnchor.textContent = "Internal";
          tabBandwidth.textContent = "$0.00";
          tabDaemon.textContent = "127.0.0.1:53535";
          tabBadge.textContent = "SYSTEM";
          tabCard.className = "card";
          return;
        }

        const parts = host.split(".");
        const tld = parts.length > 1 ? parts[parts.length - 1] : "";
        const isSovereign = parts.length > 1 && !LEGACY_TLDS.includes(tld);

        if (isSovereign) {
          hostDisplay.textContent = host;
          tabIp.textContent = "Direct P2P Sockets";
          tabAnchor.textContent = `${host}.com (Strict Anchor)`;
          tabBandwidth.textContent = "$0.00 (Zero Relay Cost)";
          tabDaemon.textContent = "127.0.0.1:53535 (Auto-Start)";
          tabBadge.textContent = "SOVEREIGN ROUTE";
          tabCard.className = "card sovereign-card";

          chrome.runtime.sendMessage({ action: "verifyDomain", domain: host }, (res) => {
            if (chrome.runtime.lastError || !res || !res.verify) return;
            const v = res.verify;
            if (v.originIp) {
              tabIp.textContent = v.originIp;
            }
            if (v.allowed && v.dualSigned) {
              tabBadge.textContent = "ZTSSL DUAL-SIGNED";
            } else if (v.allowed === false) {
              tabBadge.textContent = "ZTSSL BLOCKED";
            }
          });
        } else {
          hostDisplay.textContent = host;
          tabIp.textContent = "ICANN Direct";
          tabAnchor.textContent = "Global Root DNS";
          tabBandwidth.textContent = "Bypassed";
          tabDaemon.textContent = "127.0.0.1:53535 (Standby)";
          tabBadge.textContent = "PUBLIC WEB";
          tabCard.className = "card";
        }
      } catch (e) {
        showInactive();
      }
    });
  }

  function showInactive() {
    hostDisplay.textContent = "No Active Tab";
    tabIp.textContent = "—";
    tabAnchor.textContent = "—";
    tabBandwidth.textContent = "—";
    tabDaemon.textContent = "127.0.0.1:53535";
    tabBadge.textContent = "IDLE";
    tabCard.className = "card";
  }

  refreshBtn.addEventListener("click", () => {
    refreshLabel.textContent = "Syncing...";
    chrome.runtime.sendMessage({ action: "refresh" }, () => {
      setTimeout(() => {
        refreshBtn.classList.add("success");
        refreshLabel.textContent = "✓ Routes Re-Synced";
        setTimeout(() => {
          refreshBtn.classList.remove("success");
          refreshLabel.textContent = "🔄 Re-Sync Routing";
          window.location.reload();
        }, 1200);
      }, 300);
    });
  });

  copyBtn.addEventListener("click", () => {
    chrome.runtime.sendMessage({ action: "getStatus" }, (res) => {
      const extVersion = chrome.runtime.getManifest().version;
      const daemonVersion = res && res.daemon && res.daemon.version ? `v${res.daemon.version}` : "—";
      const summary = `sTLD Anycast Diagnostic Summary
------------------------------------
Extension:       v${extVersion}
Daemon Status:   ${res && res.daemon && res.daemon.online ? `ONLINE (${daemonVersion} on 127.0.0.1:53535)` : "OFFLINE"}
Local Gateway:   127.0.0.1:53535
Namespaces:      ${res && res.namespaces ? (Array.isArray(res.namespaces) ? res.namespaces.join(", ") : res.namespaces) : "Universal Sovereign (Open to All sTLDs)"}
Authority:       Strict .com Anchor (RFC 9460 HTTPS key65280)
Relay Bandwidth: $0.00 (Zero Cloud Relay)
Root CA:         ZeroTrustSSL Stateless Root CA (G2)
Timestamp:       ${new Date().toISOString()}`;

      navigator.clipboard.writeText(summary).then(() => {
        copyBtn.classList.add("success");
        copyLabel.textContent = "✓ Copied Status!";
        setTimeout(() => {
          copyBtn.classList.remove("success");
          copyLabel.textContent = "📋 Copy Status";
        }, 2000);
      });
    });
  });
});
