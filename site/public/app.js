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
