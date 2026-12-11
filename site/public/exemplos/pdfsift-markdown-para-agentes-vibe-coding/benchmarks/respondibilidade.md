## Respostas por pergunta e PDF

| Pergunta | Produtor | pdfsift | pdftotext | pdftotext -layout |
|---|---|---|---|---|
| ks-lista-ordenada | chrome | intact | split (sem marcador de lista) | intact |
| ks-lista-ordenada | libreoffice | intact | split (sem marcador de lista) | intact |
| ks-lista-ordenada | pandoc-lualatex | intact | split (sem marcador de lista) | intact |
| ks-lista-ordenada | pandoc-typst | intact | intact | intact |
| ks-tabela-typst | chrome | intact | split (linha da tabela partida) | intact |
| ks-tabela-typst | libreoffice | intact | split (linha da tabela partida) | intact |
| ks-tabela-typst | pandoc-lualatex | intact | split (linha da tabela partida) | intact |
| ks-tabela-typst | pandoc-typst | intact | split (linha da tabela partida) | intact |
| ht-soja-sc | chrome | intact | split (linha da tabela partida) | split (linha da tabela partida) |
| ht-soja-sc | libreoffice-tagged | intact | split (linha da tabela partida) | intact |
| ht-soja-sc | libreoffice | intact | split (linha da tabela partida) | intact |
| ht-soja-sc | pandoc-lualatex | intact | split (linha da tabela partida) | split (linha da tabela partida) |
| ht-soja-sc | pandoc-typst | intact | split (linha da tabela partida) | intact |
| ht-recife-julho | chrome | intact | intact | intact |
| ht-recife-julho | libreoffice-tagged | intact | split (linha da tabela partida) | intact |
| ht-recife-julho | libreoffice | intact | split (linha da tabela partida) | intact |
| ht-recife-julho | pandoc-lualatex | intact | split (linha da tabela partida) | intact |
| ht-recife-julho | pandoc-typst | intact | split (linha da tabela partida) | intact |
| ht-etapa-3 | chrome | intact | split (linha da tabela partida) | missing |
| ht-etapa-3 | libreoffice-tagged | intact | missing | missing |
| ht-etapa-3 | libreoffice | intact | missing | missing |
| ht-etapa-3 | pandoc-lualatex | intact | split (linha da tabela partida) | missing |
| ht-etapa-3 | pandoc-typst | intact | missing | missing |
| ht-margem-liquida | chrome | intact | split (linha da tabela partida, contexto antes ausente/fora de ordem) | split (linha da tabela partida, contexto antes ausente/fora de ordem) |
| ht-margem-liquida | libreoffice-tagged | intact | split (linha da tabela partida, contexto antes ausente/fora de ordem) | split (linha da tabela partida, contexto antes ausente/fora de ordem) |
| ht-margem-liquida | libreoffice | intact | split (linha da tabela partida, contexto antes ausente/fora de ordem) | split (linha da tabela partida, contexto antes ausente/fora de ordem) |
| ht-margem-liquida | pandoc-lualatex | intact | split (linha da tabela partida, contexto antes ausente/fora de ordem) | split (linha da tabela partida, contexto antes ausente/fora de ordem) |
| ht-margem-liquida | pandoc-typst | intact | split (linha da tabela partida, contexto antes ausente/fora de ordem) | intact |
| tc-continuacao-coluna | chrome | intact | split (resposta partida entre linhas) | split (resposta partida entre linhas) |
| tc-continuacao-coluna | libreoffice-tagged | intact | intact | missing |
| tc-continuacao-coluna | libreoffice | intact | intact | missing |
| tc-continuacao-coluna | pandoc-lualatex | intact | split (resposta partida entre linhas) | split (resposta partida entre linhas) |
| tc-continuacao-coluna | pandoc-typst | intact | split (resposta partida entre linhas) | split (resposta partida entre linhas) |
| tc-secao-u00ad | chrome | intact | intact | split (título não isolado) |
| tc-secao-u00ad | libreoffice-tagged | intact | intact | split (resposta partida entre linhas) |
| tc-secao-u00ad | libreoffice | intact | intact | split (resposta partida entre linhas) |
| tc-secao-u00ad | pandoc-lualatex | intact | split (título não isolado) | split (título não isolado) |
| tc-secao-u00ad | pandoc-typst | intact | intact | split (título não isolado) |
| ax-meanflowse-wer | — | intact | split (linha da tabela partida) | intact |
| ax-dewey-terceiro | — | intact | intact | split (sem marcador de lista) |
| ax-dcase-park | — | intact | split (linha da tabela partida) | split (linha da tabela partida) |
| ax-dcase-restricao | — | intact | split (sem marcador de lista) | split (contexto antes ausente/fora de ordem) |
| usgs-criterio-3 | — | intact | intact | intact |
| usgs-url-mapa | — | intact | split (resposta partida entre linhas) | missing |

## Resumo (44 pares pergunta × PDF)

| Ferramenta | intacta | partida | ausente |
|---|---:|---:|---:|
| pdfsift | 44 (100%) | 0 | 0 |
| pdftotext | 10 (22%) | 31 | 3 |
| pdftotext -layout | 19 (43%) | 17 | 8 |

## Tamanho da saída

| PDF | pdfsift (chars) | pdftotext (chars) | pdftotext -layout (chars) |
|---|---:|---:|---:|
| generated/hard-tables/out/chrome.pdf | 5246 | 4780 | 8052 |
| generated/hard-tables/out/libreoffice-tagged.pdf | 5195 | 4406 | 6554 |
| generated/hard-tables/out/libreoffice.pdf | 5425 | 4406 | 6554 |
| generated/hard-tables/out/pandoc-lualatex.pdf | 5559 | 4572 | 6754 |
| generated/hard-tables/out/pandoc-typst.pdf | 5238 | 4512 | 5738 |
| generated/kitchen-sink/out/chrome.pdf | 3524 | 3582 | 5398 |
| generated/kitchen-sink/out/libreoffice.pdf | 3530 | 3207 | 3887 |
| generated/kitchen-sink/out/pandoc-lualatex.pdf | 3536 | 3228 | 3776 |
| generated/kitchen-sink/out/pandoc-typst.pdf | 3551 | 3230 | 3680 |
| generated/two-columns/out/chrome.pdf | 6868 | 7200 | 9199 |
| generated/two-columns/out/libreoffice-tagged.pdf | 6907 | 6753 | 8779 |
| generated/two-columns/out/libreoffice.pdf | 6900 | 6753 | 8779 |
| generated/two-columns/out/pandoc-lualatex.pdf | 6876 | 6980 | 7619 |
| generated/two-columns/out/pandoc-typst.pdf | 6877 | 6843 | 8001 |
| third-party/arxiv/2502.12447v3.pdf | 40205 | 40358 | 52365 |
| third-party/arxiv/2509.09931v1.pdf | 11241 | 10897 | 18841 |
| third-party/arxiv/2509.23299v2.pdf | 23683 | 22635 | 31914 |
| third-party/usgs/fs20243057.pdf | 8353 | 8163 | 11283 |
| **total** | **158714** (≈39678 tokens) | **152505** (≈38126 tokens) | **207173** (≈51793 tokens) |
