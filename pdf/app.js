import { load, paint, prepare, sample, bytes, check } from "./engine.js";
import { zipSync } from "fflate";
const $ = (id) => document.getElementById(id);
const html = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (id) => '<svg class="i"><use href="#' + id + '"/></svg>';
let pages = [],
  history = [],
  selected = new Set(),
  size = 0,
  busy = false,
  drag = null,
  downloads = [],
  docs = new Set();
const say = (s = "", error = false) => {
  $("message").className = error ? "error" : "";
  $("message").textContent = s;
};
function resetResult() {
  say();
  $("results").hidden = true;
  $("results").replaceChildren();
  downloads.forEach(URL.revokeObjectURL);
  downloads = [];
}
function settings() {
  const mode = $("mode").value;
  $("cap").hidden = !["size", "fit"].includes(mode);
  $("per").hidden = mode !== "count";
  $("manual").hidden = mode !== "manual";
  const n = Number($("limit").value),
    u = $("unit").value;
  $("hint").textContent =
    n > 0
      ? "Up to " +
        bytes(Math.floor(n * (u === "MB" ? 1e6 : 1000))) +
        " per file."
      : "Enter a positive limit.";
  for (const b of $("presets").children)
    b.classList.toggle("active", b.textContent === n + " " + u);
  $("compression").textContent = $("shrink").checked
    ? "Image copies lose text selection, links and accessibility features. Check readability. Originals are preferred when smaller."
    : "Off by default. Keep original text and graphics.";
  $("compression").className = $("shrink").checked ? "alert" : "";
}
function redraw() {
  resetResult();
  settings();
  $("empty").hidden = !!pages.length;
  $("desk").hidden = !pages.length;
  $("build").disabled = !pages.length;
  $("tips").hidden = !!pages.length;
  $("undo").disabled = !history.length;
  $("pageCount").textContent =
    pages.length + (pages.length === 1 ? " page" : " pages");
  $("grid").innerHTML = pages
    .map((p, i) => {
      const name = html(p.src.name) + " · p." + (p.index + 1);
      const mode = $("mode").value,
        isSize = mode === "size";
      return (
        '<div class="card" draggable="true" data-i="' +
        i +
        '"><label><input type="checkbox" aria-label="Select page ' +
        (i + 1) +
        '">' +
        (i + 1) +
        "</label>" +
        '<button class="preview" data-a="view" title="Preview page ' +
        (i + 1) +
        '"><img draggable="false" alt="Preview page ' +
        (i + 1) +
        '" src="' +
        p.thumb +
        '" style="transform:rotate(' +
        p.rot +
        "deg) scale(" +
        (p.rot % 180 ? 0.74 : 1) +
        ')"></button><div class="caption" title="' +
        name +
        '">' +
        name +
        "</div>" +
        '<div class="tools"><button data-a="left" aria-label="Move page ' +
        (i + 1) +
        ' left" ' +
        (!i ? "disabled" : "") +
        '>←</button><button data-a="turn" aria-label="Rotate page ' +
        (i + 1) +
        '">' +
        icon("turn") +
        '</button><button data-a="right" aria-label="Move page ' +
        (i + 1) +
        ' right" ' +
        (i === pages.length - 1 ? "disabled" : "") +
        ">→</button></div>" +
        (i < pages.length - 1 && (isSize || mode === "manual")
          ? '<select aria-label="After page ' +
            (i + 1) +
            '" class="' +
            (p.cut === "cut" || (isSize && p.cut === "join") ? "linked" : "") +
            '"><option value="auto">' +
            (isSize ? "Auto split" : "Continue") +
            "</option>" +
            (isSize
              ? '<option value="join" ' +
                (p.cut === "join" ? "selected" : "") +
                ">Keep with next</option>"
              : "") +
            '<option value="cut" ' +
            (p.cut === "cut" ? "selected" : "") +
            ">Cut here</option></select>"
          : "") +
        "</div>"
      );
    })
    .join("");
  updateSelection();
}
function updateSelection() {
  const n = selected.size;
  $("selection").textContent = n
    ? n + " selected"
    : "Select pages to edit. Click a thumbnail to zoom.";
  $("all").textContent = n === pages.length ? "Deselect all" : "Select all";
  for (const id of ["rotate", "remove", "extract"])
    $(id).disabled =
      !n || ((id === "extract" || id === "remove") && n === pages.length);
  Array.from($("grid").children).forEach((el, i) => {
    el.classList.toggle("selected", selected.has(i));
    el.querySelector("input").checked = selected.has(i);
  });
}
function remember() {
  history.push(pages.map((p) => ({ ...p })));
  if (history.length > 25) history.shift();
}
function edit(fn) {
  remember();
  fn();
  selected.clear();
  $("range").value = "";
  redraw();
}
async function run(fn) {
  if (busy) return;
  busy = true;
  resetResult();
  $("zone").inert = true;
  document.querySelector("aside").inert = true;
  try {
    await fn();
  } catch (e) {
    say(e.message || "Unable to process this file.", true);
    $("message").scrollIntoView({ block: "nearest" });
  } finally {
    busy = false;
    $("zone").inert = false;
    document.querySelector("aside").inert = false;
  }
}
async function add(files, demo = false) {
  if (!files.length || busy) return;
  await run(async () => {
    const added = [],
      total = files.reduce((s, f) => s + f.size, 0);
    check(
      size + total <= 50e6,
      "The files exceed 50 MB. Clear files to start a new batch.",
    );
    try {
      for (const f of files) {
        say("Reading " + f.name + "…");
        try {
          added.push(...(await load(f, 120 - pages.length - added.length)));
        } catch (e) {
          throw Error(f.name + ": " + e.message + " No files added.");
        }
      }
    } catch (e) {
      for (const s of new Set(added.map((p) => p.src)))
        await s.view.loadingTask.destroy();
      throw e;
    }
    for (const p of added) docs.add(p.src);
    size += total;
    if (demo) {
      $("mode").value = "size";
      $("unit").value = "KB";
      $("limit").value = 100;
      $("shrink").checked = false;
      added[0].cut = "join";
      added[2].cut = "cut";
      $("name").value = "Field notes";
    }
    if (pages.length) remember();
    pages.push(...added);
    selected.clear();
    $("range").value = "";
    redraw();
    if (demo)
      say(
        "Sample: pages 1 and 2 stay together. Page 3 ends a part. Try Prepare PDFs.",
      );
    else
      say(
        "Check the page order before export. Images use a white background. Bookmarks and interactive features may not carry over.",
      );
  });
}
$("pick").onclick = $("more").onclick = () => $("files").click();
$("files").onchange = (e) => {
  add([...e.target.files]);
  e.target.value = "";
};
$("demo").onclick = async () => {
  try {
    await add([await sample()], true);
  } catch (e) {
    say(e.message, true);
  }
};
$("reset").onclick = () => {
  pages = [];
  history = [];
  selected.clear();
  size = 0;
  $("range").value = "";
  $("name").value = "My packet";
  $("shrink").checked = false;
  $("mode").value = "size";
  $("unit").value = "MB";
  $("limit").value = 5;
  $("each").value = 1;
  for (const s of docs) s.view.loadingTask.destroy();
  docs.clear();
  redraw();
};
$("undo").onclick = () => {
  pages = history.pop();
  selected.clear();
  $("range").value = "";
  redraw();
};
$("all").onclick = () => {
  selected = selected.size === pages.length ? new Set() : new Set(pages.keys());
  updateSelection();
};
$("rotate").onclick = () =>
  edit(() =>
    selected.forEach((i) => (pages[i].rot = (pages[i].rot + 90) % 360)),
  );
