"use strict";

const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------
// 表示言語（日本語 / English）
// ---------------------------------------------------------------
const MESSAGES = {
  ja: {
    pageTitle: "Chromebook 疎通確認ツール",
    title: "Chromebook 疎通確認ツール",
    selfHeading: "この端末のアドレス",
    refresh: "再取得",
    pingHeading: "相手端末へ疎通確認",
    targetLabel: "相手のIPアドレス",
    targetPlaceholder: "例: 192.168.1.10",
    portLabel: "ポート",
    countLabel: "回数",
    timeoutLabel: "タイムアウト(ms)",
    intervalLabel: "間隔(ms)",
    start: "PING 開始",
    stop: "停止",
    clear: "ログ消去",
    noteIcmp: "※ ブラウザからはICMP（本来のping）を送信できないため、相手のポートへHTTP/TCP接続を試み、その応答（接続拒否を含む）の有無と往復時間で疎通を判定しています。",
    notePermission: "※ 初回は「ローカルネットワーク上のデバイスへのアクセス」の許可を求められます。「許可」を選んでください。",

    loading: "取得中…",
    unavailable: "取得不可",
    sourceWebRTC: "取得元: WebRTC",
    selfMasked: "ブラウザのプライバシー保護によりIPアドレスが隠されています。",
    selfFailed: "IPアドレスを取得できませんでした。",
    selfHint: "「設定 → ネットワーク → 接続中のWi-Fi」で確認してください。（管理者の方へ: ポリシー WebRtcLocalIpsAllowedUrls にこのページのURLを登録すると表示されます）",

    invalidIp: "IPアドレスの形式が正しくありません（例: 192.168.1.10）",
    invalidPort: "ポート番号は 1〜65535 で指定してください",
    restrictedPort: "ポート {port} はブラウザの制限により使用できません（80 または 443 などを指定してください）",
    publicOnly443: "社内/家庭内以外（グローバル）のIPアドレスは、ポート 443 でのみ確認できます",
    lnaChecking: "ローカルネットワークへのアクセス許可を確認しています…（ダイアログが出たら「許可」を押してください）",
    lnaDenied: "ローカルネットワークへのアクセスがブロックされています。アドレスバー左のアイコン →「サイトの設定」で「ローカル ネットワーク アクセス」を「許可」に変更してから再実行してください。",
    lnaPrompt: "ローカルネットワークへのアクセスがまだ許可されていません。表示されたダイアログで「許可」を押すか、アドレスバー左のアイコン →「サイトの設定」で「ローカル ネットワーク アクセス」を「許可」にしてから再実行してください。",
    lnaUnknown: "（注意: アクセス許可の状態を確認できないため、結果が不正確な場合があります）",

    logStart: "[{time}] PING {host} (TCP {port}) 回数={count} タイムアウト={timeout}ms",
    logReply: "{host} から応答: seq={seq} 時間={rtt}ms（{detail}）",
    detailHttp: "HTTP応答",
    detailRefused: "接続拒否",
    logTimeout: "seq={seq} 要求がタイムアウトしました（{timeout}ms）",
    logUnreach: "seq={seq} 宛先に到達できません（{rtt}ms）",
    logStatsHead: "--- {host} の統計 ---",
    logStats: "送信={sent} 受信={recv} 損失={lost} ({loss}% 損失)",
    logRtt: "往復時間 最小={min}ms 最大={max}ms 平均={avg}ms",

    verdictStopped: "停止しました",
    verdictOk: "疎通OK：{host} から応答がありました（{recv}/{sent}）",
    verdictPartial: "一部応答なし：{host}（{recv}/{sent}、損失 {loss}%）",
    verdictNg: "疎通NG：{host} から応答がありません（0/{sent}）",
  },
  en: {
    pageTitle: "Chromebook Connectivity Checker",
    title: "Chromebook Connectivity Checker",
    selfHeading: "This device's address",
    refresh: "Refresh",
    pingHeading: "Check connectivity to another device",
    targetLabel: "Target IP address",
    targetPlaceholder: "e.g. 192.168.1.10",
    portLabel: "Port",
    countLabel: "Count",
    timeoutLabel: "Timeout (ms)",
    intervalLabel: "Interval (ms)",
    start: "Start PING",
    stop: "Stop",
    clear: "Clear log",
    noteIcmp: "* Browsers cannot send ICMP (a real ping). This tool tries an HTTP/TCP connection to a port on the target and judges connectivity from whether it responds (a refused connection counts) and the round-trip time.",
    notePermission: "* The first time, Chrome asks for permission to access devices on your local network. Choose \"Allow\".",

    loading: "Loading…",
    unavailable: "Unavailable",
    sourceWebRTC: "Source: WebRTC",
    selfMasked: "The browser hides the IP address for privacy. ",
    selfFailed: "Could not get the IP address. ",
    selfHint: "Check it under Settings → Network → your connected Wi-Fi. (Administrators: add this page's URL to the WebRtcLocalIpsAllowedUrls policy to show it here.)",

    invalidIp: "Invalid IP address format (e.g. 192.168.1.10)",
    invalidPort: "Port must be between 1 and 65535",
    restrictedPort: "Port {port} is blocked by the browser. Use another port, such as 80 or 443.",
    publicOnly443: "Public (global) IP addresses can only be checked on port 443",
    lnaChecking: "Checking permission to access the local network… (choose \"Allow\" if a dialog appears)",
    lnaDenied: "Local network access is blocked. Click the icon at the left of the address bar → Site settings, set \"Local network access\" to Allow, then try again.",
    lnaPrompt: "Local network access has not been allowed yet. Choose \"Allow\" in the dialog, or click the icon at the left of the address bar → Site settings and set \"Local network access\" to Allow, then try again.",
    lnaUnknown: "(Note: the permission state could not be checked, so results may be inaccurate)",

    logStart: "[{time}] PING {host} (TCP {port}) count={count} timeout={timeout}ms",
    logReply: "Reply from {host}: seq={seq} time={rtt}ms ({detail})",
    detailHttp: "HTTP response",
    detailRefused: "connection refused",
    logTimeout: "seq={seq} Request timed out ({timeout}ms)",
    logUnreach: "seq={seq} Destination unreachable ({rtt}ms)",
    logStatsHead: "--- {host} statistics ---",
    logStats: "sent={sent} received={recv} lost={lost} ({loss}% loss)",
    logRtt: "round-trip min={min}ms max={max}ms avg={avg}ms",

    verdictStopped: "Stopped",
    verdictOk: "Reachable: {host} replied ({recv}/{sent})",
    verdictPartial: "Partial loss: {host} ({recv}/{sent}, {loss}% loss)",
    verdictNg: "Unreachable: no reply from {host} (0/{sent})",
  },
};

