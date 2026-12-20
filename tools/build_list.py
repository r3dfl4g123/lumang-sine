"""Gumagawa ng data/pelikula.json: mga Tagalog na pelikulang inilabas 1975 pababa
(public domain na sa Pilipinas: 50 taon mula sa publikasyon, RA 8293 Sec. 214)."""
import json, re, html, urllib.request, urllib.parse, pathlib

LAST_YEAR = 1975
QUERY = (f'mediatype:movies AND language:(tag OR tgl OR tagalog OR filipino OR fil) '
         f'AND year:[1900 TO {LAST_YEAR}]')
EXTRA = ['tinimbang-ka-ngunit-kulang-1974', 'sa-paanan-ng-nazareno-1952', 'faithful-1958']
SKIP_WORDS = ['facebook-stream', 'with-chat', 'advertisement', 'bombing-of-plaza', 'Dyesebel']

FIX = {  # mas malinis na pamagat/direktor
    'noli-me-tangere-1961-film': ('Noli Me Tangere', None),
    'suicide-commandoes-full-movie-fpj-tony-ferrer-erap-estrada-480p': ('Suicide Commandoes', 'Armando Garces'),
    'sanctuario-1974': ('Sanctuario', None),
    'JamesBatmanEnglishSubs': ('James Batman', 'Artemio Marquez'),
}

WRONG_DESC = {'si-meyor-naman-1957'}  # mali ang description sa Internet Archive

def get(url):
    return json.load(urllib.request.urlopen(url, timeout=90))

def search():
    p = [('q', QUERY), ('rows', '300'), ('output', 'json'), ('sort[]', 'downloads desc'), ('fl[]', 'identifier')]
    return [d['identifier'] for d in get('https://archive.org/advancedsearch.php?' + urllib.parse.urlencode(p))['response']['docs']]

def clean(s):
    if isinstance(s, list): s = ' '.join(s)
    s = re.sub(r'<br\s*/?>|</div>|</p>', '\n', s or '')
    s = html.unescape(re.sub(r'<[^>]+>', '', s))
    s = re.sub(r'(Originally Uploaded|Original Link|Original Upload Title)[^\n]*', '', s)
    s = re.sub(r'https?://\S+', '', s)
    s = re.sub(r'\s+', ' ', s)
    s = re.split(r'\b(?:Comments|Tags|Uploaded by)\s*:', s)[0]
    s = re.sub(r'^.*?\bDescription\s*:\s*', '', s)
    s = s.strip(' "')
    return (s[:420].rsplit(' ', 1)[0] + '…') if len(s) > 420 else s

def main():
    ids = search() + EXTRA
    seen, out = set(), []
    for i in dict.fromkeys(ids):
        if any(w.lower() in i.lower() for w in SKIP_WORDS): continue
        m = get('https://archive.org/metadata/' + urllib.parse.quote(i))
        md, files = m.get('metadata', {}), m.get('files', [])
        if 'stream_only' in (md.get('collection') or []): continue
        if not any(f['name'].lower().endswith(('.mp4', '.ogv', '.webm', '.mkv', '.avi')) for f in files): continue
        raw = md.get('title', i)
        title_m = re.match(r'^(.*?)\s*\((\d{4})(?:;\s*(?:dir\.\s*)?([^)]*))?\)', raw)
        title = title_m.group(1) if title_m else raw
        title = title.split(' / ')[0].strip()
        year = int((title_m and title_m.group(2)) or str(md.get('year') or md.get('date') or '0')[:4] or 0)
        if not (1900 <= year <= LAST_YEAR): continue
        director = (title_m and title_m.group(3)) or md.get('creator') or ''
        if isinstance(director, list): director = ', '.join(director)
        if i in FIX:
            title = FIX[i][0]; director = FIX[i][1] or director
        key = re.sub(r'[^a-z]', '', title.lower().replace('three, two, one', 'tatlo dalawa isa'))
        if key in seen: continue
        seen.add(key)
        lens = []
        for f in files:
            try: lens.append(float(f.get('length') or 0))
            except ValueError: pass
        mins = round(max(lens) / 60) if lens and max(lens) else None
        desc = '' if i in WRONG_DESC else clean(md.get('description'))
        out.append({'id': i, 'title': title, 'year': year, 'director': director.strip(),
                    'minutes': mins, 'desc': desc})
        print(year, title, '|', director, '|', i)
    out.sort(key=lambda x: x['year'])
    path = pathlib.Path(__file__).resolve().parent.parent / 'data' / 'pelikula.json'
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps(out, ensure_ascii=False, indent=1))
    print(len(out), 'pelikula ->', path)

main()
