# Development image for the web app. compose.yaml mounts the whole repository,
# because the pnpm workspace and its lockfile live at the root.
FROM node:24-slim AS dev

# Keep in step with "packageManager" in the root package.json.
ARG PNPM_VERSION=12.30.1

# The node image already has a "node" user with UID and GID 1000.
RUN npm install --global "pnpm@${PNPM_VERSION}" \
    && mkdir -p /repo/node_modules /repo/web/node_modules \
    && chown -R node:node /repo

USER node
WORKDIR /repo

EXPOSE 5173
CMD ["sh", "-c", "pnpm install && pnpm --filter web dev --host 0.0.0.0"]
