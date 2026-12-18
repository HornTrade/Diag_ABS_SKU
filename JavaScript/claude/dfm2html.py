#!/usr/bin/env python3
"""dfm2html: Delphi 7 .dfm -> статический HTML/CSS/JS (ID компонентов = имена из Delphi).
Использование: python3 dfm2html.py form.dfm form.pas outdir"""
import re, sys, os, json, math, html
from collections import Counter

SYS = {'clBtnFace': '#f0f0f0', 'clWindow': '#fff', 'clWindowText': '#000', 'clBlack': '#000', 'clWhite': '#fff',
       'clRed': '#f00', 'clGreen': '#008000', 'clBlue': '#00f', 'clYellow': '#ff0', 'clLime': '#0f0', 'clAqua': '#0ff',
       'clFuchsia': '#f0f', 'clMaroon': '#800000', 'clNavy': '#000080', 'clOlive': '#808000', 'clTeal': '#008080',
       'clPurple': '#800080', 'clGray': '#808080', 'clSilver': '#c0c0c0', 'clGrayText': '#808080', 'clInfoBk': '#ffffe1',
       'clBtnText': '#000', 'clBtnShadow': '#808080', 'clHighlight': '#316ac5', 'clMoneyGreen': '#c0dcc0',
       'clSkyBlue': '#a6caf0', 'clCream': '#fffbf0', 'clMedGray': '#a0a0a4', 'clScrollBar': '#c8c8c8'}
NONVISUAL = {'TMainMenu', 'TImageList', 'TOpenDialog', 'TSaveDialog', 'TColorDialog', 'TTimer', 'TMenuItem',
             'TFastLineSeries', 'TToolButton'}
DOM_EV = {'OnClick': 'click', 'OnDblClick': 'dblclick', 'OnChange': 'input', 'OnKeyPress': 'keypress',
          'OnKeyDown': 'keydown', 'OnKeyUp': 'keyup', 'OnEnter': 'focusin', 'OnExit': 'focusout',
          'OnMouseDown': 'mousedown', 'OnMouseUp': 'mouseup', 'OnMouseMove': 'mousemove'}
CHANGE_CLS = {'TCheckBox', 'TRadioButton', 'TRadioGroup', 'TComboBox', 'TTrackBar', 'TScrollBar', 'TSpinEdit'}
TOK = re.compile(r"'((?:[^']|'')*)'|#\$([0-9A-Fa-f]+)|#(\d+)")


def color(v):
    if not v: return None
    if v in SYS: return SYS[v]
    if v.startswith('$'):
        n = int(v[1:], 16)
        return '#%02x%02x%02x' % (n & 255, (n >> 8) & 255, (n >> 16) & 255)
    return None


def dstr(v):
    out = []
    for m in TOK.finditer(v):
        if m.group(1) is not None: out.append(m.group(1).replace("''", "'"))
        else:
            n = int(m.group(2), 16) if m.group(2) else int(m.group(3))
            out.append(bytes([n]).decode('cp1251', 'replace') if 127 < n < 256 else chr(n))
    return ''.join(out)


class Node:
    def __init__(s, name, cls, parent):
        s.name, s.cls, s.parent, s.p, s.lst, s.raw, s.kids = name, cls, parent, {}, {}, {}, []
    def v(s, k, d=None): return s.p.get(k, d)
    def i(s, k, d=0):
        try: return int(s.p[k])
        except (KeyError, ValueError): return d
    def s_(s, k, d=''): return dstr(s.p[k]) if k in s.p else d
    def b(s, k, d=False): return s.p[k] == 'True' if k in s.p else d
    def items(s, k): return [dstr(x) for x in s.lst.get(k, [])]


