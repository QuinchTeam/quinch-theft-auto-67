FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
RUN npm install --global pnpm@10.29.3
COPY package.json pnpm-lock.yaml prisma7.config.ts ./
COPY prisma ./prisma
RUN pnpm install --frozen-lockfile
COPY tsconfig*.json vite.config.ts ./
COPY server ./server
COPY cloudflare ./cloudflare
COPY shared ./shared
COPY client ./client
COPY scripts/assets ./scripts/assets
RUN pnpm build && pnpm prune --prod --ignore-scripts

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=2567
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
EXPOSE 2567
CMD ["node", "dist/server/index.js"]
