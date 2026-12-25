# Cost Nimbus

Cloud cost intelligence and optimization. Live at **https://costnimbus.com** (custom domain; also reachable at costnimbus.vercel.app).

## What's on the site

- **38 published articles** on cloud cost optimization and security operations, 16 of them in the Security category. RSS feed, sitemap, and llms.txt / llms-full.txt are generated at build time.
- **10 interactive calculators** — NAT Gateway, object storage (S3 vs R2 vs Backblaze), managed database TCO, AWS vs Azure vs GCP, serverless, EC2 pricing, EBS volumes, CDN costs, FinOps maturity, SIEM cost.
- **/tools** — side-by-side comparison of 22 AI SOC, SOAR, and SIEM platforms.
- **/consulting** — cloud cost consulting with published pricing ($2,500–$5,000 engagements, $300–$500/hr).
- **/playbooks** — in-browser viewer for the 15 machine-readable incident response playbooks from [soc-playbooks](https://github.com/cramir/soc-playbooks).
- **Newsletter** — email signup form on the site.

## Content pipeline

Keep unpublished work outside the repository. Add only approved Markdown articles to `src/content/`. Include a title and the usual frontmatter fields for description, publication date, author, tags, category and reading time. A missing draft flag or an explicit false value means the article may be published.

Run `npm run check:staged` before committing to check the exact files in the Git index. The build checks the files on disk and stops on a draft or ambiguous flag. Build checks run after a push, so they cannot protect a file already committed to Git.

The build regenerates `public/feed.xml`, `public/llms.txt` and `public/llms-full.txt`, then verifies article membership in the static routes, sitemap, RSS and both text exports.

## Tech Stack

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS
- Deployed on Vercel

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Deployment

Deployed automatically via Vercel on pushes to `master`.

---

Built by engineers, for engineers.
