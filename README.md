# TriviArt

Pick a category and get three answers right to reveal a second particle drawing. The quiz reads Open Trivia DB. The background and win animation run locally on Canvas and respect reduced motion.

Use Node 24 and pnpm 10.29.3. Run `pnpm install --frozen-lockfile`, then `pnpm dev` to develop. Run `pnpm build` to generate the Netlify site in `dist/` and `pnpm start` to preview the production build.

Install Chromium once with `pnpm exec playwright install chromium`. Use `pnpm build && pnpm test` for mobile and desktop journeys. Tests intercept trivia requests and block remote analytics.

The production hostname loads Umami unless the URL contains the `test` query parameter. The tracker respects Do Not Track and excludes query strings. The first question records Quiz started. The third correct answer records Quiz won. Neither event includes questions or answers.
