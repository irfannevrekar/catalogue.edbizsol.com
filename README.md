# Euro Digital Technologies: Digital Experience Catalogue

Next.js (App Router), TypeScript, Tailwind CSS, Motion, three.js and Lucide.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

Set `NEXT_PUBLIC_SITE_URL` (for example `https://example.com`) when building for production, so share
images and the canonical address are correct. On Vercel this is detected automatically.

## Editing the catalogue

Everything lives in `src/data/catalogue.ts`.

**Launch a coming-soon experience:** set its `url` and change `status` to `"live"`.

**Add an experience:** append an entry with the next `order` and put its images in
`public/experiences/<id>/`. Numbering, hero sequence, viewer and security headers follow from the data.

Every exhibit has the same layout: a full-screen image with the text over its lower half. Pick an image that
shows the category, with its subject in the upper half.

| Image | Size | Used for |
| --- | --- | --- |
| `thumbnail` | at least 1920 x 1200, up to 2400 wide | The exhibit |
| `frames` (optional) | same | What appears as the pointer moves across the exhibit |
| `heroImage` | 1024 x 1024 | One side of the 3D cube in the hero (`src/lib/cube.ts`, three.js) |
| `tall` (optional) | about 1060 x 1840 | The exhibit on phones, if the wide image crops badly |

**Footer:** services and contact details are in `src/data/company.ts`.

## The full-screen viewer

`ExperienceProvider` runs opening and closing; `Viewer` holds the iframe. The iframe exists only while an
experience is open. Back to Catalogue, the close icon, Escape and the browser's Back button all close it.

**If a site refuses to be embedded,** `/api/embed-check/<id>` reads its `X-Frame-Options` and
`frame-ancestors` headers and the viewer shows an error state. To allow embedding, that site should send:

```
Content-Security-Policy: frame-ancestors 'self' https://<catalogue-domain>
```

**Escape inside an embedded site.** Browsers send key presses to whichever page has focus, so once a visitor
clicks into an embedded site, Escape goes there. Adding this to each destination site closes the gap:

```html
<script>
  if (window.parent !== window)
    addEventListener("keydown", (e) => {
      if (e.key === "Escape") parent.postMessage("edt:close", "https://<catalogue-domain>");
    });
</script>
```
