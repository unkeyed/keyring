// Find pages and headings locally, with the same shortcut as Quick Find.
const trigger = document.getElementById("search-docs");
const search = document.getElementById("guide-search");
const field = search.querySelector("input");
const options = [...search.querySelectorAll('[role="option"]')];
const normalize = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const terms = options.map((option) => normalize(
  [...option.children].map((span) => span.textContent).join(" ") + " " + (option.dataset.keywords || "")
));
let matches;
let active;

function highlight(option) {
  active?.removeAttribute("aria-selected");
  active = option;
  if (active) {
    active.setAttribute("aria-selected", "true");
    field.setAttribute("aria-activedescendant", active.id);
  } else {
    field.removeAttribute("aria-activedescendant");
  }
}

function filterGuides() {
  const words = normalize(field.value).split(" ");
  matches = options.filter((option, i) => {
    // When the field is empty, show just the top-level guides.
    option.hidden = words[0] ? !words.every((word) => terms[i].includes(word)) : !!option.hash;
    return !option.hidden;
  });
  search.querySelector('[role="status"]').hidden = matches.length > 0;
  document.getElementById("guide-results").scrollTop = 0;
  highlight(matches[0]);
}

function openSearch() {
  field.value = "";
  filterGuides();
  search.showModal();
  field.focus();
}

if (search.showModal) {
  trigger.hidden = false;
  if (/Macintosh|iPhone|iPad/.test(navigator.userAgent)) trigger.querySelector("kbd").textContent = "⌘ K";
  trigger.addEventListener("click", openSearch);
  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && !event.altKey && !event.shiftKey) {
      event.preventDefault();
      if (!search.open) openSearch();
    }
  });
}
field.addEventListener("input", filterGuides);
field.addEventListener("keydown", (event) => {
  if (event.isComposing || !matches.length) return;
  if (event.key === "Enter") {
    event.preventDefault();
    active.click();
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    highlight(matches[(matches.indexOf(active) + step + matches.length) % matches.length]);
    active.scrollIntoView({ block: "nearest" });
  }
});
for (const option of options) option.addEventListener("pointermove", () => highlight(option));
search.addEventListener("click", (event) => {
  if (event.target === search || event.target.closest("button, a")) search.close();
});

// Keep the highlighted code and the button separate so a selection or a copy
// contains exactly the text in the original code block.
document.querySelectorAll(".prose pre").forEach((pre, i) => {
  const wrapper = document.createElement("div");
  wrapper.className = "snippet";
  const lang = pre.dataset.language;
  wrapper.dataset.language = ({ sh: "Shell", js: "JavaScript", ts: "TypeScript" })[lang] || lang || "Code";
  const button = document.getElementById("code-copy").content.firstElementChild.cloneNode(true);
  pre.id ||= "snippet-" + i;
  button.dataset.copy = pre.id;
  pre.before(wrapper);
  wrapper.append(pre, button);
});

// Provide column names when a table needs to stack on a small screen.
for (const table of document.querySelectorAll(".prose table")) {
  const headers = table.tHead?.rows[0].cells;
  if (!headers) continue;
  for (const row of table.tBodies[0].rows) {
    for (const cell of row.cells) {
      cell.dataset.column = headers[cell.cellIndex].textContent;
    }
  }
  table.classList.add("stackable");
}

// Keep the active guide visible in the sidebar on short screens.
const tree = document.querySelector(".docs-tree");
const guide = tree?.querySelector("[aria-current]");
if (guide) {
  const offset = guide.getBoundingClientRect().bottom - tree.getBoundingClientRect().bottom;
  if (offset > 0) tree.scrollTop = offset + 5;
}

// Mark the last section that has reached the top of the reading area.
const outline = [...document.querySelectorAll(".docs-toc a")];
if (outline.length) {
  const headings = outline.map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))));
  let current;
  function currentSection() {
    // Short final sections can never reach the top of the viewport.
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1) {
      const target = outline.find((link, i) => link.hash === location.hash && headings[i].getBoundingClientRect().top >= 0);
      return target ?? outline.at(-1);
    }
    return outline[headings.findLastIndex((heading) => heading.getBoundingClientRect().top <= 100)];
  }
  function updateOutline() {
    const link = currentSection();
    if (link === current) return;
    current?.removeAttribute("aria-current");
    link?.setAttribute("aria-current", "location");
    current = link;
  }
  updateOutline();
  window.addEventListener("hashchange", updateOutline);
  window.addEventListener("scroll", updateOutline, { passive: true });
  window.addEventListener("resize", updateOutline);
}
