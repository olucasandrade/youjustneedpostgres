"""Render versioned share images and a manifest from local artwork and copy.

Run with Python 3 and Pillow. Set SHARE_FONTS to a directory containing
Arial.ttf and Arial Bold.ttf if the macOS supplemental fonts are unavailable.
"""
import hashlib
import io
import json
import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
FONTS = Path(os.environ.get('SHARE_FONTS', '/System/Library/Fonts/Supplemental'))
WIDTH, HEIGHT = 1200, 630


def font(size, bold=False):
    return ImageFont.truetype(str(FONTS / ('Arial Bold.ttf' if bold else 'Arial.ttf')), size)


def wrapped(draw, text, max_width, max_lines, largest, smallest, bold=False):
    for size in range(largest, smallest - 1, -1):
        face = font(size, bold)
        lines = []
        for paragraph in text.split('\n'):
            line = ''
            for word in paragraph.split():
                trial = f'{line} {word}'.strip()
                if line and draw.textlength(trial, font=face) > max_width:
                    lines.append(line)
                    line = word
                else:
                    line = trial
            lines.append(line)
        if len(lines) <= max_lines and all(draw.textlength(s, font=face) <= max_width for s in lines):
            return face, '\n'.join(lines)
    raise ValueError(f'Share text exceeds layout: {text}')


def mark(draw, kind, box, accent, ink):
    x, y, r = box
    if kind == 'flow':
        draw.rounded_rectangle((x-83, y-72, x-12, y+72), 21, outline=accent, width=5)
        for offset in (-37, 0, 37):
            draw.line((x-69, y+offset, x-34, y+offset), fill=accent, width=5)
        draw.line((x+3, y, x+71, y), fill=accent, width=6)
        draw.polygon([(x+71, y-13), (x+81, y), (x+71, y+13)], fill=accent)
        return
    if kind == 'badge':
        draw.polygon([(x-69,y-63),(x,y-89),(x+78,y-63),(x+66,y+49),(x,y+91),(x-66,y+49)], outline=accent, width=5)
        draw.text((x,y-7),'SDPD',font=font(46,True),fill=accent,anchor='mm')
        return
    if kind == 'terminal':
        draw.text((x,y),'>_',font=font(111,True),fill=accent,anchor='mm')
        return
    if kind == 'search':
        draw.ellipse((x-58,y-65,x+28,y+21),outline=accent,width=9)
        draw.line((x+16,y+12,x+66,y+63),fill=accent,width=9)
        return
    if kind == 'queue':
        for offset in (-48, 0, 48):
            draw.rounded_rectangle((x-76,y+offset-15,x+76,y+offset+15),9,outline=accent,width=4)
            draw.ellipse((x-58,y+offset-5,x-48,y+offset+5),fill=accent)
        return
    if kind == 'checklist':
        for offset in (-48, 0, 48):
            draw.line((x-67,y+offset,x-56,y+offset+11,x-38,y+offset-10),fill=accent,width=5)
            draw.line((x-18,y+offset,x+62,y+offset),fill=accent,width=5)
        return
    if kind == 'document':
        draw.rounded_rectangle((x-62,y-80,x+62,y+80),16,outline=accent,width=4)
        for offset in (-40,0,40):
            draw.line((x-37,y+offset,x+37,y+offset),fill=accent,width=5)
        return
    if kind == 'network':
        points = [(x-58,y-32),(x+54,y-59),(x+60,y+39),(x-29,y+65),(x+4,y-6)]
        for j in range(4):
            draw.line((*points[j],*points[-1]),fill=accent,width=4)
        for px,py in points:
            draw.ellipse((px-11,py-11,px+11,py+11),fill=accent)
        return
    draw.text((x,y),kind,font=font(43 if len(kind)>2 else 65,True),fill=accent,anchor='mm')


def render(card, theme):
    dark, panel, accent, text_color = theme['colors']
    image = Image.new('RGB', (WIDTH, HEIGHT), dark)
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((27,27,1173,603),34,outline=panel,width=2)
    for x in range(766,1160,22):
        for y in range(49,582,22):
            draw.ellipse((x,y,x+2,y+2),fill=panel)
    draw.rounded_rectangle((706,132,976,500),62,fill=panel)
    draw.rounded_rectangle((723,149,959,483),48,outline=accent,width=2)
    if card.get('art'):
        source = Image.open(ROOT / card['art']).convert('RGBA')
        if card.get('crop'):
            source = source.crop(tuple(card['crop']))
        art = ImageOps.contain(source, (150,206), Image.Resampling.LANCZOS)
        image.paste(art,(823-art.width//2,316-art.height//2),art)
    else:
        mark(draw, card['mark'], (823,316,124), accent, text_color)

    draw.rounded_rectangle((79,73,100,94),5,fill=accent)
    draw.text((118,84), card.get('label', theme['name']), font=font(28,True),fill=accent,anchor='lm')
    face, title = wrapped(draw,card['title'],615,3,84,43,bold=True)
    draw.multiline_text((80,275),title,font=face,fill=text_color,anchor='lm',spacing=10)
    face, detail = wrapped(draw,card['detail'],592,2,32,22)
    draw.multiline_text((83,480),detail,font=face,fill=text_color,anchor='lm',spacing=8)
    draw.line((80,548,675,548), fill=panel, width=2)
    draw.text((81,570),theme['domain'],font=font(22),fill=accent,anchor='lm')
    return image


def png(image):
    out = io.BytesIO()
    image.save(out, format='PNG', optimize=True)
    return out.getvalue()


def validate(image):
    if image.size != (WIDTH, HEIGHT) or image.resize((160,84)).getcolors(10) is not None:
        raise ValueError('Share image has unexpected dimensions or is effectively blank')


def main():
    spec = json.loads(Path(__file__).with_name('share-art.json').read_text(encoding='utf-8'))
    assets = ROOT / spec['public'] / 'share'
    assets.mkdir(parents=True,exist_ok=True)
    manifest = {}
    seen = set()
    for key, card in spec['cards'].items():
        image = render(card, spec)
        validate(image)
        body = png(image)
        digest = hashlib.sha256(body).hexdigest()[:12]
        if digest in seen or len(body) > 300_000:
            raise ValueError(f'Duplicate or oversized share artwork: {key}')
        seen.add(digest)
        filename = f'{key}.{digest}.png'
        (assets / filename).write_bytes(body)
        manifest[key] = {'path': f'/share/{filename}', 'alt': f"{card['title']} · {card['detail']}"}
    (ROOT / spec['manifest']).write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n', encoding='utf-8')


if __name__ == '__main__':
    main()