let lang = (() => {
  try {
    const saved = localStorage.getItem("lang");
    if (saved === "ja" || saved === "en") return saved;
  } catch (_) {}
  return (navigator.language || "").toLowerCase().startsWith("ja") ? "ja" : "en";
})();

function t(key, params = {}) {
  const s = (MESSAGES[lang] && MESSAGES[lang][key]) || MESSAGES.ja[key] || key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in params ? params[k] : `{${k}}`));
}

function applyLanguage() {
  document.documentElement.lang = lang;
  document.title = t("pageTitle");
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
  renderSelf();
  renderVerdict();
}

function setLanguage(next) {
  lang = next;
  try { localStorage.setItem("lang", next); } catch (_) {}
  applyLanguage();
}

// ---------------------------------------------------------------
// 自端末のアドレス取得（WebRTC の ICE 候補から）
//   通常の Chrome では IP は mDNS 名（xxxx.local）で隠されるため取得できない。
//   管理コンソールのポリシー WebRtcLocalIpsAllowedUrls にこのサイトの URL を
//   登録すると、実際の IP アドレスが取得できるようになる。
// ---------------------------------------------------------------
let selfState = { loading: true, v4: [], v6: [], masked: false };

function renderSelf() {
  const s = selfState;
  if (s.loading) {
    $("selfIpv4").textContent = t("loading");
    $("selfIpv6").textContent = "-";
    $("selfNote").textContent = "";
  } else if (s.v4.length || s.v6.length) {
    $("selfIpv4").textContent = s.v4.join(", ") || t("unavailable");
    $("selfIpv6").textContent = s.v6.join(", ") || "-";
    $("selfNote").textContent = t("sourceWebRTC");
  } else {
    $("selfIpv4").textContent = t("unavailable");
    $("selfIpv6").textContent = "-";
    $("selfNote").textContent = (s.masked ? t("selfMasked") : t("selfFailed")) + t("selfHint");
  }
}

