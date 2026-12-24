#!/usr/bin/env python3
"""
Sinh 100 asset pixel 16x16 (nhân vật, trang phục, trang bị, bối cảnh) cho Assets Helper.
Chạy: python3 scripts/gen-pixel-assets.py
Đầu ra: lib/pixel/asset-library-ext.ts (xác định: cùng đầu vào luôn ra cùng kết quả).
Mọi ký tự màu phải có trong ASSET_PALETTE (lib/pixel/assets.ts), script kiểm tra điều này.
"""
import os, re, math, random

ROOT = os.path.join(os.path.dirname(__file__), '..')
PAL = set(re.findall(r"^\s+(\w): '#", open(os.path.join(ROOT, 'lib/pixel/assets.ts'), encoding='utf8').read(), re.M))

def new(): return [['.'] * 16 for _ in range(16)]
def put(g, x, y, c):
    if 0 <= x < 16 and 0 <= y < 16: g[y][x] = c
def fill(g, x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): put(g, x, y, c)
def rim(g, c):
    """Tô màu c cho các ô biên của vùng không trong suốt."""
    edge = []
    for y in range(16):
        for x in range(16):
            if g[y][x] != '.' and any(not (0 <= nx < 16 and 0 <= ny < 16) or g[ny][nx] == '.'
                                       for nx, ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1))):
                edge.append((x, y))
    for x, y in edge: g[y][x] = c
def outline(g):
    """Thêm viền đen K quanh hình."""
    add = []
    for y in range(16):
        for x in range(16):
            if g[y][x] == '.' and any(0 <= nx < 16 and 0 <= ny < 16 and g[ny][nx] not in '.'
                                       for nx, ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1))):
                add.append((x, y))
    for x, y in add: g[y][x] = 'K'
def circle(g, cx, cy, r, c):
    for y in range(16):
        for x in range(16):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r: g[y][x] = c
def rows(g): return [''.join(r) for r in g]

# ---------- NHÂN VẬT ----------
def person(p):
    g = new()
    top, bot, skin, hair, eye = p['top'], p['bot'], p['skin'], p.get('hair', 'D'), p.get('eye', 'D')
    if p.get('robe'):
        fill(g, 4, 7, 11, 14, top); fill(g, 4, 15, 11, 15, bot)
    else:
        fill(g, 5, 12, 7, 14, bot); fill(g, 8, 12, 10, 14, bot)
        fill(g, 5, 15, 7, 15, 'D'); fill(g, 8, 15, 10, 15, 'D')
        fill(g, 4, 7, 11, 11, top)
    fill(g, 3, 7, 3, 10, top); fill(g, 12, 7, 12, 10, top)
    put(g, 3, 11, skin); put(g, 12, 11, skin)
    fill(g, 5, 2, 10, 6, skin)
    for x, y in ((5, 2), (10, 2)): put(g, x, y, '.')
    put(g, 6, 4, eye); put(g, 9, 4, eye)
    put(g, 7, 6, 'M'); put(g, 8, 6, 'M')
    hs = p.get('hair_style', 'short')
    if hs != 'bald':
        fill(g, 5, 1, 10, 2, hair); fill(g, 6, 3, 9, 3, hair)
    if hs == 'long':
        fill(g, 4, 3, 4, 9, hair); fill(g, 11, 3, 11, 9, hair)
    if hs == 'spiky':
        fill(g, 5, 1, 10, 1, hair); put(g, 6, 0, hair); put(g, 8, 0, hair); put(g, 10, 0, hair)
    if hs == 'bun':
        fill(g, 7, 0, 8, 0, hair)
    hg = p.get('head')
    if hg == 'helmet':
        h = p['helm']
        fill(g, 4, 1, 11, 2, h); fill(g, 5, 3, 10, 3, h); fill(g, 5, 4, 10, 4, 'D')
        fill(g, 4, 3, 4, 6, h); fill(g, 11, 3, 11, 6, h)
    elif hg == 'hat':
        h = p['hat']
        fill(g, 5, 0, 10, 1, h); fill(g, 3, 2, 12, 2, h); put(g, 8, 0, 'y')
    elif hg == 'hood':
        h = p['hood']
        fill(g, 4, 1, 11, 2, h); fill(g, 4, 3, 4, 9, h); fill(g, 11, 3, 11, 9, h)
    elif hg == 'crown':
        fill(g, 5, 1, 10, 1, 'Y'); put(g, 6, 0, 'y'); put(g, 9, 0, 'y')
    elif hg == 'chef':
        fill(g, 5, 0, 10, 1, 'W'); fill(g, 4, 2, 11, 2, 'W')
    held = p.get('held')
    if held == 'sword':
        fill(g, 14, 3, 14, 9, 'v'); put(g, 14, 3, 'W'); fill(g, 13, 10, 15, 10, 'Y')
        fill(g, 14, 11, 14, 12, 'n'); put(g, 14, 13, 'Y')
    elif held == 'staff':
        fill(g, 14, 3, 14, 14, 'n'); fill(g, 13, 0, 15, 2, 'q'); put(g, 13, 0, 'W')
    elif held == 'bow':
        for x, y in [(3,1),(2,2),(2,3),(1,4),(1,5),(1,6),(1,7),(1,8),(1,9),(1,10),(2,11),(2,12),(3,13)]:
            put(g, x, y, 'n')
        fill(g, 3, 2, 3, 12, 'E')
    elif held == 'shield':
        fill(g, 0, 7, 2, 11, 'S'); rim(g, 'v'); put(g, 1, 9, 'Y')
    elif held == 'book':
        fill(g, 13, 8, 14, 11, 'P'); put(g, 14, 8, 'y')
    elif held == 'orb':
        circle(g, 14, 2, 2, 'q'); put(g, 13, 1, 'W')
    if p.get('antenna'):
        put(g, 8, 0, 'R'); put(g, 8, 1, 'v')
    outline(g)
    return g

