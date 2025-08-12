FROM node:20-alpine

ENV NODE_ENV=development \
    NEXT_TELEMETRY_DISABLED=1 \
    CHOKIDAR_USEPOLLING=1

WORKDIR /app

# Install build tools needed by some npm deps
RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json* yarn.lock* pnpm-lock.yaml* ./

# Prefer npm if lockfile exists; fallback to yarn
RUN if [ -f package-lock.json ]; then npm ci; \
    elif [ -f yarn.lock ]; then yarn install --frozen-lockfile; \
    elif [ -f pnpm-lock.yaml ]; then npm i -g pnpm && pnpm i --frozen-lockfile; \
    else npm i; fi

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]


