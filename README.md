# sTLD Chrome — Sovereign Web Resolver Extension 🌐🛡️

> **Universal Sovereign Top-Level Domain (sTLD) Companion Extension for Chromium & Yandex Browsers**  
> Local `127.0.0.1:53535` PAC Routing • ZeroTrustSSL Dual-Signature Telemetry • Search-Bar sTLD Redirect

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Release: v1.0.0](https://img.shields.io/badge/Version-v1.0.0-success.svg)](https://github.com/pphlx/sTLD-Chrome/releases)

---

## 1. What Does `sTLD Chrome` Do?

`sTLD Chrome` pairs with the local **[sTLD Anycast](https://github.com/pphlx/sTLD-Anycast)** daemon (`127.0.0.1:53535`) to resolve independent Sovereign Top-Level Domains (e.g., `stld.pphlx`, `store.pphlx`) directly inside Chromium-based browsers:

1. **Universal Sovereign PAC Routing (`chrome.proxy`)**: Routes non-ICANN sovereign namespaces through your local `sTLD Anycast` daemon (`127.0.0.1:53535`) while sending all standard ICANN domains (`*.com`, `*.org`, `*.net`, etc.) and local/private networks `DIRECT`.
2. **Yandex Browser & Secure DNS Support**: Ensures sovereign domains resolve cleanly via inline extension PAC (`pacScript.data`) even in browsers that ignore OS-level WinINet `AutoConfigURL` (such as Yandex Browser) or have Secure DNS enabled.
3. **Omnibox Search Intercept**: When you type `stld.pphlx` without `https://` and the address bar falls back to a search engine (Google, Bing, DuckDuckGo, Brave, Ecosia, Yahoo, or Yandex), the extension redirects straight to `https://stld.pphlx/`.
4. **Live Daemon & ZeroTrustSSL Status Popup**: Shows daemon health (`127.0.0.1:53535`), resolved direct origin IP, `.com` RFC 9460 authority anchor, and Dual-Signature (`key65280`) verification status.

---

## 2. Prerequisites

Install and start the local **sTLD Anycast** daemon (`v1.0.0+`) first so `127.0.0.1:53535` and the ZeroTrustSSL Root CA are active:
👉 **[github.com/pphlx/sTLD-Anycast/releases](https://github.com/pphlx/sTLD-Anycast/releases)**

---

## 3. Installation

### Option A — Chrome Web Store (Recommended)
Install directly with 1 click from the **[Chrome Web Store](https://chromewebstore.google.com/detail/stld-anycast-%E2%80%94-sovereign/pmahioaondgdgcbmnlfhmcjpkienbhmc)** (supported by Google Chrome, Microsoft Edge, Brave, and Yandex Browser).

### Option B — Release ZIP (Manual Sideload)
1. Download `sTLD-Chrome-v1.0.0.zip` from the [GitHub Releases](https://github.com/pphlx/sTLD-Chrome/releases) page and extract it.
2. Open `chrome://extensions/` (or `browser://extensions/` in Yandex, `edge://extensions/` in Edge).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the extracted `sTLD-Chrome` folder.

---

## 4. Permissions & Privacy

| Permission | Purpose |
| :--- | :--- |
| `proxy` | Applies the local PAC rule routing only non-ICANN sTLD hosts to `127.0.0.1:53535`. |
| `webNavigation`, `tabs` | Detects when an address-bar sTLD entry (e.g. `stld.pphlx`) triggers a search engine query and redirects the tab locally to `https://<domain>/`, and reads the active tab's hostname in the popup. |
| `http://127.0.0.1/*` | Queries `/health` and `/api/verify` exclusively on your local daemon (`127.0.0.1:53535`). |

See [PRIVACY.md](PRIVACY.md) for the full privacy policy. Zero browsing history, telemetry, or queries leave your machine.

---

## 5. Build Provenance & Chrome Web Store Release

Tagged releases (`v*`) in this repository are packaged deterministically via GitHub Actions ([`.github/workflows/release.yml`](.github/workflows/release.yml)) with:
* `SHA256SUMS.txt` checksum verification
* GitHub Artifact Build Provenance attestation (`actions/attest-build-provenance`)
* Optional automated upload to the Chrome Web Store Publish API from the exact tagged build artifact

---

## 6. License

Distributed under the **Apache License 2.0**. See [LICENSE](LICENSE).