async function loadSelfAddress() {
  selfState = { loading: true, v4: [], v6: [], masked: false };
  renderSelf();

  let ips = [];
  let masked = false;
  try {
    const r = await getIpsViaWebRTC();
    ips = r.ips;
    masked = r.masked;
  } catch (_) { /* WebRTC 不可 */ }

  selfState = {
    loading: false,
    v4: ips.filter((ip) => /^\d+\.\d+\.\d+\.\d+$/.test(ip)),
    v6: ips.filter((ip) => ip.includes(":")),
    masked,
  };
  renderSelf();
}

function getIpsViaWebRTC(waitMs = 2000) {
  return new Promise((resolve, reject) => {
    if (typeof RTCPeerConnection === "undefined") return reject(new Error("no WebRTC"));
    const found = new Set();
    let masked = false;
    let done = false;
    const pc = new RTCPeerConnection({ iceServers: [] });
    const finish = () => {
      if (done) return;
      done = true;
      try { pc.close(); } catch (_) {}
      resolve({ ips: [...found], masked });
    };
    pc.createDataChannel("x");
    pc.onicecandidate = (ev) => {
      if (!ev.candidate) return finish();
      const addr = ev.candidate.candidate.split(" ")[4];
      if (!addr) return;
      if (addr.endsWith(".local")) masked = true;
      else found.add(addr);
    };
    pc.createOffer().then((o) => pc.setLocalDescription(o)).catch(reject);
    setTimeout(finish, waitMs);
  });
}

// ---------------------------------------------------------------
// ローカルネットワークアクセス（LNA）許可の確認
//   Chrome 142 以降、公開サイトから社内/家庭内の IP へ通信するには利用者の許可が必要。
//   拒否された状態だとリクエストは即エラーになり「接続拒否＝応答あり」と誤判定するため、
//   事前に状態を確認する。
// ---------------------------------------------------------------
async function getLnaState() {
  if (!navigator.permissions || !navigator.permissions.query) return "unknown";
  for (const name of ["local-network", "local-network-access"]) {
    try {
      const st = await navigator.permissions.query({ name });
      return st.state; // "granted" | "denied" | "prompt"
    } catch (_) { /* この名前は未対応 */ }
  }
  return "unknown";
}

// ---------------------------------------------------------------
// 疎通確認（HTTP/TCP ping）
// ---------------------------------------------------------------

// Chrome が接続を拒否するポート（即エラーになり誤判定するため使用不可にする）
const RESTRICTED_PORTS = new Set([
  1, 7, 9, 11, 13, 15, 17, 19, 20, 21, 22, 23, 25, 37, 42, 43, 53, 69, 77, 79, 87, 95,
  101, 102, 103, 104, 109, 110, 111, 113, 115, 117, 119, 123, 135, 137, 139, 143, 161,
  179, 389, 427, 465, 512, 513, 514, 515, 526, 530, 531, 532, 540, 548, 554, 556, 563,
  587, 601, 636, 989, 990, 993, 995, 1719, 1720, 1723, 2049, 3659, 4045, 4190, 5060,
  5061, 6000, 6566, 6665, 6666, 6667, 6668, 6669, 6679, 6697, 10080,
]);

