# Sanele’s Love Galaxy

This is a standalone React and Vite website for Sanele’s birthday. The repository contains the site code, seven personal photo memories, and the looping birthday soundtrack. It has no database, backend service, API keys, or environment variables.

## Run locally

Install Node.js 20 or later, then run:

```bash
npm install
npm run dev
```

Open the local address printed by Vite. Run `npm run build` before deployment to check the production build.

## Publish with GitHub and Vercel

Create an empty GitHub repository, open a terminal in this folder, and run:

```bash
git init
git add .
git commit -m "Add Sanele birthday Love Galaxy"
git branch -M main
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```

In Vercel, choose **Add New → Project**, import this GitHub repository, and deploy. The included `vercel.json` already sets the install command, build command, and `dist` output directory.

## Personal content

Edit `client/src/content.ts` to change Sanele’s name, birthday message, wishes, love letter, music file, or photo list. All deployable media is stored under `client/public/assets/` and is referenced using `/assets/...` paths.
