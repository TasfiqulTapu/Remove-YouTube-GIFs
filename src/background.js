const DB_KEY = "rmytgif:mode";
const RULES = "blocks";
const MODES = ["ultrablock", "block", "hide", "allow"];
const DEFAULT_MODE = "block";


let rulesEnabled = null;
async function getMode() {
  try {
    const stored = await browser.storage.local.get(DB_KEY);
    const value = stored[DB_KEY];
    return MODES.includes(value) ? value : DEFAULT_MODE;
  } catch (error) {
    return DEFAULT_MODE;
  }
}

async function setMode(mode) {
  const next = MODES.includes(mode) ? mode : DEFAULT_MODE;
  await browser.storage.local.set({ [DB_KEY]: next });
  await syncRules(next);
  return next;
}


async function syncRules(mode) {
  const shouldBlock = mode === "block" || mode === "ultrablock";
  if (rulesEnabled === shouldBlock) return;

  try {
    await browser.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: shouldBlock ? [RULES] : [],
      disableRulesetIds: shouldBlock ? [] : [RULES]
    });
    rulesEnabled = shouldBlock;
  } catch (error) {
    console.warn("[rmytgif] could not update the network rules", error);
  }
}


browser.runtime.onMessage.addListener((message, sender) => {
  if (!message || typeof message.type !== "string") return undefined;
  const tabId = sender && sender.tab ? sender.tab.id : undefined;

  switch (message.type) {
    case "rmytgif:mode:get":
      return getMode().then((mode) => ({ mode }));

    case "rmytgif:mode:set":
      return setMode(message.mode).then((mode) => ({ mode }));


    case "rmytgif:stats":
      return (async () => {
        if (typeof tabId === "number") {
          const count = Number(message.count) || 0;
          try {
            await browser.action.setBadgeText({ tabId, text: count > 0 ? String(count) : "" });
            await browser.action.setBadgeBackgroundColor({ tabId, color: "#ff4d4f" });
          } catch (error) {
          }
        }
        return { ok: true };
      })();


    default:
      return undefined;
  }
});

void (async () => {
  await syncRules(await getMode());
})();