def char(name_vi, name_en, **p):
    return {'name': {'vi': name_vi, 'en': name_en}, 'category': 'character', 'g': person(p)}

CHARACTERS = [
    char('Hiệp sĩ', 'Knight', hair_style='bald', head='helmet', helm='v', top='S', bot='S', skin='F', held='sword'),
    char('Pháp sư', 'Mage', hair_style='bald', head='hat', hat='P', top='U', bot='U', robe=True, skin='F', held='staff'),
    char('Cung thủ', 'Archer', hair_style='short', hair='Y', head='hood', hood='G', top='L', bot='n', skin='F', held='bow'),
    char('Ninja', 'Ninja', hair_style='bald', head='hood', hood='D', top='D', bot='D', skin='f', eye='W', held=None),
    char('Công chúa', 'Princess', hair_style='long', hair='M', head='crown', top='p', bot='p', robe=True, skin='A'),
    char('Thợ rèn', 'Blacksmith', hair_style='short', hair='D', top='R', bot='S', skin='f'),
    char('Nông dân', 'Farmer', hair_style='short', hair='n', head='hat', hat='F', top='T', bot='B', skin='f'),
    char('Cướp biển', 'Pirate', hair_style='short', hair='D', head='hat', hat='D', top='E', bot='D', skin='F', held='sword'),
    char('Lính canh', 'Guard', hair_style='bald', head='helmet', helm='B', top='B', bot='S', skin='F', held='shield'),
    char('Phù thủy', 'Witch', hair_style='long', hair='O', head='hat', hat='P', top='U', bot='U', robe=True, skin='f', held='staff'),
    char('Thầy tu', 'Monk', hair_style='bald', head='hood', hood='n', top='F', bot='F', robe=True, skin='A', held='staff'),
    char('Thợ săn', 'Hunter', hair_style='short', hair='n', top='L', bot='n', skin='F', held='bow'),
    char('Nữ hiệp', 'Warrior', hair_style='spiky', hair='Y', top='R', bot='S', skin='F', held='sword'),
    char('Đạo sĩ', 'Taoist', hair_style='bun', hair='D', top='A', bot='A', robe=True, skin='F', held='book'),
    char('Học giả', 'Scholar', hair_style='short', hair='s', top='B', bot='B', skin='A', held='book'),
    char('Thủy thủ', 'Sailor', hair_style='short', hair='n', head='hat', hat='B', top='A', bot='B', skin='f'),
    char('Kỵ sĩ bóng đêm', 'Dark Knight', hair_style='bald', head='helmet', helm='D', top='U', bot='D', skin='D', eye='R', held='sword'),
    char('Thiên thần', 'Angel', hair_style='long', hair='Y', head='crown', top='A', bot='A', robe=True, skin='A', held=None),
    char('Quỷ nhỏ', 'Imp', hair_style='spiky', hair='X', top='X', bot='D', skin='M', eye='Y'),
    char('Mục đồng', 'Shepherd', hair_style='short', hair='n', top='F', bot='n', skin='f', held='staff'),
    char('Võ sĩ', 'Martial Artist', hair_style='bun', hair='D', top='O', bot='n', skin='F'),
    char('Du hiệp', 'Ranger', hair_style='long', hair='n', head='hood', hood='L', top='n', bot='n', skin='F', held='bow'),
    char('Thương nhân', 'Merchant', hair_style='short', hair='n', top='Y', bot='B', skin='F', held='book'),
    char('Đầu bếp', 'Chef', hair_style='bald', head='chef', top='A', bot='S', skin='F'),
    char('Robot', 'Robot', hair_style='bald', top='v', bot='S', skin='v', eye='c', antenna=True),
]

