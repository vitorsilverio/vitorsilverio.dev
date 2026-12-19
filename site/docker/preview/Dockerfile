# Prévia do site (scripts/preview-serve.ts e preview-build.ts). Contexto de build: site/ (veja o compose).
# Sem dependências npm no servidor; o "construtor" instala as do site (npm ci) num volume.
FROM node:24.17-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY scripts/package.json ./scripts/
COPY scripts/preview-serve.ts scripts/preview-build.ts ./scripts/
COPY scripts/lib/preview.ts ./scripts/lib/
# /out (build servido) e /work (cópia de trabalho; node_modules em volume) pertencem ao usuário node.
RUN mkdir -p /out /work/site/node_modules /work/DOCS && chown -R node:node /out /work
USER node
EXPOSE 4500
CMD ["node", "scripts/preview-serve.ts"]
