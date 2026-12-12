# Hossein Abdinasibfar · Research terminal

A static Astro site for applied cryptography research. Pages are rendered from Markdown and deployed to GitHub Pages. Search runs locally in the browser.

## Local development

Use Node 24.16.0 from [.nvmrc](.nvmrc) and npm.

```sh
npm ci
npm run dev
npm run check
npm test
npm run build
npm run preview
```

The development server shows live content edits. Use the built preview for Pagefind, which indexes the generated HTML during `npm run build`.

```sh
npx playwright install chromium --only-shell
npm run test:e2e
```

The browser suite builds production and fictional demo variants at root and nested paths. Screenshots appear under `test-results/screenshots/`. View the HTML report with `npx playwright show-report`. On Linux CI, install browser dependencies with `npx playwright install --with-deps chromium --only-shell`.

Use `npm run build:demo` then `npm run preview -- --outDir dist-demo` to preview a populated site. Demo records are fictional and the preview carries a visible banner. Its output folder is separate from the Pages artifact.

## Publishing content

See [CONTENT_GUIDE.md](CONTENT_GUIDE.md) for collection templates, dates, assets, and the CV. The contact links and account information live in [src/config/site.ts](src/config/site.ts). The initial biography, role, affiliation, and research topics are editable seed content from the specification. Review them before launch.

## GitHub Pages

In the repository settings, choose **Pages → Build and deployment → Source → GitHub Actions**. The workflow validates the default branch and uploads only the production `dist/` directory. Pull requests run CI. The workflow currently listens for pushes to `main`; update the branch filter if the default branch changes.

For local or alternate deployment, set `SITE_URL` to the origin and `BASE_PATH` to the deployment path, such as `/research/`. The GitHub Actions build reads both from GitHub Pages configuration. Without overrides, the origin is `https://hosseinabdinf.github.io` and the base is `/`. Set the same environment variables for a nested preview. The RSS, sitemap, public assets, and search use the configured origin and base.

The styles use system fonts. KaTeX’s stylesheet and fonts are bundled locally. Astro telemetry is disabled by the project’s command wrappers. The browser only contacts external share services if a reader selects one of their links.

## Dependency audit

The lockfile shares the patched KaTeX version across the Markdown parser and renderer. The December 2026 audit reports four moderate package findings in Astro’s build-time SVG optimizer chain, arising from three css-what advisories. SVGs are checked-in site graphics. Review the Astro and SVGO dependency chain when a compatible update ships. [Selector handling](https://github.com/advisories/GHSA-4x64-245j-54h4), [Parser depth](https://github.com/advisories/GHSA-2xp8-p559-r942), [Serializer depth](https://github.com/advisories/GHSA-9j36-46c5-8qff)