# ---------- TRANG PHỤC (hình áo quần, không có người) ----------
def garment(kind, c, c2):
    g = new()
    if kind == 'tee':
        fill(g, 4, 3, 11, 12, c); fill(g, 2, 3, 3, 6, c); fill(g, 12, 3, 13, 6, c)
        fill(g, 6, 3, 9, 3, c2)
    elif kind == 'shirt':
        fill(g, 4, 3, 11, 12, c); fill(g, 2, 3, 3, 8, c); fill(g, 12, 3, 13, 8, c)
        fill(g, 6, 3, 9, 3, c2); fill(g, 8, 5, 8, 12, c2); put(g, 8, 7, 'W'); put(g, 8, 10, 'W')
    elif kind == 'jacket':
        fill(g, 4, 3, 11, 13, c); fill(g, 2, 3, 3, 11, c); fill(g, 12, 3, 13, 11, c)
        for x, y in ((6,3),(7,4),(8,4),(9,3)): put(g, x, y, c2)
        fill(g, 8, 5, 8, 13, c2)
    elif kind == 'leather':
        fill(g, 4, 3, 11, 13, c); fill(g, 3, 3, 4, 5, c2); fill(g, 11, 3, 12, 5, c2)
        fill(g, 4, 9, 11, 9, c2); put(g, 7, 6, 'y'); put(g, 8, 6, 'y')
    elif kind == 'chain':
        fill(g, 4, 3, 11, 13, 'v')
        for y in range(3, 14):
            for x in range(4, 12):
                if (x + y) % 2 == 0: put(g, x, y, c)
        fill(g, 3, 3, 4, 4, c2); fill(g, 11, 3, 12, 4, c2)
    elif kind == 'cape':
        fill(g, 3, 2, 12, 14, c); fill(g, 5, 4, 10, 13, c2); fill(g, 5, 2, 10, 2, c2)
    elif kind == 'skirt':
        fill(g, 5, 6, 10, 7, c); fill(g, 4, 8, 11, 11, c); fill(g, 3, 12, 12, 14, c)
        fill(g, 4, 9, 11, 9, c2); fill(g, 3, 13, 12, 13, c2)
    elif kind == 'dress':
        fill(g, 5, 2, 10, 6, c); fill(g, 6, 2, 6, 2, c2); fill(g, 9, 2, 9, 2, c2)
        fill(g, 4, 7, 11, 11, c); fill(g, 3, 12, 12, 14, c); fill(g, 6, 8, 9, 8, c2)
    elif kind == 'sweater':
        fill(g, 4, 3, 11, 13, c); fill(g, 2, 3, 3, 9, c); fill(g, 12, 3, 13, 9, c)
        for y in range(4, 13, 2):
            for x in range(4, 12, 2): put(g, x, y, c2)
        fill(g, 4, 12, 11, 13, c2)
    elif kind == 'hoodie':
        fill(g, 4, 3, 11, 13, c); fill(g, 2, 3, 3, 11, c); fill(g, 12, 3, 13, 11, c)
        fill(g, 5, 0, 10, 2, c); fill(g, 6, 1, 9, 1, '.')
        fill(g, 6, 10, 9, 11, c2); put(g, 7, 4, 'W'); put(g, 8, 4, 'W')
    elif kind == 'aodai':
        fill(g, 5, 1, 10, 14, c); fill(g, 6, 1, 9, 2, c2); fill(g, 5, 7, 10, 7, c2)
        fill(g, 8, 9, 8, 14, '.')
    elif kind == 'robe':
        fill(g, 4, 1, 11, 15, c); fill(g, 6, 1, 9, 2, c2); fill(g, 4, 8, 11, 8, c2)
    elif kind == 'jeans':
        fill(g, 4, 2, 11, 4, c); fill(g, 4, 5, 7, 14, c); fill(g, 8, 5, 11, 14, c)
        fill(g, 8, 5, 8, 14, c2); fill(g, 4, 2, 11, 2, c2)
    elif kind == 'shorts':
        fill(g, 4, 4, 11, 6, c); fill(g, 4, 7, 7, 11, c); fill(g, 8, 7, 11, 11, c)
        fill(g, 4, 4, 11, 4, c2)
    elif kind == 'ninja':
        fill(g, 4, 2, 11, 13, c); fill(g, 5, 2, 10, 3, c2); fill(g, 4, 9, 11, 9, c2)
        fill(g, 8, 4, 8, 8, c2)
    elif kind == 'scarf':
        fill(g, 4, 3, 11, 4, c)
        for x in range(4, 12, 2): put(g, x, 4, c2)
        fill(g, 10, 5, 11, 12, c)
        for y in range(6, 12, 2): put(g, 10, y, c2)
    elif kind == 'suit':
        fill(g, 4, 3, 11, 13, c); fill(g, 2, 3, 3, 10, c); fill(g, 12, 3, 13, 10, c)
        fill(g, 6, 3, 9, 6, 'W'); put(g, 7, 7, c2); put(g, 8, 7, c2); put(g, 8, 8, c2); put(g, 8, 9, c2)
    elif kind == 'apron':
        fill(g, 4, 6, 11, 13, c); fill(g, 5, 3, 10, 3, 'D'); fill(g, 5, 3, 5, 5, 'D')
        fill(g, 10, 3, 10, 5, 'D'); fill(g, 7, 9, 9, 11, c2)
    elif kind == 'kimono':
        fill(g, 4, 2, 11, 15, c); fill(g, 4, 9, 11, 9, c2)
        for x, y in ((6,2),(7,3),(8,3),(9,2)): put(g, x, y, c2)
    elif kind == 'sundress':
        fill(g, 5, 2, 10, 6, c); fill(g, 4, 7, 11, 14, c)
        for y in range(9, 15, 3): fill(g, 4, y, 11, y, c2)
        fill(g, 5, 2, 5, 2, c2); fill(g, 10, 2, 10, 2, c2)
    outline(g)
    return g

