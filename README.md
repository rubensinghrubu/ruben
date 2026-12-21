# Ruben — Cinematic Portfolio & Admin CMS

A full-stack, Vercel/cloud-ready **Next.js 15** portfolio website designed with a **dark cinematic studio** aesthetic to showcase **works**, **video edits** (both 16:9 widescreen and 9:16 vertical reels), **projects**, and **achievements**, complete with a protected **`/admin`** content management console.

## Key Features

- **Dark Cinematic Frontend**:
  - Editorial typography (`Space Grotesk`, `Instrument Serif`, `Inter`, `JetBrains Mono`), subtle film-grain texture, studio amber rim lighting.
  - Hero section with interactive **Showreel Theater** modal.
  - **Selected Works** gallery with tag filtering and lightbox detail modal.
  - **Video Edits** screening room supporting both direct uploaded videos (`MP4`, `WebM`, `MOV` with HTTP `Range` seeking & hover preview) and external embeds (**YouTube**, **Vimeo**, **Instagram Reels**, **Google Drive**).
  - **Projects** showcase with status badges (`Live`, `Open Source`, `In Progress`, `Archived`), live demo links, and source code links.
  - **Achievements & Recognition** honors ledger with optional proof/certificate images and verification links.
  - Shareable standalone item pages (`/items/[slug]`) with Open Graph metadata.
  - Editable **About**, **Skills**, **Stats**, **Contact**, and **Social Links**.
- **Protected `/admin` Studio CMS**:
  - Username & password login backed by salted `scrypt` password hashing, timing-safe verification, HMAC-SHA256 signed `HttpOnly` cookies, same-origin CSRF checks, and login rate limiting.
  - Create, edit, duplicate, publish/draft, star as featured, reorder (`↑`/`↓`), and delete items across all categories.
  - Drag-and-drop media uploads (images & videos) with live progress bar and live video embed preview.
  - Toggle which sections are visible on the public site.
  - Change admin username & password right inside `/admin` -> **Security & Cloud** (invalidates previous sessions).
  - One-click **JSON Backup Export & Import**.
- **Pluggable Cloud Architecture (Zero-Config Local Fallback)**:
  - **Database**: Auto-uses **Supabase Postgres** when `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are set; otherwise falls back to atomic local JSON (`data/portfolio.json`).
  - **Media Storage**: Auto-uses **Vercel Blob** (with direct browser-to-Blob client uploads for large HD video edits > 4.5 MB) when `BLOB_READ_WRITE_TOKEN` is set; otherwise **Supabase Storage**; otherwise local disk (`data/uploads/`, streamed with HTTP `206 Partial Content`).

## Quick Start (Local)

```bash
npm install
npm run dev
```

1. Open [http://localhost:3000](http://localhost:3000) to view the portfolio.
2. Open [http://localhost:3000/admin](http://localhost:3000/admin) to sign in using the credentials configured in `.env.local` (copy `.env.example` if creating from scratch).

## Deploying to Vercel

1. Push this repository to GitHub and import it into Vercel.
2. *(Recommended for persistent data)* Create a **Supabase** project and run [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor.
3. *(Recommended for large video uploads)* Enable **Vercel Blob** in your Vercel project storage tab.
4. Set Environment Variables in **Vercel -> Project Settings -> Environment Variables**:

```env
ADMIN_USERNAME=your-username
ADMIN_PASSWORD=your-strong-password
SESSION_SECRET=random-32-plus-char-secret

# Supabase (Database & optional media storage)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_STORAGE_BUCKET=portfolio-media

# Vercel Blob (preferred for large video edits > 4.5 MB)
BLOB_READ_WRITE_TOKEN=vercel_blob_rw_...
```

5. Deploy! If you ever lock yourself out after changing credentials inside `/admin`, set `ADMIN_FORCE_ENV_AUTH=true` in Vercel env vars to recover using `ADMIN_USERNAME` / `ADMIN_PASSWORD`.