def parse(text):
    L = text.replace('\r', '').split('\n'); i = 0; root = cur = None
    def grab(first, closer):
        nonlocal i
        buf = [first]
        while not first.rstrip().endswith(closer) and i < len(L):
            first = L[i].strip(); i += 1; buf.append(first)
        return buf
    while i < len(L):
        s = L[i].strip(); i += 1
        if not s: continue
        m = re.match(r'(?:object|inherited|inline)\s+(\w+)\s*:\s*(\w+)', s)
        if m:
            n = Node(m.group(1), m.group(2), cur)
            if cur: cur.kids.append(n)
            else: root = n
            cur = n; continue
        if s == 'end': cur = cur.parent or cur; continue
        m = re.match(r'([\w.]+)\s*=\s*(.*)$', s)
        if not m: continue
        k, v = m.groups()
        if v == '(' or (v.startswith('(') and not v.endswith(')')):
            buf = grab(v, ')'); buf[0] = buf[0][1:]; buf[-1] = buf[-1].rstrip(')')
            cur.lst[k] = [x for x in buf if x]
        elif v.endswith('<') or (v.startswith('<') and not v.endswith('>')): cur.raw[k] = '\n'.join(grab(v, '>'))
        elif v.startswith('{'): grab(v, '}')
        elif v.startswith('[') and not v.endswith(']'): cur.p[k] = ''.join(grab(v, ']'))
        else:
            while v == '' or v.endswith('+'):
                v = (v[:-1] if v.endswith('+') else v) + L[i].strip(); i += 1
            cur.p[k] = v
    return root


def layout(kids, W, H):
    """Возвращает {id(узла): css}. Реализует Align (alTop/Bottom/Left/Right/Client) как у VCL."""
    res = {}; l, t, r, b = 0, 0, W, H
    vis = [k for k in kids if k.cls not in NONVISUAL]
    al = lambda k: k.v('Align', 'alBottom' if k.cls == 'TStatusBar' else 'alNone')
    for k in sorted([k for k in vis if al(k) == 'alTop'], key=lambda k: k.i('Top')):
        h = k.i('Height'); res[id(k)] = f'left:{l}px;top:{t}px;right:{W-r}px;height:{h}px'; t += h
    for k in sorted([k for k in vis if al(k) == 'alBottom'], key=lambda k: -k.i('Top')):
        h = k.i('Height'); res[id(k)] = f'left:{l}px;bottom:{H-b}px;right:{W-r}px;height:{h}px'; b -= h
    for k in sorted([k for k in vis if al(k) == 'alLeft'], key=lambda k: k.i('Left')):
        w = k.i('Width'); res[id(k)] = f'left:{l}px;top:{t}px;bottom:{H-b}px;width:{w}px'; l += w
    for k in sorted([k for k in vis if al(k) == 'alRight'], key=lambda k: -k.i('Left')):
        w = k.i('Width'); res[id(k)] = f'right:{W-r}px;top:{t}px;bottom:{H-b}px;width:{w}px'; r -= w
    for k in vis:
        if al(k) == 'alClient': res[id(k)] = f'left:{l}px;top:{t}px;right:{W-r}px;bottom:{H-b}px'
        elif al(k) == 'alNone':
            res[id(k)] = f'left:{k.i("Left")}px;top:{k.i("Top")}px;width:{k.i("Width")}px;height:{k.i("Height")}px'
    return res


EVENTS, TIMERS, COMPS, FORM_EV = [], [], [], {}
E = html.escape


def attrs(n, css, extra='', cls_extra=''):
    st = [css, 'position:absolute']
    if 'Font.Height' in n.p: st.append(f'font-size:{abs(n.i("Font.Height", -11))}px')
    if 'Font.Name' in n.p: st.append(f'font-family:"{n.s_("Font.Name")}",Tahoma,Arial,sans-serif')
    fs = n.v('Font.Style', '')
    if 'fsBold' in fs: st.append('font-weight:bold')
    if 'fsItalic' in fs: st.append('font-style:italic')
    if 'fsUnderline' in fs: st.append('text-decoration:underline')
    c = color(n.v('Font.Color'));  c and st.append(f'color:{c}')
    bg = color(n.v('Color'))
    if bg and n.cls not in ('TLabel',) and n.v('Color') != 'clBtnFace': st.append(f'background:{bg}')
    if n.cls == 'TLabel' and bg and n.v('Color') != 'clBtnFace' and not n.b('Transparent', True): st.append(f'background:{bg}')
    ev = {}
    for k, v in n.p.items():
        if k in DOM_EV and re.fullmatch(r'\w+', v):
            dom = 'change' if (n.cls in CHANGE_CLS and k in ('OnClick', 'OnChange')) else DOM_EV[k]
            if n.cls == 'TPageControl' and k == 'OnChange': dom = 'tabchange'
            ev[dom] = v; EVENTS.append((n.name, n.cls, k, v))
        elif k.startswith('On') and k not in DOM_EV and k != 'OnTimer':
            EVENTS.append((n.name, n.cls, k, v))
    a = f'id="{n.name}" class="c {n.cls} {cls_extra}" style="{";".join(x for x in st if x)}"'
    if ev: a += f" data-ev='{E(json.dumps(ev), quote=False).replace(chr(39), '&#39;')}'"
    if n.v('Visible') == 'False': a += ' hidden'
    if n.v('Hint'): a += f' title="{E(n.s_("Hint"))}"'
    COMPS.append({'name': n.name, 'class': n.cls, 'parent': n.parent.name if n.parent else None,
                  'caption': n.s_('Caption') or n.s_('Text')})
    return a + extra


