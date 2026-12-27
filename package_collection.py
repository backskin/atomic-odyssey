"""Package the collection used by the standalone gallery, including starter cards."""
import json
from pathlib import Path
import shutil


def package_collection(script, site, out):
    prefix = 'window.publicSet='
    data = json.loads(script.strip().removeprefix(prefix).removesuffix(';'))
    sources = {}
    for card in data:
        if len(card['faces']) != len(card['thumbs']):
            raise ValueError(card['id'])
        for url in [*card['faces'], *card['thumbs'], card['task']]:
            if not url:
                continue
            root, sep, name = url.rpartition('/')
            if not sep or root not in ('../postcards', 'collection', 'hollywood') or Path(name).name != name:
                raise ValueError(url)
            src = (site/'gallery'/url).resolve()
            if sources.setdefault(name, src) != src:
                raise ValueError('Duplicate collection filename: '+name)
    dest = out/'collection'
    dest.mkdir(parents=True, exist_ok=True)
    for name, src in sources.items():
        target = dest/name
        if not target.exists() or target.read_bytes() != src.read_bytes():
            shutil.copyfile(src, target)
    return script.replace('../postcards/', 'collection/').replace('hollywood/', 'collection/')


if __name__ == '__main__':
    import sys
    site, output = map(Path, sys.argv[1:])
    page = output/'Галерея.html'
    text = page.read_text('utf8')
    start = text.index('window.publicSet=[')
    end = text.index('];',start)+2
    bundled = package_collection(text[start:end], site, output)
    page.write_bytes((text[:start]+bundled+text[end:]).encode())
