FROM oven/bun:1.3.5 AS app
WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .
ENV NODE_ENV=production
ENV VITE_BASE_PATH=/
RUN bun run lint && bun run build

EXPOSE 8080
CMD ["bun", "run", "start"]
