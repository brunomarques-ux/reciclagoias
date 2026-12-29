# Troca os ícones de fonte por SVG nos HTMLs que vão para o Figma, para chegarem como vetor.
# Uso: python icones-em-svg.py <pasta dos html>   (rodar na raiz do projeto)
import re, sys, glob, os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
f = TTFont('node_modules/@mdi/font/fonts/materialdesignicons-webfont.ttf')
glifos, mapa = f.getGlyphSet(), f.getBestCmap()
em, sobe = f['head'].unitsPerEm, f['hhea'].ascent
css = open('node_modules/@mdi/font/css/materialdesignicons.css', encoding='utf8').read()
codigo = dict(re.findall(r'\.(mdi-[\w-]+)::before \{\s*content: "\\([0-9A-F]+)"', css))
def svg(nome):
    p = SVGPathPen(glifos); e = 24 / em
    glifos[mapa[int(codigo[nome], 16)]].draw(TransformPen(p, (e, 0, 0, -e, 0, sobe * e)))
    return f'<svg width="1em" height="1em" viewBox="0 0 24 24"><path fill="currentColor" d="{p.getCommands()}"/></svg>'
for arq in glob.glob(os.path.join(sys.argv[1], '*.html')):
    s = open(arq, encoding='utf8').read()
    s = re.sub(r'\.mdi-[\w-]+::before \{ content: [^}]*\}', '', s)
    n = 0
    def troca(m):
        global n
        nome = next((c for c in m[1].split() if c in codigo), None)
        if not nome: return m[0]
        n += 1
        return m[0].replace('></i>', '>' + svg(nome) + '</i>')
    s = re.sub(r'<i [^>]*?class="([^"]*)"[^>]*></i>', troca, s)
    open(arq, 'w', encoding='utf8').write(s)
    print(os.path.basename(arq), len(s) // 1024, 'KB', n, 'ícones')
