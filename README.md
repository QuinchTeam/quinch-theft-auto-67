<p align="center">
  <img src="client/public/quinch-theft-auto-67.webp" alt="Quinch Theft Auto 67" width="260">
</p>

<p align="center">An ai-slop open-world game.</p>

<p align="center"><a href="https://quinch-theft-auto-67.quinchy.dev">Play online</a> · <a href="docs/hosting.md">Hosting guide</a></p>

## Run locally

Use Node.js 22.13+ and pnpm 10.29.3. Start Docker first.

```sh
pnpm install --frozen-lockfile
pnpm db:start
pnpm exec supabase migration up
pnpm dev
```

Select **Create account** at [127.0.0.1:5173](http://127.0.0.1:5173).

## Screenshots

<p align="center">
  <img src="docs/screenshots/bonifacio-global-city.webp" alt="Shabu beside an orange coupe on Fifth Avenue in Bonifacio Global City" width="49%">
  <img src="docs/screenshots/baguio.webp" alt="Shabu sprinting down Session Road in Baguio with his sword drawn" width="49%">
  <br>
  <img src="docs/screenshots/pantalan.webp" alt="Shabu drawing his bow on the riverside boardwalk in Pantalan" width="49%">
  <img src="docs/screenshots/smokey-mountain.webp" alt="Shabu looking out over the skyline from Smokey Mountain" width="49%">
</p>