// これより速くエラーになった場合は「相手が接続を拒否した＝ホストは生きている」と推定する。
// 同一セグメントで相手が不在の場合、ARP 解決失敗によるエラーは通常約3秒かかる。
const QUICK_ERROR_MS = 1500;

let running = false;
let currentAbort = null;
let verdictState = null; // { kind, key, params } 言語切り替え時に再表示するため保持

function isValidIPv4(s) {
  const m = s.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  return !!m && m.slice(1).every((x) => Number(x) <= 255 && String(Number(x)) === x);
}

function isPrivateIPv4(s) {
  const [a, b] = s.split(".").map(Number);
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
         (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127);
}

function log(line) {
  const el = $("log");
  el.textContent += line + "\n";
  el.scrollTop = el.scrollHeight;
}

function setVerdict(kind, key, params) {
  verdictState = kind ? { kind, key, params } : null;
  renderVerdict();
}

function renderVerdict() {
  const v = $("verdict");
  if (!verdictState) { v.hidden = true; return; }
  v.hidden = false;
  v.className = "verdict " + verdictState.kind;
  v.textContent = t(verdictState.key, verdictState.params);
}

function sleep(ms, signal) {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => { clearTimeout(timer); resolve(); }, { once: true });
  });
}

function buildUrl(host, port) {
  const scheme = port === 443 ? "https" : "http";
  return `${scheme}://${host}:${port}/?_=${Date.now()}${Math.random().toString(36).slice(2)}`;
}

function fetchOpts(host, signal) {
  // 注意: no-cors では redirect: "manual" を指定しないこと（通信前に即エラーになり、許可ダイアログも出ない）
  const o = { mode: "no-cors", cache: "no-store", credentials: "omit", signal };
  // ローカル宛てであることを明示（混在コンテンツ制限の対象外にし、許可ダイアログを出すため）
  if (isPrivateIPv4(host)) o.targetAddressSpace = "local";
  return o;
}

/**
 * 1回分の試行。戻り値:
 *  { status: "reply", rtt, detailKey }  ホストから応答あり（HTTP応答 または 接続拒否と推定）
 *  { status: "unreach", rtt }           到達不能エラー
 *  { status: "timeout", rtt }           タイムアウト（応答なし）
 *  { status: "stopped" }                ユーザー停止
 */
async function probe(host, port, timeoutMs, stopSignal, sawFailure) {
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, timeoutMs);
  const onStop = () => ctrl.abort();
  stopSignal.addEventListener("abort", onStop, { once: true });

  const t0 = performance.now();
  try {
    await fetch(buildUrl(host, port), fetchOpts(host, ctrl.signal));
    return { status: "reply", rtt: performance.now() - t0, detailKey: "detailHttp" };
  } catch (_) {
    const rtt = performance.now() - t0;
    if (timedOut) return { status: "timeout", rtt };
    if (stopSignal.aborted) return { status: "stopped" };
    // 同じ実行の中で既に応答なしがあった場合、OS が到達不能を記憶して即エラーを返すことがあるため
    // 速いエラーでも「応答あり」とはみなさない
    if (rtt < QUICK_ERROR_MS && !sawFailure) return { status: "reply", rtt, detailKey: "detailRefused" };
    return { status: "unreach", rtt };
  } finally {
    clearTimeout(timer);
    stopSignal.removeEventListener("abort", onStop);
  }
}

// 許可ダイアログを先に出しておく（ダイアログ表示中の時間が応答時間に含まれないように）
async function ensureLnaPermission(host, port) {
  if (!isPrivateIPv4(host)) return "not-required";
  let state = await getLnaState();
  if (state === "prompt") {
    log(t("lnaChecking"));
    try { await fetch(buildUrl(host, port), fetchOpts(host)); } catch (_) {}
    state = await getLnaState();
  }
  return state;
}

