# Croissant website

Standalone React, Vite, Tailwind CSS and Framer Motion marketing site.

## Local development

Use Node.js 22.12 or newer and pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
pnpm preview
```

## Cloudflare Pages

Set the project root directory to `website`, the build command to `pnpm build`, and the output directory to `dist`. Set the Node version to 24 if needed. The site is static and requires no environment secrets.

Edit `src/siteConfig.ts` to replace copy, branding, screenshots, repository and download URLs. Empty download URLs are shown as unavailable. The island is an interactive illustration, and does not play real audio.

The original reference recordings are not part of this project or its build.