def kids_html(n, W, H, pad=0):
    lay = layout(n.kids, W, H)
    return ''.join(emit(k, lay[id(k)], W, H) for k in n.kids if id(k) in lay)


def menu_html(n):
    out = ''
    for m in n.kids:
        cap = n.s_('Caption') if False else m.s_('Caption')
        if cap == '-': out += '<li class="sep"></li>'; continue
        ev = {}
        if re.fullmatch(r'\w+', m.v('OnClick', '')): ev['click'] = m.v('OnClick'); EVENTS.append((m.name, 'TMenuItem', 'OnClick', m.v('OnClick')))
        COMPS.append({'name': m.name, 'class': 'TMenuItem', 'parent': n.name, 'caption': cap})
        a = f' data-ev=\'{json.dumps(ev)}\'' if ev else ''
        dis = ' class="dis"' if m.v('Enabled') == 'False' else ''
        sub = f'<ul>{menu_html(m)}</ul>' if m.kids else ''
        out += f'<li id="{m.name}"{dis}{a}><span>{E(cap.replace("&", ""))}</span>{sub}</li>'
    return out


def emit(n, css, PW, PH):
    c, W, H = n.cls, n.i('Width'), n.i('Height'); cap = E(n.s_('Caption')); dis = ' disabled' if n.v('Enabled') == 'False' else ''
    if c == 'TLabel':
        al = {'taCenter': 'center', 'taRightJustify': 'right'}.get(n.v('Alignment'), 'left')
        ww = 'normal' if n.b('WordWrap') else 'nowrap'
        return f'<span {attrs(n, css + f";text-align:{al};white-space:{ww}")}>{cap}</span>'
    if c in ('TEdit', 'TMaskEdit'):
        t = 'password' if n.v('PasswordChar') else 'text'; ro = ' readonly' if n.b('ReadOnly') else ''
        ml = f' maxlength="{n.i("MaxLength")}"' if n.i('MaxLength') else ''
        return f'<input {attrs(n, css, dis + ro + ml)} type="{t}" value="{E(n.s_("Text"))}">'
    if c == 'TSpinEdit':
        return f'<input {attrs(n, css, dis)} type="number" min="{n.i("MinValue")}" max="{n.i("MaxValue")}" value="{n.i("Value")}">'
    if c in ('TCheckBox', 'TRadioButton'):
        t = 'checkbox' if c == 'TCheckBox' else 'radio'; ck = ' checked' if n.b('Checked') else ''
        rev = ' rev' if n.v('Alignment') == 'taLeftJustify' else ''
        return f'<label {attrs(n, css, "", rev)}><input type="{t}"{ck}{dis}><span>{cap}</span></label>'
    if c in ('TButton', 'TBitBtn', 'TSpeedButton'):
        g = f' data-group="{n.i("GroupIndex")}"' if n.i('GroupIndex') else ''
        g += ' data-allup="1"' if n.b('AllowAllUp') else ''
        return f'<button type="button" {attrs(n, css, dis + g)}>{cap}</button>'
    if c == 'TGroupBox':
        return f'<div {attrs(n, css)}><span class="cap">{cap}</span><div class="client">{kids_html(n, W-4, H-16)}</div></div>'
    if c == 'TPanel':
        bev = ' bev' if n.v('BevelOuter', 'bvRaised') != 'bvNone' else ''
        return f'<div {attrs(n, css, "", bev)}>{cap}{kids_html(n, W-4, H-4)}</div>'
    if c == 'TRadioGroup':
        cols = max(1, n.i('Columns', 1)); its = n.items('Items.Strings'); sel = n.i('ItemIndex', -1)
        r = ''.join(f'<label><input type="radio" name="{n.name}" value="{k}"{" checked" if k == sel else ""}{dis}><span>{E(t)}</span></label>' for k, t in enumerate(its))
        return f'<div {attrs(n, css)}><span class="cap">{cap}</span><div class="client grid" style="grid-template-columns:repeat({cols},1fr)">{r}</div></div>'
    if c == 'TComboBox':
        its = n.items('Items.Strings'); sel = n.i('ItemIndex', -1); tx = n.s_('Text')
        o = ''.join(f'<option{" selected" if (k == sel or (sel < 0 and t == tx)) else ""}>{E(t)}</option>' for k, t in enumerate(its))
        return f'<select {attrs(n, css, dis)}>{o}</select>'
    if c == 'TMemo':
        return f'<textarea {attrs(n, css, dis + (" readonly" if n.b("ReadOnly") else ""))}>{E(chr(10).join(n.items("Lines.Strings")))}</textarea>'
    if c == 'TStringGrid':
        nc, nr = min(n.i('ColCount', 5), 64), min(n.i('RowCount', 5), 300)
        fr, fc, dw, dh = n.i('FixedRows', 1), n.i('FixedCols', 1), n.i('DefaultColWidth', 64), n.i('DefaultRowHeight', 24)
        ed = 'goEditing' in n.v('Options', '')
        rows = ''.join('<tr>' + ''.join(f'<td class="{"fx" if (r < fr or q < fc) else ""}"{" contenteditable" if ed and r >= fr and q >= fc else ""} style="width:{dw}px;height:{dh}px"></td>' for q in range(nc)) + '</tr>' for r in range(nr))
        return f'<div {attrs(n, css, "", "grid-wrap")}><table data-rows="{nr}" data-cols="{nc}">{rows}</table></div>'
    if c in ('TPaintBox', 'TImage'):
        return f'<canvas {attrs(n, css)} width="{W}" height="{H}"></canvas>'
    if c == 'TChart':
        return f'<div {attrs(n, css)} data-series="{len([k for k in n.kids if "Series" in k.cls])}"><canvas width="{W}" height="{H}"></canvas></div>'
    if c in ('TTrackBar', 'TScrollBar'):
        return f'<input {attrs(n, css, dis)} type="range" min="{n.i("Min")}" max="{n.i("Max", 10 if c == "TTrackBar" else 100)}" value="{n.i("Position")}">'
    if c == 'TProgressBar':
        return f'<progress {attrs(n, css)} max="{n.i("Max", 100)}" value="{n.i("Position")}"></progress>'
    if c == 'TToolBar':
        bw, bh = n.i('ButtonWidth', 23), n.i('ButtonHeight', 22); b = ''
        for t in n.kids:
            sep = t.v('Style') == 'tbsSeparator'
            ev = {'click': t.v('OnClick')} if re.fullmatch(r'\w+', t.v('OnClick', '')) else {}
            if ev: EVENTS.append((t.name, 'TToolButton', 'OnClick', t.v('OnClick')))
            COMPS.append({'name': t.name, 'class': 'TToolButton', 'parent': n.name, 'caption': t.s_('Caption')})
            if sep: continue
            hid = ' hidden' if t.v('Visible') == 'False' else ''
            b += f'<button type="button" id="{t.name}" class="tb" style="left:{t.i("Left")}px;top:{t.i("Top")}px;width:{t.i("Width", bw)}px;height:{bh}px" title="{E(t.s_("Hint"))}" data-img="{t.i("ImageIndex", -1)}" data-ev=\'{json.dumps(ev)}\'{hid}>{E(t.s_("Caption"))}</button>'
        return f'<div {attrs(n, css)}>{b}</div>'
    if c == 'TStatusBar':
        ws = [int(x) for x in re.findall(r'Width = (\d+)', n.raw.get('Panels', ''))] or [W]
        return f'<footer {attrs(n, css)}>' + ''.join(f'<span id="{n.name}_p{k}" style="width:{w}px"></span>' for k, w in enumerate(ws)) + '</footer>'
    if c == 'TPageControl':
        sheets = [k for k in n.kids if k.cls == 'TTabSheet']
        shown = [k for k in sheets if k.v('TabVisible') != 'False']
        rows = max(1, math.ceil(sum(8 * len(k.s_('Caption')) + 18 for k in shown) / max(W, 1))) if n.b('MultiLine') else 1
        act = n.v('ActivePage') or (shown[0].name if shown else '')
        bar = ''.join(f'<button type="button" data-tab="{k.name}" class="{"on" if k.name == act else ""}">{E(k.s_("Caption"))}</button>' for k in shown)
        pg = ''.join(emit(k, '', W - 4, H - 24 * rows - 6).replace('class="c TTabSheet', 'class="c TTabSheet on' if k.name == act else 'class="c TTabSheet', 1) for k in sheets)
        return f'<div {attrs(n, css)}><div class="tabbar">{bar}</div><div class="pages">{pg}</div></div>'
    if c == 'TTabSheet':
        COMPS.append({'name': n.name, 'class': c, 'parent': n.parent.name, 'caption': n.s_('Caption')})
        return f'<div id="{n.name}" class="c TTabSheet"{" hidden" if n.v("Visible") == "False" else ""}>{kids_html(n, PW, PH)}</div>'
    COMPS.append({'name': n.name, 'class': c, 'parent': n.parent.name if n.parent else None, 'caption': '', 'unsupported': True})
    return f'<div {attrs(n, css)} data-unsupported="{c}"></div>'


