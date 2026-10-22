const inputs = Array.from(document.querySelectorAll('input[name="mode"]'));
const status = document.getElementById("status");
const DEFAULT_MODE = "block";


async function send(type, payload) {
  try {
    return await browser.runtime.sendMessage({ type, ...(payload || {}) });
  } catch (error) {
    console.warn("[rmytgif] panel message failed:", type, error);
    return null;
  }
}

function render(mode) {
  for (const input of inputs) {
    input.checked = input.value === mode;
  }
}

for (const input of inputs) {
  input.addEventListener("change", async () => {
    if (!input.checked) return;
    const response = await send("rmytgif:mode:set", { mode: input.value });
    if (response && response.mode) {
      render(response.mode);
      status.textContent = "";
    }
  });
}

const current = await send("rmytgif:mode:get");
if (current && current.mode) {
  render(current.mode);
} else {
  render(DEFAULT_MODE);
}
