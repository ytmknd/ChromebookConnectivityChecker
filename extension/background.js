// ツールバーのアイコンをクリックしたら、疎通確認画面をタブで開く（既に開いていればそのタブへ移動）
chrome.action.onClicked.addListener(async () => {
  const url = chrome.runtime.getURL("ping.html");
  const [existing] = await chrome.tabs.query({ url });
  if (existing) {
    await chrome.tabs.update(existing.id, { active: true });
    await chrome.windows.update(existing.windowId, { focused: true });
  } else {
    await chrome.tabs.create({ url });
  }
});
