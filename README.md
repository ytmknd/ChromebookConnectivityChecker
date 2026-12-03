# Chromebook Connectivity Checker

A connectivity checker for Chromebooks that runs in the browser. Just open the page; nothing to install. It can be hosted on GitHub Pages.

- Shows this device's IP address.
- Enter another device's IP address to run a ping-style connectivity check, with response times, packet loss and a pass/fail verdict.

**▶ Open the tool: https://ytmknd.github.io/ChromebookConnectivityChecker/**

## Publishing on GitHub Pages

1. Create a new repository on GitHub (e.g. `chromebook-ping`).
2. Put `index.html`, `app.js`, `style.css` and `.nojekyll` in the root of the repository and push.
3. Open **Settings → Pages**, choose **Source: Deploy from a branch**, select the `main` branch and `/ (root)`, and save.
4. After a few minutes the tool is available at `https://<username>.github.io/<repository>/`.

## Usage

1. Open the page. This device's IP address is shown at the top (see the conditions below).
2. Enter the target IP address and press **Start PING**.
3. The first time, Chrome asks for permission to **access devices on your local network**. Choose **Allow**, then press Start again.

## How it works (important)

Browsers **cannot send ICMP** (a real ping). Instead, this tool tries an HTTP/TCP connection to a port on the target (80 by default) and judges the result as follows:

| Result | Verdict |
|---|---|
| An HTTP response arrives | Reply |
| An error within 1.5 seconds (treated as connection refused) | Reply |
| An error after 1.5 seconds or more | Unreachable |
| No reaction before the timeout | No reply |

- A device with no open ports usually refuses the connection immediately, so it still counts as reachable.
- If the target's firewall silently drops packets (as Windows does by default), the result is "no reply", the same as with an ICMP ping.
- **No measurement is taken until local network access is allowed.** Otherwise errors caused by the browser blocking the request would be misread as replies.
- Public (global) IP addresses can only be checked on port 443, because an HTTPS page cannot make plain HTTP requests to them.
- Ports that Chrome restricts (21, 22, 23, 25 and others) cannot be used.

## About showing this device's IP address

For privacy, Chrome normally hides the device's IP address from web pages, so the tool shows "Unavailable".
On managed Chromebooks, add this page's URL (e.g. `https://<username>.github.io`) to the **`WebRtcLocalIpsAllowedUrls`** policy in the Google Admin console ("URLs for which local IPs are exposed in WebRTC ICE candidates") and the address will be shown.

## For administrators: skipping the permission prompt

Chrome has an enterprise policy that grants local network access to specific sites in advance. To find its exact name, search the Admin console for "Local Network Access".
Add this page's URL to it and students and staff will not see the permission prompt.

## Files

| Path | Contents |
|---|---|
| `index.html` / `app.js` / `style.css` | Web version (the part published on GitHub Pages) |
| `.nojekyll` | Turns off Jekyll processing on GitHub Pages |
| `extension/` | Chrome extension version. When force-installed from the Admin console, it reads this device's IP address reliably through `chrome.enterprise.networkingAttributes` and judges results from Chrome's network error codes. To load it for testing, open `chrome://extensions` → **Load unpacked** and select this folder. |

## When you need a real ICMP ping

If the Chromebook has the Linux development environment (Crostini), run `ping 192.168.x.x` in its terminal.

## Language

The interface is available in Japanese and English. Use the **日本語 / English** buttons at the top right to switch.
By default it follows the browser's language (Japanese if the browser is set to Japanese, otherwise English), and the choice is remembered on the device.
The Chrome extension version in `extension/` is Japanese only.
