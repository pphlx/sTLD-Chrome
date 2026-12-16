# Privacy Policy — sTLD Anycast (sTLD Chrome Extension)

_Last updated: December 16, 2026_

## Overview

**sTLD Anycast — Sovereign Web Resolver** (`sTLD-Chrome`) is a local companion extension for the [sTLD Anycast](https://github.com/pphlx/sTLD-Anycast) local daemon.

We do **not** collect, store, sell, transmit, or share any personal data, browsing history, search queries, or telemetry.

## How Permissions Are Used

* **`proxy`**: Registers a local Proxy Auto-Config (PAC) script in the browser so non-ICANN Sovereign Top-Level Domains (e.g., `.pphlx`) route to your local daemon at `127.0.0.1:53535`. Standard websites (`*.com`, `*.org`, etc.) and private network addresses bypass the proxy (`DIRECT`).
* **`http://127.0.0.1/*` (Host Permission)**: Used solely to query `http://127.0.0.1:53535/health` and `http://127.0.0.1:53535/api/verify` on your own machine to show daemon status and ZeroTrustSSL verification results in the extension popup. No remote servers are contacted.
* **`webNavigation` & `tabs`**: Filtered exclusively to search-engine URLs (Google, Bing, DuckDuckGo, Brave Search, Ecosia, Yahoo, Yandex) so that if you type a sovereign domain (like `stld.pphlx`) into the address bar without `https://`, the extension redirects that tab directly to `https://stld.pphlx/`, and lets the popup display the active tab's routing status. Search queries are inspected transiently in local memory and are never logged or transmitted anywhere.

## Remote Servers & Third-Party Analytics

* **Analytics / Tracking**: None.
* **Remote API calls by the extension**: None. All resolution happens through your local `sTLD Anycast` daemon running at `127.0.0.1:53535`.

## Contact & Source Code

Source code is publicly auditable at [https://github.com/pphlx/sTLD-Chrome](https://github.com/pphlx/sTLD-Chrome).  
For privacy or security questions, open an issue in the repository.
