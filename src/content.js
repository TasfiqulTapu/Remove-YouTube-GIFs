//TOFO:  Recheck MUtationObserver 
(function () {
  "use strict";

  const DB_KEY = "rmytgif:mode";
  const MODES = ["ultrablock", "block", "hide", "allow"];
  const DEFAULT_MODE = "block";

  const IMAGES = "ytw-comment-image-attachment-view-model img";
  const ANIMATED = /i\.ytimg\.com\/c_exp\/|_webp_animated|_webp_animated_original_aspect_ratio\.webp/i;

  const REPLIESARROWTHINGY = `<div style="width: 24px; height: 24px; display: block; fill: currentcolor;"><svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style="pointer-events: none; display: inherit; width: 100%; height: 100%;"><path d="M18.707 8.793a1 1 0 00-1.414 0L12 14.086 6.707 8.793a1 1 0 10-1.414 1.414L12 16.914l6.707-6.707a1 1 0 000-1.414Z"></path></svg></div>`;
  const BUTTONTEXT = `<div class="ytSpecButtonShapeNextButtonTextContent ytSpecButtonShapeNextElevatedContent">Show GIF</div>`;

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

    if (currentMode === "hide"){
      const container = img.closest("ytw-comment-image-attachment-view-model");
      if (!container) return false;
  
      const button = document.createElement("button");
      button.className = "ytSpecButtonShapeNextHost ytSpecButtonShapeNextText ytSpecButtonShapeNextMono ytSpecButtonShapeNextSizeM ytSpecButtonShapeNextIconTrailing ytSpecButtonShapeNextEnableBackdropFilterExperiment ytSpecButtonShapeNextMainstageIconSize ytSpecButtonShapeNextMainstagePadding"
      button.innerHTML = BUTTONTEXT + REPLIESARROWTHINGY;
      container.style.display = "none";
      container.parentNode.insertBefore(button, container);
  
      button.addEventListener("click", () => {
        container.style.display = "";
        button.remove();
      });
    }
    if (currentMode === "ultrablock") {
      const container = img.closest("ytw-comment-image-attachment-view-model");
      container.style.display = "none";
    }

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