"""Generate the static language pages of kdcmonde.com.

Run from the project root:  python3 tools/build.py
Reads src/page.html (template), src/styles.css.part and src/i18n.json (all texts),
and writes index.html (English, x-default), en/index.html, pt/index.html and fr/index.html.
Edit texts in src/i18n.json, then run this script again and commit the generated files.
"""
import html, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://www.kdcmonde.com'
LANGS = ['pt', 'fr', 'en']


def esc(s):
    return html.escape(s, quote=True)


def langs_nav(cur, label):
    links = []
    for code in LANGS:
        cur_attr = ' aria-current="page"' if code == cur else ''
        links.append(f'<a href="/{code}/" hreflang="{code}" lang="{code}" data-setlang="{code}" class="t-label"{cur_attr}>{code.upper()}</a>')
    return f'<nav class="langs" aria-label="{esc(label)}">' + ''.join(links) + '</nav>'


def cards(t, sets, credits):
    out = []
    for i, (set_, (title, text)) in enumerate(zip(sets, t['cars'])):
        imgs = ''.join(
            f'<img src="/assets/work/{n}.jpg" alt="" decoding="async"'
            + (f' data-credit="{esc(t["creditWith"] + " " + credits[n])}"' if n in credits else '')
            + (' class="on"' if j == 0 else ' loading="lazy"') + '>'
            for j, n in enumerate(set_))
        first = credits.get(set_[0])
        cap = esc(t['creditWith'] + ' ' + first) if first else ''
        imgs += f'<p class="credit"{"" if first else " hidden"}>{cap}</p>'
        out.append(
            f'<article class="card"><div class="slides">{imgs}</div>'
            f'<div><div class="hd"><h3>{esc(title)}</h3><span class="n" aria-hidden="true">0{i + 1}</span></div>'
            f'<p class="t-body">{esc(text)}</p></div></article>')
    return '\n'.join(out)


def render(tpl, css, t, sets, credits, lang, canonical):
    values = {k: (v if k.startswith('html_') else esc(v)) for k, v in t.items() if isinstance(v, str)}
    values['quoteLang'] = t['htmlLang']
    values.update(css=css, canonical=canonical, cards=cards(t, sets, credits),
                  langs=langs_nav(lang, t['langNav']), langsBar=langs_nav(lang, t['langNav']))
    page = re.sub(r'\{\{(\w+)\}\}', lambda m: values[m.group(1)], tpl)
    assert '{{' not in page
    return page


def main():
    tpl = open(os.path.join(ROOT, 'src/page.html'), encoding='utf-8').read()
    css = open(os.path.join(ROOT, 'src/styles.css.part'), encoding='utf-8').read().strip()
    data = json.load(open(os.path.join(ROOT, 'src/i18n.json'), encoding='utf-8'))
    sets = data['_sets']
    outputs = {f'{l}/index.html': (l, f'{SITE}/{l}/') for l in LANGS}
    outputs['index.html'] = ('en', f'{SITE}/')  # x-default: English content, served at the root to search engines
    for path, (lang, canonical) in outputs.items():
        full = os.path.join(ROOT, path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, 'w', encoding='utf-8') as f:
            f.write(render(tpl, css, data[lang], sets, data.get('_credits', {}), lang, canonical))
        print('wrote', path)


if __name__ == '__main__':
    main()
