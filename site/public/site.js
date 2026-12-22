// Native disclosures also work without JavaScript.
for (const menu of document.querySelectorAll("[data-menu]")) {
  const button = menu.querySelector("summary");
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) menu.open = false;
  });
  // iOS Safari sends no click for taps on plain content. A scroll sends
  // pointercancel instead of pointerup, so scrolling leaves the menu open.
  document.addEventListener("pointerup", (event) => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener("focusin", (event) => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      button.focus();
    }
  });
}

const promptDialog = document.getElementById("prompt-dialog");
const toast = document.querySelector(".toast");
let reset;

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Non-secure contexts may still allow copying a selection.
    const area = document.createElement("textarea");
    area.value = text;
    area.readOnly = true;
    area.style.position = "fixed";
    area.style.opacity = "0";
    (promptDialog?.open ? promptDialog : document.body).appendChild(area);
    try {
      area.select();
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      area.remove();
    }
  }
}

for (const button of document.querySelectorAll("[data-copy]")) {
  button.hidden = false;
  button.addEventListener("click", async () => {
    const target = document.getElementById(button.dataset.copy);
    const isPrompt = target.id === "agent-prompt";
    const ok = await copy(target.textContent.trim());
    clearTimeout(reset);
    document.querySelector(".copied")?.classList.remove("copied");
    if (ok) {
      button.classList.add("copied");
      if (isPrompt) toast.textContent = "Prompt copied. Paste it into your coding agent.";
      else if (target.closest(".prose")) toast.textContent = "Code copied.";
      else if (target.id === "unkey-command") toast.textContent = "Command copied.";
      else toast.textContent = "Command copied. Replace crm.example.com with your Keyring host.";
    } else {
      if (isPrompt && !promptDialog.open) promptDialog.showModal();
      const selection = window.getSelection();
      selection.selectAllChildren(target);
      toast.textContent = "Couldn’t copy automatically. Copy the selected text manually.";
    }
    // A modal sits above the document and owns its accessibility tree.
    (promptDialog?.open ? promptDialog : document.body).appendChild(toast);
    reset = setTimeout(() => {
      toast.textContent = "";
      button.classList.remove("copied");
    }, 2600);
  });
}
