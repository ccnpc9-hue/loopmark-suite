# Loopmark Suite

Seven browser tools and a Chinese-language survival game, **星烬双生 (Ember & Aether)**. Each project has a separate entry point and can run locally without an account. Calculations, lists and subtitles stay in the browser.

| Project | Local entry | Live |
| --- | --- | --- |
| Parcel PDF · local processing, no uploads or analytics | [PDF](pdf/public/index.html) | [Open](https://parcel-pdf.loopmark-tools.workers.dev/) |
| Loopmark · knitting decreases | [site](site/index.html) | [Open](https://knit.loopmark-tools.workers.dev/) |
| Rowpair · compare lists | [lists](lab/lists/public/index.html) | [Open](https://lists.loopmark-tools.workers.dev/) |
| Listenline · audiobook planner | [listen](lab/listen/public/index.html) | [Open](https://listen.loopmark-tools.workers.dev/) |
| Framewise · picture spacing | [frames](lab/frames/public/index.html) | [Open](https://frames.loopmark-tools.workers.dev/) |
| Crumbscale · cake pan conversion | [bake](lab/bake/public/index.html) | [Open](https://bake.loopmark-tools.workers.dev/) |
| Cuecheck · subtitle timing | [sync](lab/sync/public/index.html) | [Open](https://sync.loopmark-tools.workers.dev/) |
| 星烬双生 · v0.3.0 | [game](magic/index.html) | [Play](https://magic.loopmark-tools.workers.dev/) |

## Run locally

Clone or download the repository and open any local entry in a browser. For the game, use desktop Chrome or Edge. See the [Chinese game guide](magic/README.md) for controls and offline packaging.

## Build and test

Use a current Node.js release and Chrome. Run from the repository root.

```sh
npm ci --prefix .test-tools
node lab/build.cjs
npm ci --prefix pdf
npm run build --prefix pdf
npm test --prefix pdf
node test.cjs
node lab/test.cjs
node magic/tools/stage.cjs
node magic/check.cjs
```

Edit the five generated tools in `lab/*.cjs`, `lab/*.js` and `lab/base.css`. Rebuild to update their public directories. The knitting tool lives in `site/`. The game has its own source, tests and build scripts in `magic/`. Run `node magic/tools/pack.cjs` to create the standalone game HTML. Large videos and generated offline bundles are excluded.

## Hosting and privacy

The eight Wrangler configurations are independent. Publishing this repository does not deploy anything. For your own hosting, update the canonical host in `observe/prepare.cjs`, rebuild, and use your own Cloudflare project names. Serve only the chosen site's static directory.

The six original tools include an optional first-party counter for the December 2026 trial. It counts visits, successful custom submissions and selected actions by day and source category. It skips local files and supports `?no_count=1`. The Worker report endpoint stays locked unless you configure `REPORT_SHA256` with the uppercase SHA-256 hex digest of your own random 64-character uppercase hexadecimal report key. Keep credentials, report exports and site verification settings out of Git.

## License

The original source code and project-owned game artwork in this repository are available under the [MIT License](LICENSE). Third-party dependencies retain their own licenses.
