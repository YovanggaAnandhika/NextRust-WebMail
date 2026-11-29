FROM oven/bun:1.4-alpine AS builder
WORKDIR /home/app
COPY frontend/package.json frontend/bun.lock* ./
RUN bun install --frozen-lockfile || bun install
COPY frontend ./
COPY backend/proto /home/proto
RUN bun run build

FROM node:22-alpine AS runner
WORKDIR /home/app
ENV NODE_ENV=production
COPY --from=builder /home/app/.next/standalone ./
COPY --from=builder /home/app/.next/static ./.next/static
COPY --from=builder /home/app/public ./public
COPY --from=builder /home/proto /home/proto
ENV PROTO_DIR=/home/proto
EXPOSE 3000
CMD ["node", "server.js"]
