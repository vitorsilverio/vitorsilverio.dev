# Leitor privado de rascunhos (scripts/leitor.ts). Contexto de build: site/ (veja o compose).
FROM node:24.17-alpine
ENV NODE_ENV=production LEITOR_EM_CONTAINER=1 LEITOR_PROXIMOS=/dados/proximos-artigos LEITOR_DOCS=/dados/DOCS
WORKDIR /app
# Única dependência de runtime, na mesma versão de site/package.json.
RUN npm install --no-save --no-audit --no-fund --ignore-scripts marked@18.0.11 && npm cache clean --force
COPY scripts/package.json scripts/leitor.ts ./scripts/
COPY scripts/lib/leitor.ts scripts/lib/qr.ts scripts/lib/preview.ts ./scripts/lib/
COPY --chmod=755 docker/leitor/vigia.sh ./vigia.sh
USER node
EXPOSE 4400
# vigia.sh: sai com erro se a rede do tailscale for trocada (reinício dele); o restart do Docker recupera.
CMD ["./vigia.sh"]