async function runPing(ev) {
  ev.preventDefault();
  if (running) return;

  const host = $("target").value.trim();
  const port = Number($("port").value);
  const count = Math.min(Math.max(Number($("count").value) || 4, 1), 100);
  const timeoutMs = Math.min(Math.max(Number($("timeout").value) || 2000, 200), 30000);
  const intervalMs = Math.min(Math.max(Number($("interval").value) || 0, 0), 10000);

  if (!isValidIPv4(host)) return setVerdict("warn", "invalidIp");
  if (!Number.isInteger(port) || port < 1 || port > 65535) return setVerdict("warn", "invalidPort");
  if (RESTRICTED_PORTS.has(port)) return setVerdict("warn", "restrictedPort", { port });
  // 公開IPへの http 通信は https ページから混在コンテンツとして即ブロックされ誤判定になるため、443 のみ許可
  if (!isPrivateIPv4(host) && port !== 443 && location.protocol === "https:") {
    return setVerdict("warn", "publicOnly443");
  }

  running = true;
  currentAbort = new AbortController();
  $("start").disabled = true;
  $("stop").disabled = false;
  setVerdict(null);

  try {
    const lna = await ensureLnaPermission(host, port);
    // 許可されていない状態で測ると、ブラウザ側で即ブロックされたエラーを「接続拒否＝応答あり」と誤判定するため中止する
    if (lna === "denied") return setVerdict("ng", "lnaDenied");
    if (lna === "prompt") return setVerdict("warn", "lnaPrompt");

    const time = new Date().toLocaleTimeString(lang === "ja" ? "ja-JP" : "en-US");
    log(t("logStart", { time, host, port, count, timeout: timeoutMs }));
    if (lna === "unknown") log(t("lnaUnknown"));

    const rtts = [];
    let sent = 0;
    let sawFailure = false;
    for (let i = 1; i <= count; i++) {
      const r = await probe(host, port, timeoutMs, currentAbort.signal, sawFailure);
      if (r.status === "stopped") break;
      sent++;
      if (r.status === "reply") {
        rtts.push(r.rtt);
        log(t("logReply", { host, seq: i, rtt: r.rtt.toFixed(1), detail: t(r.detailKey) }));
      } else if (r.status === "timeout") {
        sawFailure = true;
        log(t("logTimeout", { seq: i, timeout: timeoutMs }));
      } else {
        sawFailure = true;
        log(t("logUnreach", { seq: i, rtt: r.rtt.toFixed(0) }));
      }
      if (i < count) await sleep(intervalMs, currentAbort.signal);
      if (currentAbort.signal.aborted) break;
    }

    const recv = rtts.length;
    const loss = sent ? Math.round(((sent - recv) / sent) * 100) : 0;
    log(t("logStatsHead", { host }));
    log(t("logStats", { sent, recv, lost: sent - recv, loss }));
    if (recv) {
      const min = Math.min(...rtts), max = Math.max(...rtts);
      const avg = rtts.reduce((a, b) => a + b, 0) / recv;
      log(t("logRtt", { min: min.toFixed(1), max: max.toFixed(1), avg: avg.toFixed(1) }));
    }
    log("");

    if (sent === 0) setVerdict("warn", "verdictStopped");
    else if (recv === sent) setVerdict("ok", "verdictOk", { host, recv, sent });
    else if (recv > 0) setVerdict("warn", "verdictPartial", { host, recv, sent, loss });
    else setVerdict("ng", "verdictNg", { host, sent });
  } finally {
    running = false;
    currentAbort = null;
    $("start").disabled = false;
    $("stop").disabled = true;
  }
}

// ---------------------------------------------------------------
// 画面イベント
// ---------------------------------------------------------------
$("pingForm").addEventListener("submit", runPing);
$("stop").addEventListener("click", () => currentAbort && currentAbort.abort());
$("clear").addEventListener("click", () => { $("log").textContent = ""; setVerdict(null); });
$("refreshSelf").addEventListener("click", loadSelfAddress);
document.querySelectorAll(".lang button").forEach((b) => b.addEventListener("click", () => setLanguage(b.dataset.lang)));

applyLanguage();
loadSelfAddress();
