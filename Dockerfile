FROM node:22-alpine AS dependencies
WORKDIR /workspace
COPY package.json package-lock.json ./
COPY backend/package.json backend/package.json
COPY frontend-ui/package.json frontend-ui/package.json
RUN npm ci --include=dev

FROM node:22-alpine AS build
WORKDIR /workspace
COPY --from=dependencies /workspace/node_modules ./node_modules
COPY package.json package-lock.json tsconfig.base.json ./
COPY frontend-ui ./frontend-ui
ARG NEXT_PUBLIC_HR_API_URL=http://localhost:3001
ENV NEXT_PUBLIC_HR_API_URL=$NEXT_PUBLIC_HR_API_URL
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID=
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID
RUN npm run build --workspace @peoplesphere/frontend-ui

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /workspace
COPY --from=build /workspace/frontend-ui/.next/standalone ./
COPY --from=build /workspace/frontend-ui/.next/static ./frontend-ui/.next/static
EXPOSE 3000
CMD ["node", "frontend-ui/server.js"]