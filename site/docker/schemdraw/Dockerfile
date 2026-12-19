# Imagem do schemdraw para os esquemas elétricos dos artigos (cercas `circuito` e `componente`).
#
# Lê o código do desenho pela stdin e escreve o SVG na stdout (ver desenha.py).
# Roda sem rede, com sistema de arquivos somente leitura e sem root:
#   docker run --rm -i --network none --read-only --user 10001:10001 vitorsilverio-schemdraw:0.23 <estilo>
#
# Versões fixas (conferidas no PyPI em 2026-12-19):
#   schemdraw 0.23, licença MIT, requer Python >= 3.9 (sem matplotlib: usa o backend SVG próprio)
#   Python 3.13 (imagem oficial python:3.13-slim-bookworm)
# Ao subir a versão do schemdraw, mude também VERSAO_SCHEMDRAW em scripts/lib/circuito.mjs:
# ela entra no hash do cache e invalida os SVGs antigos.
FROM python:3.13-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1

RUN pip install schemdraw==0.23 \
 && useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin esquema

COPY desenha.py /app/desenha.py

USER 10001:10001
WORKDIR /app
ENTRYPOINT ["python", "-I", "/app/desenha.py"]