OUTFITS = [
    ('tee', 'Áo thun', 'T-shirt', 'tee', 'B', 'W'),
    ('shirt', 'Áo sơ mi', 'Dress shirt', 'shirt', 'b', 'W'),
    ('jacket', 'Áo khoác', 'Jacket', 'jacket', 'n', 'O'),
    ('leather', 'Áo da', 'Leather vest', 'leather', 'n', 'o'),
    ('chain', 'Áo giáp xích', 'Chainmail', 'chain', 'S', 'D'),
    ('cape', 'Áo choàng đỏ', 'Red cape', 'cape', 'R', 'X'),
    ('skirt', 'Chân váy', 'Skirt', 'skirt', 'M', 'm'),
    ('dress', 'Váy liền', 'Dress', 'dress', 'T', 't'),
    ('sweater', 'Áo len', 'Sweater', 'sweater', 'O', 'Y'),
    ('hoodie', 'Áo hoodie', 'Hoodie', 'hoodie', 'G', 'g'),
    ('aodai', 'Áo dài', 'Ao dai', 'aodai', 'R', 'Y'),
    ('robe', 'Áo choàng pháp sư', 'Mage robe', 'robe', 'U', 'Y'),
    ('jeans', 'Quần jeans', 'Jeans', 'jeans', 'B', 'D'),
    ('shorts', 'Quần short', 'Shorts', 'shorts', 'C', 'c'),
    ('ninja', 'Đồ ninja', 'Ninja suit', 'ninja', 'D', 'U'),
    ('scarf', 'Khăn quàng', 'Scarf', 'scarf', 'R', 'A'),
    ('suit', 'Vest', 'Tuxedo', 'suit', 'D', 'R'),
    ('apron', 'Tạp dề', 'Apron', 'apron', 'n', 'Y'),
    ('kimono', 'Kimono', 'Kimono', 'kimono', 'M', 'A'),
    ('sundress', 'Váy hoa', 'Sundress', 'sundress', 'Y', 'M'),
]
OUTFIT_DEFS = [{'name': {'vi': v, 'en': e}, 'category': 'outfit', 'g': garment(k, c, c2)}
               for _, v, e, k, c, c2 in OUTFITS]

# ---------- TRANG BỊ ----------
def sword(bl, guard, grip):
    g = new()
    fill(g, 7, 0, 8, 10, bl); put(g, 7, 0, 'W'); fill(g, 4, 11, 11, 11, guard)
    fill(g, 7, 12, 8, 14, grip); fill(g, 7, 15, 8, 15, guard)
    outline(g); return g
