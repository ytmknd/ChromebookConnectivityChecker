"use strict";

// ---------------------------------------------------------------
// 自端末のアドレス取得
// ---------------------------------------------------------------
const $ = (id) => document.getElementById(id);

async function loadSelfAddress() {
  $("selfIpv4").textContent = "取得中…";
  $("selfIpv6").textContent = "-";
  $("selfMac").textContent = "-";
  $("selfNote").textContent = "";

  // 1) 管理対象 ChromeOS + ポリシーで強制インストールされている場合に使える API
  const na = globalThis.chrome && chrome.enterprise && chrome.enterprise.networkingAttributes;
  if (na && typeof na.getNetworkDetails === "function") {
    try {
      const d = await na.getNetworkDetails();
      $("selfIpv4").textContent = d.ipv4 || "（未設定）";
      $("selfIpv6").textContent = d.ipv6 || "（未設定）";
      $("selfMac").textContent = d.macAddress || "-";
      $("selfNote").textContent = "取得元: ChromeOS 管理 API（既定のネットワーク）";
      return;
    } catch (e) {
      $("selfNote").textContent =
        "ChromeOS 管理 API での取得に失敗: " + (e && e.message ? e.message : e) +
        "（管理対象ユーザー/ネットワーク接続を確認してください）";
    }
  }

  // 2) フォールバック: WebRTC の ICE 候補から推定（多くの環境では mDNS で隠されて取得できない）
  const ips = await getIpsViaWebRTC().catch(() => []);
  const v4 = ips.filter((ip) => /^\d+\.\d+\.\d+\.\d+$/.test(ip));
  const v6 = ips.filter((ip) => ip.includes(":"));
  if (v4.length || v6.length) {
    $("selfIpv4").textContent = v4.join(", ") || "（取得不可）";
    $("selfIpv6").textContent = v6.join(", ") || "-";
    appendNote("取得元: WebRTC（参考値）");
  } else {
    $("selfIpv4").textContent = "取得不可";
    appendNote(
      "この環境ではブラウザから自端末のIPを取得できません。" +
      "管理コンソールから拡張機能を強制インストールすると表示されます。" +
      "当面は「設定 → ネットワーク → 接続中のWi-Fi」でIPアドレスを確認してください。"
    );
  }
}

function appendNote(text) {
  const n = $("selfNote");
  n.textContent = n.textContent ? n.textContent + " / " + text : text;
}