$("remove").onclick = () =>
  edit(() => (pages = pages.filter((p, i) => !selected.has(i))));
$("extract").onclick = () =>
  edit(() => (pages = pages.filter((p, i) => selected.has(i))));
$("selectRange").onclick = () => {
  const set = new Set();
  try {
    for (const block of $("range").value.split(",")) {
      const m = block.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      check(m, "Use page numbers like 1, 3-5.");
      const a = +m[1],
        b = +(m[2] || m[1]);
      check(
        a >= 1 && a <= b && b <= pages.length,
        "Choose a range between 1 and " + pages.length + ".",
      );
      for (let i = a - 1; i < b; i++) set.add(i);
    }
    selected = set;
    updateSelection();
    say();
  } catch (e) {
    say(e.message, true);
  }
};
$("range").onkeydown = (e) => {
  if (e.key === "Enter") $("selectRange").click();
};
function move(i, j) {
  if (i !== j && j >= 0 && j < pages.length)
    edit(() => pages.splice(j, 0, ...pages.splice(i, 1)));
}
$("grid").onchange = (e) => {
  const i = Number(e.target.closest(".card").dataset.i);
  if (e.target.tagName === "SELECT")
    edit(() => (pages[i].cut = e.target.value));
  else {
    if (e.target.checked) selected.add(i);
    else selected.delete(i);
    updateSelection();
  }
};
$("grid").onclick = async (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const i = Number(btn.closest(".card").dataset.i),
    p = pages[i],
    action = btn.dataset.a;
  if (action === "turn") edit(() => (p.rot = (p.rot + 90) % 360));
  else if (action === "view") {
    try {
      const { canvas } = await paint(p, 1300);
      dialog(
        p.src.name + " · " + (p.index + 1),
        '<img alt="Page preview" src="' + canvas.toDataURL() + '">',
      );
    } catch (e) {
      say("Preview failed: " + e.message, true);
    }
  } else move(i, i + (action === "left" ? -1 : 1));
};
$("grid").ondragstart = (e) => {
  drag = Number(e.target.closest(".card").dataset.i);
  e.dataTransfer.setData("text/plain", String(drag));
};
$("grid").ondragend = () => {
  drag = null;
  $("zone").classList.remove("over");
};
window.ondragover = (e) => {
  e.preventDefault();
  if (drag === null) $("zone").classList.add("over");
};
window.ondragleave = (e) => {
  if (!e.relatedTarget) $("zone").classList.remove("over");
};
window.ondrop = (e) => {
  e.preventDefault();
  $("zone").classList.remove("over");
  const el = e.target.closest(".card");
  if (!busy && drag !== null && el) move(drag, Number(el.dataset.i));
  else if (e.dataTransfer.files.length) add([...e.dataTransfer.files]);
  drag = null;
};
document.querySelector("aside").oninput = (e) => {
  if (e.target.id === "mode") redraw();
  else {
    resetResult();
    settings();
  }
};
$("presets").onclick = (e) => {
  if (e.target.tagName === "BUTTON") {
    $("unit").value = "MB";
    $("limit").value = parseInt(e.target.textContent);
    resetResult();
    settings();
  }
};
function save(name, blob) {
  const link = document.createElement("a");
  link.download = name;
  link.href = URL.createObjectURL(blob);
  downloads.push(link.href);
  link.click();
}
$("build").onclick = () =>
  run(async () => {
    const mode = $("mode").value,
      cap = Math.floor(
        Number($("limit").value) * ($("unit").value === "MB" ? 1e6 : 1000),
      ),
      each = Number($("each").value);
    check(
      !["size", "fit"].includes(mode) || (cap >= 10000 && cap <= 1e8),
      "Choose a limit between 10 KB and 100 MB.",
    );
    check(
      mode !== "count" || (Number.isInteger(each) && each > 0 && each <= 120),
      "Choose a whole number of pages from 1 to 120.",
    );
    const name = $("name")
      .value.trim()
      .replace(/\.pdf$/i, "")
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
      .replace(/[. ]+$/, "");
    check(name, "Enter a file name.");
    const shrink = $("shrink").checked;
    const parts = await prepare(pages, { mode, cap, each, shrink }, (s) =>
      say(s),
    );
    const result = $("results"),
      many = parts.length > 1;
    let total = 0;
    const cards = parts.map((p, i) => {
      total += p.data.length;
      p.file =
        name + (many ? "-" + String(i + 1).padStart(2, "0") : "") + ".pdf";
      return (
        '<div class="part"><div><b>' +
        html(p.file) +
        "</b><p>" +
        (p.start + 1 === p.end
          ? "Page " + p.end
          : "Pages " + (p.start + 1) + "–" + p.end) +
        " · " +
        bytes(p.data.length) +
        " · " +
        p.quality +
        '</p></div><button data-index="' +
        i +
        '">' +
        icon("down") +
        "Save PDF</button></div>"
      );
    });
    result.innerHTML =
      '<div class="bar"><h2>✓ ' +
      parts.length +
      " PDF" +
      (many ? "s" : "") +
      " ready</h2>" +
      (many ? '<button class="primary" id="zip">Download ZIP</button>' : "") +
      "</div><p>" +
      pages.length +
      (pages.length === 1 ? " page" : " pages") +
      " accounted for · " +
      bytes(total) +
      " total" +
      (["size", "fit"].includes(mode) ? " · Each file ≤ " + bytes(cap) : "") +
      "</p>" +
      cards.join("") +
      "<details><summary>Page origins</summary>" +
      pages
        .map(
          (p, i) =>
            "<p>" +
            (i + 1) +
            " ← " +
            html(p.src.name) +
            " · page " +
            (p.index + 1) +
            (p.rot ? " · +" + p.rot + "°" : "") +
            "</p>",
        )
        .join("") +
      "</details>";
    result.querySelectorAll("[data-index]").forEach(
      (btn) =>
        (btn.onclick = () => {
          const p = parts[btn.dataset.index];
          save(p.file, new Blob([p.data], { type: "application/pdf" }));
        }),
    );
    if (many)
      $("zip").onclick = () =>
        save(
          name + ".zip",
          new Blob(
            [
              zipSync(Object.fromEntries(parts.map((p) => [p.file, p.data])), {
                level: 0,
              }),
            ],
            { type: "application/zip" },
          ),
        );
    say();
    result.hidden = false;
    result.focus({ preventScroll: true });
    result.scrollIntoView({ block: "nearest" });
  });
