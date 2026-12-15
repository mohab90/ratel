FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/admin ./apps/admin
COPY packages ./packages
RUN npm ci --workspaces --include-workspace-root
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN npm run build --workspace=@retel/admin

FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/apps/admin/.next ./.next
COPY --from=build /app/apps/admin/public ./public
COPY --from=build /app/apps/admin/package.json ./
COPY --from=build /app/node_modules ./node_modules
EXPOSE 3001
CMD ["npm", "start"]