function getIpsViaWebRTC(waitMs = 1500) {
  return new Promise((resolve, reject) => {
    if (typeof RTCPeerConnection === "undefined") return reject(new Error("no WebRTC"));
    const found = new Set();
    const pc = new RTCPeerConnection({ iceServers: [] });
    const finish = () => { try { pc.close(); } catch (_) {} resolve([...found]); };
    pc.createDataChannel("x");
    pc.onicecandidate = (ev) => {
      if (!ev.candidate) return finish();
      const parts = ev.candidate.candidate.split(" ");
      const addr = parts[4];
      if (addr && !addr.endsWith(".local")) found.add(addr);
    };
    pc.createOffer().then((o) => pc.setLocalDescription(o)).catch(reject);
    setTimeout(finish, waitMs);
  });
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

// これより速くエラーになった場合は「相手が接続を拒否した＝ホストは生きている」とみなす。
// 同一セグメントで相手が不在の場合、ARP 解決失敗によるエラーは通常約3秒かかる。
const QUICK_ERROR_MS = 1500;

let running = false;
let currentAbort = null;

// webRequest で Chrome 内部のエラーコード（net::ERR_xxx）を取得し、判定精度を上げる。
// 取得できない環境では経過時間による推定にフォールバックする。
const netErrors = new Map(); // url -> "net::ERR_..."
if (globalThis.chrome && chrome.webRequest && chrome.webRequest.onErrorOccurred) {
  try {
    chrome.webRequest.onErrorOccurred.addListener(
      (d) => { netErrors.set(d.url, d.error); },
      { urls: ["http://*/*", "https://*/*"] }
    );
  } catch (_) { /* 使えない場合は推定のみ */ }
}

// エラーコードから判定。null = コード未取得（時間で推定）
function classifyNetError(code) {
  if (!code) return null;
  if (/BLOCKED_BY|ACCESS_DENIED|UNSAFE_PORT|ABORTED/.test(code)) {
    return "blocked"; // ブラウザ/管理ポリシーで送信自体が止められた（相手の状態は不明）
  }
  if (/CONNECTION_REFUSED|CONNECTION_RESET|CONNECTION_CLOSED|EMPTY_RESPONSE|SSL|CERT|INVALID_HTTP_RESPONSE|HTTP2|QUIC/.test(code)) {
    return "reply"; // 相手のTCPが応答している
  }
  if (/ADDRESS_UNREACHABLE|CONNECTION_TIMED_OUT|TIMED_OUT|NAME_NOT_RESOLVED|INTERNET_DISCONNECTED|NETWORK_CHANGED|ADDRESS_INVALID|CONNECTION_FAILED/.test(code)) {
    return "unreach";
  }
  return "unknown";
}

function isValidIPv4(s) {
  const m = s.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  return !!m && m.slice(1).every((x) => Number(x) <= 255 && String(Number(x)) === x);
}

function log(line) {
  const el = $("log");
  el.textContent += line + "\n";
  el.scrollTop = el.scrollHeight;
}

function setVerdict(kind, text) {
  const v = $("verdict");
  v.hidden = false;
  v.className = "verdict " + kind;
  v.textContent = text;
}

function sleep(ms, signal) {
  return new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => { clearTimeout(t); resolve(); }, { once: true });
  });
}

/**
 * 1回分の試行。戻り値:
 *  { status: "reply", rtt, detail }  ホストから応答あり（HTTP応答 または 接続拒否）
 *  { status: "unreach", rtt }        到達不能エラー
 *  { status: "timeout", rtt }        タイムアウト（応答なし）
 *  { status: "stopped" }             ユーザー停止
 */
async function probe(host, port, timeoutMs, stopSignal) {
  const scheme = port === 443 ? "https" : "http";
  // 既定ポート(:80/:443)は正規化で消えるため、webRequest の URL と一致するよう正規化しておく
  const url = new URL(`${scheme}://${host}:${port}/?_=${Date.now()}${Math.random().toString(36).slice(2)}`).href;
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, timeoutMs);
  const onStop = () => ctrl.abort();
  stopSignal.addEventListener("abort", onStop, { once: true });

  const t0 = performance.now();
  try {
    // no-cors では redirect: "manual" を指定しないこと（通信前に即エラーになる）
    await fetch(url, { mode: "no-cors", cache: "no-store", credentials: "omit", signal: ctrl.signal });
    return { status: "reply", rtt: performance.now() - t0, detail: "HTTP応答" };
  } catch (e) {
    const rtt = performance.now() - t0;
    if (timedOut) return { status: "timeout", rtt };
    if (stopSignal.aborted) return { status: "stopped" };
    // webRequest のイベントが届くのを少し待つ
    await new Promise((r) => setTimeout(r, 30));
    const code = netErrors.get(url);
    netErrors.delete(url);
    const cls = classifyNetError(code);
    const tag = code ? code.replace("net::", "") : "";
    if (cls === "reply") return { status: "reply", rtt, detail: tag };
    if (cls === "unreach") return { status: "unreach", rtt, detail: tag };
    if (cls === "blocked") return { status: "blocked", rtt, detail: tag };
    if (cls === "unknown") return { status: "unreach", rtt, detail: tag + "・判定不能" };
    // エラーコードが取れなかった場合のみ、経過時間で推定
    if (rtt < QUICK_ERROR_MS) return { status: "reply", rtt, detail: "接続拒否と推定", estimated: true };
    return { status: "unreach", rtt, detail: "推定" };
  } finally {
    clearTimeout(timer);
    stopSignal.removeEventListener("abort", onStop);
  }
}

