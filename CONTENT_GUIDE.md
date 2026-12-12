# Authoring the research site

Create a draft from a template before adding metadata and prose.

```sh
npm run new -- article efficient-transciphering
npm run check
npm run build
npm run preview
```

The CLI creates a new file and refuses to overwrite an existing one. It initializes a draft’s date with the computer’s current local timestamp and UTC offset. New CV events use the current local day. Review these dates against the actual publication, release, or event date before publishing. Templates copied by hand have example dates. `about` and `contact` accept only the singleton filename `main.md`.

## Content locations

| Type | Directory | Template | Purpose |
| --- | --- | --- | --- |
| About | `src/content/about/` | [about.md](templates/about.md) | Name, role, affiliation, headline, research interests, optional portrait, and biography |
| Contact | `src/content/contact/` | [contact.md](templates/contact.md) | Contact introduction, with email and profiles set in site configuration |
| Article | `src/content/articles/` | [article.md](templates/article.md) | Dated technical notes, tutorials, essays, and references |
| Publication | `src/content/publications/` | [publication.md](templates/publication.md) | Date, ordered authors, venue, type, status, and optional source links and verified BibTeX |
| Project | `src/content/projects/` | [project.md](templates/project.md) | Status, technology, links, methodology, and results |
| Artifact | `src/content/artifacts/` | [artifact.md](templates/artifact.md) | Artifact kind, release date, optional version, license, checksum, link, and availability |
| CV event | `src/content/cv/` | [cv-event.md](templates/cv-event.md) | Event title, category, known start and end, optional organization and location |
| Gallery album | `src/content/gallery/` | [gallery-album.md](templates/gallery-album.md) | One or more image sources, alternative text, and optional captions, credit, and image date |

Articles, publications, projects, artifacts, and galleries use `title`, `slug`, `summary`, and `date`. They accept `tags`, `cover`, `updatedAt`, `related`, and `draft`. The specific templates show the remaining fields and supported choices. Assets can include their native `width` and `height` in pixels. Both fields are required if either is supplied. Galleries can set a separate cover or use the first image as the cover. Use only a verified SHA-256 checksum in the form `sha256:<64 hex digits>`.

Choose a lowercase kebab-case slug and keep it stable after publication. Renaming a title leaves the URL unchanged. Use qualified related links such as `publications/example-paper`. Targets must exist. A target that is draft or scheduled will appear only after it becomes public. Remove or update incoming references before deleting a target.

## Dates and publication

Quote YAML date strings. Use `YYYY`, `YYYY-MM`, `YYYY-MM-DD`, or a full timestamp such as `2026-12-12T14:30:00+02:00`. Full timestamps require seconds and `Z` or an explicit numeric offset. CV start and end dates use year, month, or day precision. Use `ongoing: true` for an event continuing to the present and omit its end date. A missing end date with `ongoing: false` displays only the start.

The site displays timestamps in `Europe/Helsinki` using `en-GB` formatting. Partial values retain their precision. For sorting and release eligibility, a partial date uses the earliest instant of its known period in UTC. Equal sort dates are ordered by slug. Recent projects use `updatedAt` when present. RSS includes public articles with exact timestamps to preserve publication precision.

Use explicit `draft: false` to publish an entry. Drafts and future entries have no public listing or detail route. When a scheduled timestamp arrives, a subsequent build makes the entry public. Set `draft: true` to unpublish or remove its source file and update references. Git history or caches can retain previously committed or published material. Keep secrets and private records out of the repository.

## Markdown, math, and images

Begin body headings at level two. Use fenced code, GFM tables, footnotes, task lists, and ordinary Markdown links. Raw HTML is rendered as text. Use `$...$` for inline math and `$$...$$` on separate lines for display math. Escape dollar signs in literal currency. Code fences preserve literal math delimiters. KaTeX supports common LaTeX math notation and emits MathML. Full LaTeX packages and backslash-delimited math are outside this pipeline. Invalid math fails rendering. Use the [KaTeX supported functions](https://katex.org/docs/supported) reference for commands.

Use site-relative paths such as `/images/gallery/my-album/photo.webp` and `/files/slides.pdf`. Place approved files in the corresponding directory under `public/`. Local assets gain the deployment base automatically. Use meaningful alt text and supply actual image dimensions where available. To use external images, add a trusted HTTPS hostname to `allowedImageHosts`. Prefer optimized local photos and strip location metadata before adding them.

Paste verified BibTeX verbatim into a YAML literal block. The site provides a file download and copy control. Add a public CV PDF as `public/cv/hossein-abdinasibfar-cv.pdf` or change `cvPath` in the site configuration. Both PDF actions appear when the file is present.

The local fictional fixtures exercise a populated site. Use `npm run build:demo` to build them into `dist-demo/`. Production builds only load `src/content/`.