def pas_index(path):
    L = open(path, encoding='latin-1').read().replace('\r', '').split('\n'); idx = []
    for k, l in enumerate(L, 1):
        m = re.match(r'(procedure|function)\s+(?:T\w+\.)?(\w+)\s*(\(.*)?', l)
        if m and not l.startswith(' '): idx.append({'name': m.group(2), 'line': k, 'sig': l.strip()})
    for a, b in zip(idx, idx[1:] + [{'line': len(L)}]): a['lines'] = b['line'] - a['line']
    return idx


def main(dfm, pas, out):
    root = parse(open(dfm, encoding='latin-1').read()); os.makedirs(out, exist_ok=True)
    W, H = root.i('ClientWidth'), root.i('ClientHeight')
    for k, v in root.p.items():
        if k in ('OnCreate', 'OnClose', 'OnKeyDown', 'OnShow', 'OnDestroy'): FORM_EV[k] = v
    menu = next((k for k in root.kids if k.cls == 'TMainMenu'), None)
    for t in [k for k in root.kids if k.cls == 'TTimer']:
        TIMERS.append({'id': t.name, 'interval': t.i('Interval', 1000), 'enabled': t.b('Enabled', True), 'handler': t.v('OnTimer')})
    body = kids_html(root, W, H)
    title = E(root.s_('Caption').replace('\n', ' ').strip())
    page = f'''<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><title>{title}</title>
<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="style.css"></head>
<body>
<nav class="menubar"><ul>{menu_html(menu) if menu else ""}</ul></nav>
<div id="{root.name}" class="TForm" style="width:{W}px;height:{H}px">{body}</div>
<script src="runtime.js"></script><script src="config.js"></script><script src="handlers.js"></script>
</body></html>'''
    open(f'{out}/index.html', 'w', encoding='utf-8').write(page)
    open(f'{out}/config.js', 'w', encoding='utf-8').write('window.APP_CONFIG = ' + json.dumps({'timers': TIMERS, 'formEvents': FORM_EV}, ensure_ascii=False, indent=1) + ';\n')
    procs = pas_index(pas); where = {p['name']: p for p in procs}
    byh = {}
    for name, cls, ev, h in EVENTS: byh.setdefault(h, []).append(f'{name}.{ev}')
    stubs = ['// Заглушки обработчиков событий. Тело каждой функции переносится из Pascal-кода.',
             '// Sender в Delphi -> первый аргумент (DOM-элемент), событие -> второй.', "'use strict';"]
    for h in sorted(byh | {v: [] for v in FORM_EV.values()}, key=lambda x: where.get(x, {}).get('line', 0)):
        p = where.get(h); ref = f'mainABSdiag.pas:{p["line"]} ({p["lines"]} строк)' if p else 'не найден в .pas (внешний модуль?)'
        stubs.append(f'\n// {ref}; события: {", ".join((byh.get(h) or ["form"])[:6])}\nApp.handlers.{h} = function (sender, ev) {{\n  // TODO: перенести {h}\n}};')
    open(f'{out}/handlers.js', 'w', encoding='utf-8').write('\n'.join(stubs) + '\n')
    st = Counter(c['class'] for c in COMPS)
    json.dump({'components': COMPS, 'class_counts': st, 'events': [list(e) for e in EVENTS], 'pas_procedures': procs},
              open(f'{out}/manifest.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('components:', len(COMPS), 'events:', len(EVENTS), 'handlers:', len(byh), 'pas procs:', len(procs))
    print('unsupported:', Counter(c['class'] for c in COMPS if c.get('unsupported')))


if __name__ == '__main__': main(*sys.argv[1:4])