async function runPing(ev) {
  ev.preventDefault();
  if (running) return;

  const host = $("target").value.trim();
  const port = Number($("port").value);
  const count = Math.min(Math.max(Number($("count").value) || 4, 1), 100);
  const timeoutMs = Math.min(Math.max(Number($("timeout").value) || 2000, 200), 30000);
  const intervalMs = Math.min(Math.max(Number($("interval").value) || 0, 0), 10000);

  if (!isValidIPv4(host)) {
    setVerdict("warn", "IPアドレスの形式が正しくありません（例: 192.168.1.10）");
    return;
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    setVerdict("warn", "ポート番号は 1〜65535 で指定してください");
    return;
  }
  if (RESTRICTED_PORTS.has(port)) {
    setVerdict("warn", `ポート ${port} はブラウザの制限により使用できません（80 または 443 などを指定してください）`);
    return;
  }

  running = true;
  currentAbort = new AbortController();
  $("start").disabled = true;
  $("stop").disabled = false;
  $("verdict").hidden = true;

  const stamp = new Date().toLocaleTimeString("ja-JP");
  log(`[${stamp}] PING ${host} (TCP ${port}) 回数=${count} タイムアウト=${timeoutMs}ms`);

  const rtts = [];
  let sent = 0;
  let estimated = false;
  let blocked = 0;
  for (let i = 1; i <= count; i++) {
    const r = await probe(host, port, timeoutMs, currentAbort.signal);
    if (r.status === "stopped") break;
    sent++;
    if (r.status === "reply") {
      rtts.push(r.rtt);
      if (r.estimated) estimated = true;
      log(`${host} から応答: seq=${i} 時間=${r.rtt.toFixed(1)}ms（${r.detail}）`);
    } else if (r.status === "blocked") {
      blocked++;
      log(`seq=${i} ブラウザ/ポリシーによりブロックされました（${r.detail}）`);
    } else if (r.status === "timeout") {
      log(`seq=${i} 要求がタイムアウトしました（${timeoutMs}ms）`);
    } else {
      log(`seq=${i} 宛先に到達できません（${r.rtt.toFixed(0)}ms${r.detail ? "・" + r.detail : ""}）`);
    }
    if (i < count) await sleep(intervalMs, currentAbort.signal);
    if (currentAbort.signal.aborted) break;
  }

  const recv = rtts.length;
  const loss = sent ? Math.round(((sent - recv) / sent) * 100) : 0;
  log(`--- ${host} の統計 ---`);
  log(`送信=${sent} 受信=${recv} 損失=${sent - recv} (${loss}% 損失)`);
  if (recv) {
    const min = Math.min(...rtts), max = Math.max(...rtts);
    const avg = rtts.reduce((a, b) => a + b, 0) / recv;
    log(`往復時間 最小=${min.toFixed(1)}ms 最大=${max.toFixed(1)}ms 平均=${avg.toFixed(1)}ms`);
  }
  log("");

  const est = estimated ? "（応答時間からの推定を含む）" : "";
  if (sent === 0) setVerdict("warn", "停止しました");
  else if (blocked === sent) setVerdict("warn", `判定できません：ブラウザまたは管理ポリシーにより接続がブロックされました`);
  else if (recv === sent) setVerdict("ok", `疎通OK：${host} から応答がありました（${recv}/${sent}）${est}`);
  else if (recv > 0) setVerdict("warn", `一部応答なし：${host}（${recv}/${sent}、損失 ${loss}%）${est}`);
  else setVerdict("ng", `疎通NG：${host} から応答がありません（0/${sent}）`);

  running = false;
  currentAbort = null;
  $("start").disabled = false;
  $("stop").disabled = true;
}

// ---------------------------------------------------------------
// 画面イベント
// ---------------------------------------------------------------
$("pingForm").addEventListener("submit", runPing);
$("stop").addEventListener("click", () => currentAbort && currentAbort.abort());
$("clear").addEventListener("click", () => { $("log").textContent = ""; $("verdict").hidden = true; });
$("refreshSelf").addEventListener("click", loadSelfAddress);

loadSelfAddress();
