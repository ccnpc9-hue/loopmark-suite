# Parcel PDF

Open [public/index.html](public/index.html) in a current desktop Chrome or Edge browser. That one file contains the UI, PDF libraries and notices. No server, account, CDN, telemetry or paid API is required. Reloading clears the workspace.

## Try it

Choose **Try a sample packet** and **Prepare PDFs**. The first two pages stay together, the third ends a part, and the 100 KB cap is checked on each serialized PDF. Select **One PDF under a limit** if the destination accepts only one file. Start with compression off. A failed limit check never silently removes pages.

Use the page selectors for Keep with next or Cut here. The boundary belongs to the page on its left. Check it after moving a page. The layout history supports the most recent 25 edits. Mode changes do not erase the saved boundaries. Merge and fixed counts ignore boundaries. For extraction, select a range and press Keep only.

## Local development

From the repository root, run `npm ci --prefix .test-tools` for the Chrome test driver. From this folder run `npm ci`, `npm run build`, then `npm test`. Chrome must be installed. The test uses only generated materials and puts results under ignored qa/. The public folder is the only deployment artifact. The library code is bundled locally from pdf-lib, PDF.js and fflate. See Help for third-party notices.

## Limits and fidelity

50,000,000 bytes and 120 pages per editing session. Clear files to free the input allowance. Each picture is re-encoded as a JPEG on white, up to 3,000 px on the long side. Original PDF pages use page copying by default. This does not preserve every document-level feature, attachment, link or accessibility structure. Use plain unsigned PDFs. Detected encrypted files, portfolios, AcroForms and certification permissions are rejected. The tool is not a signature validator, sanitizer or secure redaction tool.

A decimal KB is 1,000 bytes. Size splitting tests groups using serialized output. The algorithm does not guarantee the smallest possible number of parts. Output checks cover byte length and page count, not visual equivalence or acceptance by a third-party portal. Image compression can discard text, links and line detail and may increase size. Compare with the original. Some specialist encodings or fonts may not render correctly. Complex documents may exceed device memory even within the input limit.

## Local checks

Chrome desktop with 1360, 390 and 320 CSS-pixel layouts. Six sample pages fit in four PDFs under 100 KB each. Linked-page overflow, impossible single-file target, ZIP contents, page movement, rotation, range extraction, deletion, undo, custom splits, two-PDF merge, PNG input, corrupt input, over-limit input and a generated form were exercised. The browser test observed no HTTP or HTTPS requests. Poppler verified output page counts and rendered selected files, including Chinese text. The [live page](https://parcel-pdf.loopmark-tools.workers.dev/) was also tested via HTTPS in Chrome. Run `node check.cjs --live` from this directory to compare the deployed HTML to the local build, check the security header, then simulate an offline browser for all processing tests. There was no physical mobile device test. Cloudflare handles normal page requests. Document contents, file names and processed results stay local. The page contains no analytics, and the CSP blocks network connections and form submissions.
