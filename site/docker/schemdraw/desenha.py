"""Lê código schemdraw pela stdin e escreve o SVG na stdout.

Uso: desenha.py [iec|ansi]
O código usa `d` (schemdraw.Drawing) e `elm` (schemdraw.elements). Erros vão para a
stderr e o código de saída é diferente de zero.
"""
import sys

import schemdraw
import schemdraw.elements as elm

estilo = sys.argv[1] if len(sys.argv) > 1 else "iec"
if estilo not in ("iec", "ansi"):
    sys.exit(f"estilo desconhecido: {estilo} (use iec ou ansi)")

# IEC 60617 (europeu/brasileiro) ou IEEE/ANSI (americano), como o schemdraw documenta.
elm.style(elm.STYLE_IEC if estilo == "iec" else elm.STYLE_IEEE)
# Texto como <text> (não path) e fonte genérica, para o SVG seguir a fonte da página.
schemdraw.config(fontsize=14, font="sans-serif", color="black", bgcolor="none", lw=2)
schemdraw.use("svg")
schemdraw.svgconfig.text = "text"

d = schemdraw.Drawing(show=False)
exec(compile(sys.stdin.read(), "<circuito>", "exec"), {"d": d, "elm": elm, "schemdraw": schemdraw})
sys.stdout.buffer.write(d.get_imagedata("svg"))