function dialog(title, body) {
  $("dialogTitle").textContent = title;
  $("body").innerHTML = body;
  document.querySelector("dialog").showModal();
}
$("close").onclick = () => document.querySelector("dialog").close();
$("privacy").onclick = () =>
  dialog(
    "How your files stay private",
    "<h3>What happens on your device</h3><p>Your browser reads, previews, edits, compresses and exports your files locally. Parcel PDF never sends file names, document contents or results to a server. We use no analytics or third-party scripts loaded from the web.</p><h3>What goes online</h3><p>Cloudflare serves this page and receives normal web request information, such as your IP address. All processing code comes with the page. To check for yourself, disconnect from the internet after loading and try the sample or your own files.</p><h3>When you finish</h3><p>Clear files or close the tab to discard your workspace. Parcel PDF does not store documents in browser storage. Originals and downloaded copies remain wherever you saved them, including any synced folders. Removing pages is not secure redaction.</p>"
  );
document.querySelector("dialog").onclose = () => $("body").replaceChildren();
$("help").onclick = () =>
  dialog(
    "How it works",
    '<h3>1. Add and arrange</h3><p>Choose one or more plain PDFs or photos. Select a range and use Keep only to extract pages. Rotate, delete or drag to reorder. Undo restores the previous layout.</p><h3>2. Set boundaries</h3><p>For a size limit, choose Keep with next to link consecutive pages. Choose Cut here to start a new file after that page. These choices travel with the page, so review them after moving pages. Merge and fixed page counts ignore those choices.</p><h3>3. Check your files</h3><p>1 MB = 1,000,000 bytes. We reopen each output to check the page count and measure its exact size. Check the contents yourself before sending. Splitting only helps if the destination accepts multiple files.</p><h3>Limitations</h3><p>Use ordinary unsigned documents. We reject detected forms and encrypted files. Attachments, bookmarks, annotations, navigation and signatures may not survive. Removing a page is not secure redaction. Compression rasterizes pages and may make small text hard to read. Photos are re-encoded as JPEG up to 3,000 px.</p><h3>Privacy</h3><p>No uploads, remote processing or analytics. Reloading clears the workspace. Downloaded files remain on your device.</p><details><summary>Open source licenses</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">' +
      html($("licenses").content.textContent) +
      "</pre></details>",
  );
redraw();
