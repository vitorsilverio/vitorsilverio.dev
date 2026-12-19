#!/bin/sh
# Roda o leitor e encerra com erro se a rede compartilhada com o contêiner "tailscale" morrer.
# Quando o tailscale reinicia, o Docker cria uma rede nova e remove a interface eth0 da antiga;
# este contêiner ficaria preso nela. Sair faz a política "restart" recriar a ligação com a rede atual.
node scripts/leitor.ts &
pid=$!
trap 'kill "$pid" 2>/dev/null; exit 143' TERM INT
while kill -0 "$pid" 2>/dev/null; do
  if ! grep -q 'eth0' /proc/net/dev; then
    echo "[vigia] rede do tailscale sumiu; saindo para o Docker reiniciar" >&2
    kill "$pid" 2>/dev/null
    exit 1
  fi
  sleep 3
done
wait "$pid"
