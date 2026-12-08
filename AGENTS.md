<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# GitHub Auto-Push Requirement
Whenever you complete code changes, features, or bug fixes for the user:
1. Verify the project builds cleanly (`cmd /c "npm run build"`).
2. Automatically stage and commit all modifications with a clear, concise commit message.
3. Automatically push changes to GitHub (`git push origin main`).
4. Ensure the remote repository is always up-to-date.

