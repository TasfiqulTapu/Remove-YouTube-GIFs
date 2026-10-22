// AI Generated
(function () {
  "use strict";

  const DB_KEY = "rmytgif:mode";
  const MODES = ["block", "allow"];
  const DEFAULT_MODE = "block";

  const IMAGES = "ytw-comment-image-attachment-view-model img";
  const ANIMATED = /i\.ytimg\.com\/c_exp\/|_webp_animated|_webp_animated_original_aspect_ratio\.webp/i;

  const processed = new Set();
  let statsTimer = 0;
  
  // 1. Cache the mode globally
  let currentMode = DEFAULT_MODE;

  // Load initial mode asynchronously on startup
  async function initMode() {
    try {
      const stored = await browser.storage.local.get(DB_KEY);
      const value = stored[DB_KEY];
      if (MODES.includes(value)) {
        currentMode = value;
      }
    } catch (error) {
      currentMode = DEFAULT_MODE;
    }
  }
  initMode();

  try {
    browser.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes[DB_KEY]) {
        const newValue = changes[DB_KEY].newValue;
        if (MODES.includes(newValue)) {
          currentMode = newValue;
        }
      }
    });
  } catch (e) {}


  function handleImage(img) {
    if (currentMode === "allow") return false;

    if (processed.has(img)) return false;
    if (!ANIMATED.test(img.currentSrc || img.getAttribute("src") || "")) return false;

    processed.add(img);

    if (!statsTimer) {
      statsTimer = setTimeout(() => {
        statsTimer = 0;
        try { void browser.runtime.sendMessage({ type: "rmytgif:stats", count: processed.size }); } catch (e) {}
      }, 1000);
    }
    return true;
  }

  function scan(root) {
    try {
      for (const img of root.querySelectorAll(IMAGES)) {
        handleImage(img);
      }
    } catch (e) {}
  }

  new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "attributes" && record.target.tagName === "IMG" && record.target.closest("ytw-comment-image-attachment-view-model")) {
        handleImage(record.target);
      } else {
        for (const node of record.addedNodes) {
          if (node.nodeType === 1) {
            if (node.tagName === "IMG" && node.closest("ytw-comment-image-attachment-view-model")) handleImage(node);
            else if (node.querySelector && node.querySelector(IMAGES)) scan(node);
          }
        }
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => scan(document), { once: true });
  } else {
    scan(document);
  }
})();