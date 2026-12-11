#!/bin/sh
# Reproduz os comandos do artigo. Precisa de pdfsift 1.2.0 no PATH (npx/uvx
# também servem: troque "pdfsift" por "npx -y @vitorsilverio/pdfsift") e, para as
# comparações, do pdftotext 4.00 (Xpdf). Os PDFs de pdfs/ são públicos:
#   fw9.pdf        Formulário W-9 do IRS (domínio público)
#   p60-279.pdf    Relatório P60-279 do Census (domínio público)
#   arborizacao.pdf  artigo do Zenodo, CC BY 4.0
#   colunas.pdf    PDF de teste de duas colunas, gerado pelo Chrome
# Os benchmarks completos rodam a partir de um clone do repositório do pdfsift
# (https://github.com/vitorsilverio/pdfsift):
#   python -I evals/answerability.py --out respondibilidade.md
#   python -I evals/third_party.py   --out terceiros.md
# O experimento com agentes (evals/agents/) precisa do OpenCode e de cotas dos
# modelos gratuitos; o registro de cada rodada está em evals/agents/diario.md.
cd "$(dirname "$0")/pdfs"
pdfsift --version
pdfsift info colunas.pdf
pdfsift colunas.pdf --no-images
pdfsift toc fw9.pdf
pdfsift fw9.pdf --pages 4 --no-images
pdfsift fw9.pdf --pages 99; echo "exit=$?"
# find: página, seção e a linha da tabela com o cabeçalho; "printed" é o número impresso
pdfsift find p60-279.pdf Gini 1996 --pages 40
pdftotext -layout -f 40 -l 40 p60-279.pdf - | grep "^1996"
pdfsift find arborizacao.pdf "Dypsis decaryi"
pdftotext -layout arborizacao.pdf - | grep -A1 "^Dypsis decaryi"
# tabela que continua na página seguinte: um pedaço por página
pdfsift arborizacao.pdf --pages 6-7 --no-images | grep -B4 -A4 "page: 7"
pdfsift info p60-279.pdf
pdfsift mcp < ../mcp-in.jsonl