def axe(head, handle):
    g = new()
    fill(g, 7, 4, 8, 15, handle); fill(g, 3, 1, 7, 6, head); fill(g, 2, 2, 2, 5, head)
    put(g, 3, 1, 'W'); rim(g, 'W'); outline(g); return g
def bow(wood):
    g = new()
    for x, y in [(3,1),(2,2),(2,3),(1,4),(1,5),(1,6),(1,7),(1,8),(1,9),(1,10),(2,11),(2,12),(3,13)]:
        put(g, x, y, wood)
    fill(g, 3, 2, 3, 12, 'E'); outline(g); return g
def shield(kind, main, accent):
    g = new()
    if kind == 'heater':
        fill(g, 3, 2, 12, 8, main)
        for y in range(9, 13): fill(g, 4 + (y - 9), y, 11 - (y - 9), y, main)
    elif kind == 'round':
        circle(g, 7.5, 7.5, 6, main)
    elif kind == 'buckler':
        circle(g, 7.5, 7.5, 4.5, main)
    elif kind == 'kite':
        for y in range(2, 14):
            half = 5 - abs(y - 7) // 1
            fill(g, 8 - max(1, half), y, 7 + max(1, half), y, main)
    elif kind == 'cross':
        fill(g, 3, 2, 12, 8, main)
        for y in range(9, 13): fill(g, 4 + (y - 9), y, 11 - (y - 9), y, main)
        fill(g, 7, 3, 8, 11, accent); fill(g, 4, 5, 11, 6, accent)
    rim(g, accent); outline(g); return g
def helmet(col):
    g = new()
    fill(g, 4, 4, 11, 8, col); fill(g, 5, 3, 10, 3, col); fill(g, 4, 9, 4, 11, col); fill(g, 11, 9, 11, 11, col)
    fill(g, 5, 7, 10, 7, 'D'); fill(g, 7, 1, 8, 2, 'R')
    rim(g, 'W'); outline(g); return g
def staff(wood, orb):
    g = new()
    fill(g, 7, 4, 8, 15, wood); circle(g, 7.5, 3, 2.5, orb); put(g, 6, 2, 'W')
    outline(g); return g
def spear(shaft, tip):
    g = new()
    fill(g, 7, 3, 8, 15, shaft); fill(g, 7, 0, 8, 0, tip); fill(g, 6, 1, 9, 2, tip)
    outline(g); return g
def dagger(bl):
    g = new()
    fill(g, 7, 3, 8, 10, bl); put(g, 7, 3, 'W'); fill(g, 6, 11, 9, 11, 'Y'); fill(g, 7, 12, 8, 14, 'n')
    outline(g); return g

EQUIP = []
def eq(vi, en, g): EQUIP.append({'name': {'vi': vi, 'en': en}, 'category': 'equipment', 'g': g})
for vi, en, bl, gu in [('Kiếm thép', 'Steel sword', 'v', 'S'), ('Kiếm vàng', 'Gold sword', 'y', 'Y'),
                       ('Kiếm băng', 'Ice sword', 'c', 'q'), ('Kiếm lửa', 'Fire sword', 'O', 'R'),
                       ('Kiếm bóng tối', 'Shadow sword', 'S', 'U'), ('Kiếm ngọc lục bảo', 'Emerald sword', 'g', 'G')]:
    eq(vi, en, sword(bl, gu, 'n'))
for vi, en, h, hd in [('Rìu chiến', 'Battle axe', 'v', 'n'), ('Rìu đen', 'Black axe', 'S', 'n'), ('Rìu vàng', 'Gold axe', 'Y', 'o')]:
    eq(vi, en, axe(h, hd))
for vi, en, w in [('Cung gỗ', 'Wood bow', 'n'), ('Cung xanh', 'Green bow', 'L'), ('Cung vàng', 'Gold bow', 'Y')]:
    eq(vi, en, bow(w))
for vi, en, k, m, a in [('Khiên tam giác', 'Heater shield', 'heater', 'S', 'v'), ('Khiên lượn', 'Kite shield', 'kite', 'B', 'b'),
                        ('Khiên tròn', 'Round shield', 'round', 'Y', 'y'), ('Khiên tròn nhỏ', 'Buckler', 'buckler', 'n', 'o'),
                        ('Khiên chữ thập', 'Cross shield', 'cross', 'R', 'W')]:
    eq(vi, en, shield(k, m, a))
