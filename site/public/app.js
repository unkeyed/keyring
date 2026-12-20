const menu = document.querySelector(".mobile-menu");
const menuButton = menu.querySelector("summary");
document.addEventListener("click", (event) => {
  if (menu.open && !menuButton.contains(event.target)) menu.open = false;
});
document.addEventListener("focusin", (event) => {
  if (menu.open && !menu.contains(event.target)) menu.open = false;
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.open) {
    menu.open = false;
    menuButton.focus();
  }
});

const cards = document.querySelector(".hero-object");
const cardImage = cards.querySelector("img");
const canSwing = matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)");
cards.addEventListener("pointermove", (event) => {
  if (!canSwing.matches || event.pointerType === "touch") return;
  const bounds = cards.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width;
  const y = (event.clientY - bounds.top) / bounds.height;
  cardImage.style.setProperty("--swing", `${(x - 0.5) * 10}deg`);
  cardImage.style.setProperty("--lift", `${-14 + y * 14}px`);
});
cards.addEventListener("pointerleave", () => {
  cardImage.style.removeProperty("--swing");
  cardImage.style.removeProperty("--lift");
});

// Both panels use the same ordered sample records. No live CRM is needed.
const picker = document.querySelector(".sample-company");
const company = picker.querySelector("select");
const contacts = document.querySelectorAll(".contact");
function showExample(index) {
  company.selectedIndex = index;
  const example = JSON.parse(company.selectedOptions[0].dataset.example);
  for (const field of document.querySelectorAll(".terminal [data-field]")) {
    field.textContent = example[field.dataset.field];
  }
  document.querySelector(".answer .avatar").dataset.portrait = String(index);
  document.querySelector(".rest .copied")?.classList.remove("copied");
}
picker.hidden = false;
company.addEventListener("change", () => {
  showExample(company.selectedIndex);
  contacts[company.selectedIndex].open = true;
});
contacts.forEach((contact, index) => {
  contact.addEventListener("toggle", () => {
    if (contact.open && company.selectedIndex !== index) showExample(index);
  });
});

const dialog = document.getElementById("prompt-dialog");
const preview = document.getElementById("preview-prompt");
if (dialog.showModal) {
  preview.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
    document.getElementById("agent-prompt").scrollTop = 0;
  });
}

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
    (dialog.open ? dialog : document.body).appendChild(area);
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
      else if (target.id === "unkey-command") toast.textContent = "Command copied.";
      else toast.textContent = "Command copied. Replace crm.example.com with your Keyring host.";
    } else {
      if (isPrompt && !dialog.open) dialog.showModal();
      const selection = window.getSelection();
      selection.selectAllChildren(target);
      toast.textContent = "Couldn’t copy automatically. Copy the selected text manually.";
    }
    // A modal sits above the document and owns its accessibility tree.
    (dialog.open ? dialog : document.body).appendChild(toast);
    reset = setTimeout(() => {
      toast.textContent = "";
      button.classList.remove("copied");
    }, 2600);
  });
}
