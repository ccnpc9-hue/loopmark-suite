import { PDFDocument, PDFName, degrees, rgb, StandardFonts } from "pdf-lib";
import "pdfjs-dist/build/pdf.worker.min.mjs";
import { getDocument } from "pdfjs-dist/build/pdf.mjs";
export const check = (ok, msg) => {
  if (!ok) throw Error(msg);
};
export const bytes = (n) => n.toLocaleString("en-US") + " bytes";
const open = (data) =>
  getDocument({
    data: data.slice(),
    isEvalSupported: false,
    stopAtErrors: true,
    useWorkerFetch: false,
    useWasm: false,
    disableFontFace: false,
    verbosity: 0,
  }).promise;
const makeCanvas = (w, h) =>
  Object.assign(document.createElement("canvas"), {
    width: Math.ceil(w),
    height: Math.ceil(h),
  });
export async function paint(p, edge) {
  const page = await p.src.view.getPage(p.index + 1);
  const rotation = (page.rotate + p.rot) % 360;
  const v = page.getViewport({ scale: 1, rotation });
  check(v.width > 0 && v.height > 0, "Page dimensions are invalid.");
  const viewport = page.getViewport({
    scale: edge / Math.max(v.width, v.height),
    rotation,
  });
  const canvas = makeCanvas(viewport.width, viewport.height);
  await page.render({
    canvasContext: canvas.getContext("2d"),
    viewport,
    background: "white",
  }).promise;
  page.cleanup();
  return { canvas, w: v.width, h: v.height };
}
async function photo(file) {
  const image = await createImageBitmap(file);
  try {
    check(
      image.width * image.height <= 40000000,
      "Photo exceeds 40 megapixels.",
    );
    const k = Math.min(1, 3000 / Math.max(image.width, image.height));
    const c = makeCanvas(image.width * k, image.height * k),
      ctx = c.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(image, 0, 0, c.width, c.height);
    const d = await PDFDocument.create(),
      jpg = await d.embedJpg(c.toDataURL("image/jpeg", 0.94));
    const ratio = Math.min(1, 842 / Math.max(c.width, c.height)),
      width = c.width * ratio,
      height = c.height * ratio;
    d.addPage([width, height]).drawImage(jpg, { x: 0, y: 0, width, height });
    return d.save();
  } finally {
    image.close();
  }
}
export async function load(file, remain) {
  let data;
  if (/\.(png|jpeg|jpg)$/i.test(file.name)) data = await photo(file);
  else {
    check(/\.pdf$/i.test(file.name), "Choose a PDF, JPG or PNG.");
    data = new Uint8Array(await file.arrayBuffer());
  }
  let doc;
  try {
    doc = await PDFDocument.load(data, {
      updateMetadata: false,
      throwOnInvalidObject: true,
    });
  } catch (e) {
    throw Error(
      /encrypt/i.test(e.message)
        ? "Encrypted PDFs are not supported. Use an unlocked copy."
        : "This PDF is damaged or unsupported.",
    );
  }
  const n = doc.getPageCount();
  check(n > 0 && n <= remain, "Use 1–120 pages in total.");
  const has = (name) => doc.catalog.has(PDFName.of(name));
  check(
    !has("AcroForm") && !has("Perms") && !has("Collection"),
    "Forms, signed PDFs and portfolios are not supported. Use a plain, unsigned PDF.",
  );
  const view = await open(data);
  const src = { doc, view, name: file.name },
    arr = [];
  try {
    check(
      view.numPages === n,
      "The two PDF readers disagree on the page count.",
    );
    for (let i = 0; i < n; i++) {
      const p = { index: i, src, rot: 0, cut: "auto" };
      const { canvas } = await paint(p, 250);
      p.thumb = canvas.toDataURL("image/jpeg", 0.78);
      canvas.width = 0;
      arr.push(p);
    }
    return arr;
  } catch (e) {
    await view.loadingTask.destroy();
    throw e;
  }
}
export async function write(pages) {
  const d = await PDFDocument.create();
  // Copy each source in a single operation so pages share embedded fonts and images.
  const map = new Map();
  for (const p of pages) {
    if (!map.has(p.src)) map.set(p.src, []);
    map.get(p.src).push(p);
  }
  const copies = new Map();
  for (const [src, group] of map) {
    const copied = await d.copyPages(
      src.doc,
      group.map((p) => p.index),
    );
    group.forEach((p, i) => copies.set(p, copied[i]));
  }
  for (const p of pages) {
    const item = copies.get(p);
    item.setRotation(degrees((item.getRotation().angle + p.rot) % 360));
    d.addPage(item);
  }
  return d.save();
}
async function flatten(pages, edge, q) {
  const d = await PDFDocument.create();
  for (const p of pages) {
    const { canvas, w, h } = await paint(p, edge);
    const jpg = await d.embedJpg(canvas.toDataURL("image/jpeg", q));
    canvas.width = 0;
    d.addPage([w, h]).drawImage(jpg, { x: 0, y: 0, width: w, height: h });
  }
  const data = await d.save();
  return PDFDocument.load(data);
}
export async function prepare(original, { mode, cap, each, shrink }, progress) {
  let pages = original;
  const parts = [];
  if (mode === "fit") {
    const source = await write(original);
    if (source.length <= cap) {
      await add(
        0,
        original.length,
        source,
        "Original content · fits without compression",
      );
      return parts;
    }
    check(
      shrink,
      "One PDF needs " +
        bytes(source.length) +
        ". Enable image compression to try a smaller copy, or choose Split by file size.",
    );
    let smallest = source.length;
    for (const [px, q] of [
      [1800, 0.82],
      [1450, 0.7],
      [1200, 0.57],
      [960, 0.48],
    ]) {
      progress("Trying a single " + px + " px image copy…");
      const doc = await flatten(original, px, q),
        data = await doc.save();
      smallest = Math.min(smallest, data.length);
      if (data.length <= cap) {
        await add(
          0,
          original.length,
          data,
          "Image copy · " + px + " px · check readability",
        );
        return parts;
      }
    }
    throw Error(
      "Smallest tested file: " +
        bytes(smallest) +
        ". We stopped before reducing readability further. Raise the limit or split the file.",
    );
  }
  if (shrink) {
    progress("Converting pages to images…");
    const doc = await flatten(pages, 1600, 0.74),
      src = { doc };
    pages = pages.map((p, index) => ({ ...p, src, index, rot: 0 }));
  }
  async function add(start, end, data, quality) {
    if (shrink && mode !== "fit") {
      const source = await write(original.slice(start, end));
      if (source.length <= data.length) {
        data = source;
        quality = "Original content · smaller";
      }
    }
    const reader = await open(data);
    try {
      check(reader.numPages === end - start, "Output verification failed.");
      await reader.getPage(1);
      await reader.getPage(end - start);
    } finally {
      await reader.loadingTask.destroy();
    }
    check(
      !["size", "fit"].includes(mode) || data.length <= cap,
      "Output exceeds the selected size.",
    );
    parts.push({ start, end, data, quality });
  }
  for (let start = 0; start < pages.length; ) {
    progress("Preparing page " + (start + 1) + " of " + pages.length + "…");
    const n = pages.length;
    if (mode !== "size") {
      let end = mode === "count" ? Math.min(start + each, n) : n;
      if (mode === "manual")
        for (let j = start; j < n; j++)
          if (pages[j].cut === "cut") {
            end = j + 1;
            break;
          }
      await add(
        start,
        end,
        await write(pages.slice(start, end)),
        shrink ? "Image copy" : "Original content",
      );
      start = end;
      continue;
    }
    const ends = [];
    for (let i = start; i < n; i++) {
      if (pages[i].cut !== "join" || i === n - 1) ends.push(i + 1);
      if (pages[i].cut === "cut") break;
    }
    let lo = 0,
      hi = ends.length - 1,
      best = null;
    // Probe short groups first for long scanned documents.
    for (let i = 0; lo <= hi; ) {
      const end = ends[i],
        data = await write(pages.slice(start, end));
      if (data.length <= cap) {
        best = { end, data };
        lo = i + 1;
      } else hi = i - 1;
      i =
        hi === ends.length - 1
          ? Math.min(hi, 2 * i + 1)
          : Math.floor((lo + hi) / 2);
      if (!best) {
        const range =
          end === start + 1
            ? "Page " + end
            : "Linked pages " + (start + 1) + "–" + end;
        if (shrink) {
          for (const [px, q] of [
            [1250, 0.6],
            [960, 0.5],
          ]) {
            const doc = await flatten(original.slice(start, end), px, q),
              smaller = await doc.save();
            if (smaller.length <= cap) {
              best = {
                end,
                data: smaller,
                quality: "Reduced to " + px + " px · check text",
              };
              break;
            }
          }
        }
        if (!best && shrink) {
          const source = await write(original.slice(start, end));
          if (source.length <= cap)
            best = { end, data: source, quality: "Original content" };
        }
        check(
          best,
          range +
            " " +
            (end === start + 1 ? "exceeds" : "exceed") +
            " the limit (" +
            bytes(data.length) +
            "). " +
            (end > start + 1
              ? "Unlink the group or increase the limit. "
              : "Increase the limit or remove this page. ") +
            (!shrink ? "You can also try image compression." : ""),
        );
        break;
      }
    }
    await add(
      start,
      best.end,
      best.data,
      best.quality || (shrink ? "Image copy" : "Original content"),
    );
    start = best.end;
  }
  return parts;
}
export async function sample() {
  const d = await PDFDocument.create(),
    font = await d.embedFont(StandardFonts.HelveticaBold);
  const titles = [
    "Cover sheet",
    "Project outline",
    "Floor plan",
    "Site photos",
    "Budget",
    "Checklist",
  ];
  for (const [i, title] of titles.entries()) {
    const page = d.addPage([440, 590]),
      c = i % 2 ? rgb(0.12, 0.48, 0.45) : rgb(0.32, 0.24, 0.8);
    page.drawRectangle({ x: 0, y: 465, width: 440, height: 125, color: c });
    page.drawText("FIELD NOTES    /    0" + (i + 1), {
      x: 32,
      y: 550,
      font,
      size: 12,
      color: rgb(1, 1, 1),
    });
    page.drawText(title, {
      x: 32,
      y: 494,
      font,
      size: 30,
      color: rgb(1, 1, 1),
    });
    const canvas = makeCanvas(640, 320),
      ctx = canvas.getContext("2d");
    ctx.fillStyle = "#f1eeff";
    ctx.fillRect(0, 0, 640, 320);
    for (let j = 0; j < 70; j++) {
      ctx.fillStyle = ["#5843da", "#a499f6", "#ffb588", "#229586"][(i + j) % 4];
      ctx.fillRect(
        9 * j,
        310,
        6,
        -(28 + Math.abs(Math.sin(j * 0.08 + i) * 239)),
      );
    }
    page.drawImage(await d.embedJpg(canvas.toDataURL("image/jpeg", 0.92)), {
      x: 32,
      y: 245,
      width: 376,
      height: 188,
    });
    for (let j = 0; j < 7; j++)
      page.drawRectangle({
        x: 32,
        y: 207 - j * 18,
        width: j % 3 === 2 ? 220 : 365,
        height: 5,
        color: rgb(0.84, 0.86, 0.9),
      });
    page.drawText("PARCEL PDF   /   SAMPLE ONLY", {
      x: 32,
      y: 34,
      size: 10,
      font,
      color: c,
    });
  }
  return new File([await d.save()], "Field notes.pdf", {
    type: "application/pdf",
  });
}