for vi, en, c in [('Mũ sắt', 'Iron helmet', 'v'), ('Mũ đen', 'Dark helmet', 'S'), ('Mũ vàng', 'Gold helmet', 'Y'),
                  ('Mũ xanh', 'Blue helmet', 'B'), ('Mũ đỏ', 'Red helmet', 'R')]:
    eq(vi, en, helmet(c))
for vi, en, w, o in [('Gậy gỗ', 'Wood staff', 'n', 'q'), ('Gậy ma thuật tím', 'Purple staff', 'P', 'M'), ('Gậy lửa', 'Fire staff', 'D', 'O')]:
    eq(vi, en, staff(w, o))
for vi, en, s, t in [('Giáo sắt', 'Iron spear', 'n', 'v'), ('Giáo vàng', 'Gold spear', 'o', 'Y'), ('Giáo đen', 'Dark spear', 'D', 'S')]:
    eq(vi, en, spear(s, t))
for vi, en, b in [('Dao găm', 'Dagger', 'v'), ('Dao đen', 'Black dagger', 'D')]:
    eq(vi, en, dagger(b))

# ---------- BỐI CẢNH (ô nền 16x16 đầy màu) ----------
def bands(colors):
    g = new(); n = len(colors)
    for y in range(16):
        c = colors[min(n - 1, y * n // 16)]
        fill(g, 0, y, 15, y, c)
    return g
def rnd_fill(g, r, chars, p=1.0, seedless=None):
    for y in range(16):
        for x in range(16):
            if r.random() < p: g[y][x] = r.choice(chars)
    return g
def bg_sky(r):
    g = bands(['c', 'c', 'b', 'b', 'C', 'B'])
    for cx, cy in [(3, 3), (11, 6)]: fill(g, cx - 2, cy, cx + 2, cy + 1, 'W'); put(g, cx - 1, cy - 1, 'W')
    return g
def bg_sunset(r): return bands(['P', 'M', 'M', 'O', 'O', 'Y', 'y'])
def bg_night(r):
    g = bands(['U', 'U', 'D', 'U']);
    for _ in range(12): put(g, r.randrange(16), r.randrange(16), r.choice(['W', 'y', 'c']))
    return g
def bg_moon(r):
    g = bands(['U', 'U', 'U', 'D']); circle(g, 11, 4, 2.5, 'A'); circle(g, 12, 3, 1.6, 'U')
    for _ in range(10): put(g, r.randrange(16), r.randrange(16), 'W')
    return g
def bg_forest(r):
    g = bands(['c', 'c', 'g', 'g', 'L', 'L']);
    for cx in range(0, 18, 5):
        circle(g, cx, 6 + r.randrange(2), 3.2, 'G'); circle(g, cx + 2, 10, 2.5, 'L')
    fill(g, 0, 13, 15, 15, 'L'); fill(g, 6, 11, 7, 15, 'n')
    return g
def bg_grass(r): return rnd_fill(new(), r, ['g', 'g', 'L', 'l', 'G'])
def bg_desert(r):
    g = bands(['c', 'c', 'O']);
    for x in range(16):
        h = 9 + round(2 * math.sin(x / 2.5))
        for y in range(h, 16): put(g, x, y, 'F' if y < h + 2 else 'f')
    return g
def bg_sea(r):
    g = bands(['b', 'b', 'b', 'C', 'C', 'Q'])
    for y in range(0, 16, 4):
        for x in range(16):
            if (x + y) % 6 < 3: put(g, x, y, 'W')
    return g
def bg_snow(r): return rnd_fill(new(), r, ['A', 'A', 's', 'v', 'A'])
def bg_snow_mountain(r):
    g = bands(['c', 'c', 'c', 't']);
    for cx, h in [(4, 7), (11, 5)]:
        for y in range(16 - h, 16):
            half = (y - (16 - h))
            fill(g, cx - half, y, cx + half, y, 'S')
        for y in range(16 - h, 16 - h + 2):
            half = y - (16 - h)
            fill(g, cx - half, y, cx + half, y, 'W')
    return g
def bg_city(r):
    g = bands(['U', 'U', 'D', 'D'])
    x = 0
    while x < 16:
        w = r.choice([2, 3, 4]); h = r.randrange(5, 12)
        fill(g, x, 16 - h, x + w - 1, 15, 'S')
        for y in range(16 - h + 1, 15, 2):
            for xx in range(x, x + w):
                if r.random() < 0.5: put(g, xx, y, 'y')
        x += w
    return g
def bg_street(r):
    g = rnd_fill(new(), r, ['S', 's', 'e', 'D'])
    for x in range(0, 16, 4): fill(g, x, 13, x + 1, 13, 'Y')
    return g
def bg_brick(r):
    g = new()
    for y in range(16):
        fill(g, 0, y, 15, y, 's')
    for row in range(8):
        y = row * 2
        off = 0 if row % 2 == 0 else 4
        for x in range(-4 + off, 16, 8):
            fill(g, max(0, x), y, min(15, x + 6), y + 1, 'R')
    return g
def bg_wood(r):
    g = new()
    for y in range(16):
        c = 'n' if (y // 4) % 2 == 0 else 'o'
        fill(g, 0, y, 15, y, c)
        if y % 4 == 3: fill(g, 0, y, 15, y, 'D')
    for _ in range(14): put(g, r.randrange(16), r.randrange(16), 'o')
    return g
def bg_cave(r):
    return rnd_fill(new(), r, ['D', 'S', 'S', 'e', 'D', 's'])
def bg_dungeon(r):
    g = new(); fill(g, 0, 0, 15, 15, 'D')
    for row in range(4):
        y = row * 4
        off = 0 if row % 2 == 0 else 4
        for x in range(-8 + off, 16, 8):
            fill(g, max(0, x + 1), y + 1, min(15, x + 6), y + 2, 'S')
    return g
def bg_castle(r):
    g = new(); fill(g, 0, 0, 15, 15, 'S')
    for row in range(4):
        y = row * 4; off = 0 if row % 2 == 0 else 4
        for x in range(-8 + off, 16, 8):
            fill(g, max(0, x + 1), y + 1, min(15, x + 6), y + 2, 'v')
    return g
def bg_lava(r):
    g = rnd_fill(new(), r, ['X', 'R', 'R', 'X', 'O'])
    for _ in range(6):
        x, y = r.randrange(16), r.randrange(16)
        for _ in range(5): put(g, x, y, r.choice(['Y', 'y'])); x = (x + r.choice([-1, 0, 1])) % 16; y = (y + r.choice([0, 1])) % 16
    return g
def bg_space(r):
    g = rnd_fill(new(), r, ['U', 'U', 'P', 'U', 'D'])
    for _ in range(10): put(g, r.randrange(16), r.randrange(16), r.choice(['W', 'c']))
    circle(g, 10, 9, 3, 'M'); put(g, 9, 8, 'm')
    return g
def bg_ice(r):
    g = rnd_fill(new(), r, ['c', 'c', 't', 'q', 'C'])
    for _ in range(5): put(g, r.randrange(16), r.randrange(16), 'W')
    return g
def bg_swamp(r):
    g = rnd_fill(new(), r, ['L', 'L', 'G', 'T', 'e'])
    for _ in range(8): put(g, r.randrange(16), r.randrange(16), 'Q')
    return g
def bg_underwater(r):
    g = bands(['C', 'C', 'Q', 'Q', 'D'])
    for _ in range(6): put(g, r.randrange(16), r.randrange(16), 'c')
    for x in (3, 11):
        for y in range(9, 16): put(g, x, y, 'G')
    return g
def bg_flowers(r):
    g = rnd_fill(new(), r, ['g', 'g', 'L', 'G'])
    for _ in range(7):
        x, y = r.randrange(1, 15), r.randrange(1, 15)
        put(g, x, y, 'Y')
        for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)): put(g, x + dx, y + dy, r.choice(['M', 'p', 'm']))
    return g
def bg_roof(r):
    g = new()
    for row in range(8):
        y = row * 2
        for x in range(-2 + (row % 2) * 2, 16, 4):
            fill(g, max(0, x), y, min(15, x + 3), y, 'x'); fill(g, max(0, x), y + 1, min(15, x + 3), y + 1, 'R')
    return g
def bg_checker(r):
    g = new()
    for y in range(16):
        for x in range(16): put(g, x, y, 'E' if ((x // 4) + (y // 4)) % 2 == 0 else 'S')
    return g

BACKGROUNDS = [
    ('Bầu trời xanh', 'Blue sky', bg_sky), ('Hoàng hôn', 'Sunset', bg_sunset), ('Bầu trời đêm', 'Night sky', bg_night),
    ('Trăng sáng', 'Moonlit sky', bg_moon), ('Rừng xanh', 'Forest', bg_forest), ('Đồng cỏ', 'Grassland', bg_grass),
    ('Sa mạc', 'Desert', bg_desert), ('Biển', 'Sea', bg_sea), ('Mặt đất tuyết', 'Snowfield', bg_snow),
    ('Núi tuyết', 'Snowy mountains', bg_snow_mountain), ('Thành phố đêm', 'City at night', bg_city),
    ('Đường phố', 'Street', bg_street), ('Tường gạch', 'Brick wall', bg_brick), ('Sàn gỗ', 'Wood floor', bg_wood),
    ('Hang đá', 'Cave', bg_cave), ('Hầm ngục', 'Dungeon', bg_dungeon), ('Tường lâu đài', 'Castle wall', bg_castle),
    ('Dung nham', 'Lava', bg_lava), ('Vũ trụ', 'Space', bg_space), ('Băng', 'Ice', bg_ice),
    ('Đầm lầy', 'Swamp', bg_swamp), ('Đáy biển', 'Underwater', bg_underwater), ('Đồng hoa', 'Flower field', bg_flowers),
    ('Mái ngói', 'Roof tiles', bg_roof), ('Sàn caro', 'Checker floor', bg_checker),
]
BG_DEFS = []
for i, (vi, en, fn) in enumerate(BACKGROUNDS):
    BG_DEFS.append({'name': {'vi': vi, 'en': en}, 'category': 'background', 'g': fn(random.Random(1000 + i))})

# ---------- XUẤT FILE ----------
def slug(s): return re.sub(r'[^a-z0-9]+', '_', s.lower()).strip('_')

def main():
    entries = []
    for prefix, defs in [('chr', CHARACTERS), ('out', OUTFIT_DEFS), ('eqp', EQUIP), ('bg', BG_DEFS)]:
        for i, d in enumerate(defs):
            name_slug = slug(d['name']['en']) or f'{prefix}{i}'
            entries.append((f'{prefix}_{name_slug}', d))
    ids = [e[0] for e in entries]
    assert len(entries) == 100, len(entries)
    assert len(set(ids)) == len(ids), 'id trùng'
    for id_, d in entries:
        assert len(d['g']) == 16 and all(len(r) == 16 for r in d['g']), id_
        for r in d['g']:
            for ch in r:
                assert ch == '.' or ch in PAL, f'{id_}: ký tự {ch} không có trong ASSET_PALETTE'
    out = []
    out.append("/**\n * 100 asset bổ sung: nhân vật, trang phục, trang bị, bối cảnh.\n * SINH TỰ ĐỘNG bởi scripts/gen-pixel-assets.py. Sửa script rồi chạy lại, đừng sửa tay file này.\n * Toàn bộ do Sonnestra tự vẽ, phát hành theo CC0 1.0 (miễn bản quyền).\n */\nimport type { LibraryAssetDef } from './asset-library';\n\nexport const LIBRARY_ASSETS_EXT: readonly LibraryAssetDef[] = [")
    for id_, d in entries:
        out.append("  {")
        out.append(f"    id: '{id_}', name: {{ vi: '{d['name']['vi']}', en: '{d['name']['en']}' }}, category: '{d['category']}',")
        out.append("    rows: [")
        for r in rows(d['g']): out.append(f"      '{r}',")
        out.append("    ],")
        out.append("  },")
    out.append("];\n")
    with open(os.path.join(ROOT, 'lib/pixel/asset-library-ext.ts'), 'w', encoding='utf8') as f:
        f.write('\n'.join(out))
    # Ảnh xem trước để kiểm tra bằng mắt
    try:
        from PIL import Image
        S = 3; cols = 10; cell = 16 * S + 4
        sheet = Image.new('RGBA', (cols * cell, math.ceil(100 / cols) * cell), (30, 30, 40, 255))
        from importlib import import_module
        hexes = dict(re.findall(r"^\s+(\w): '#([0-9A-Fa-f]{6})'", open(os.path.join(ROOT, 'lib/pixel/assets.ts'), encoding='utf8').read(), re.M))
        for i, (id_, d) in enumerate(entries):
            ox, oy = (i % cols) * cell + 2, (i // cols) * cell + 2
            for y, row in enumerate(d['g']):
                for x, ch in enumerate(row):
                    if ch == '.': continue
                    h = hexes[ch]; c = (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)
                    for dy in range(S):
                        for dx in range(S): sheet.putpixel((ox + x * S + dx, oy + y * S + dy), c)
        sheet.save('/tmp/pixel_assets_preview.png')
    except ImportError:
        pass
    print(f'Đã sinh {len(entries)} asset: ' + ', '.join(f"{k}={sum(1 for _, d in entries if d['category']==k)}" for k in ['character','outfit','equipment','background']))

if __name__ == '__main__':
    main()
