# Build a single-version StoreKit documentation site from the repository root.
FROM --platform=$BUILDPLATFORM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS build
WORKDIR /workspace

COPY package.json package-lock.json ./
COPY docs/package.json docs/package.json
COPY packages/objects/package.json packages/objects/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/history/package.json packages/history/package.json
COPY packages/core/package.json packages/core/package.json
COPY packages/registry/package.json packages/registry/package.json

RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build:site

FROM nginx:1.30.9-alpine@sha256:83cc137be6094da4a311e2882a048eb15d463ff06250f4c05dd611d27468bdce
COPY docs/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /workspace/docs/dist/ /usr/share/nginx/html/

USER 101:101
EXPOSE 8080
ENTRYPOINT ["nginx", "-g", "daemon off;"]