"""Reproduce the two silent, language-neutral classroom clips (optional).
Run from the repository root with system Python, pycairo and ffmpeg.
"""
import cairo, subprocess, math
from pathlib import Path
FPS = 24
W, H = (800, 450)
pi = math.pi
paper = '#F6F9ED'
pine = '#005953'
mint = '#CEF478'
blue = '#8FDEEB'
sand = '#FFCE78'
ink = '#103933'

def color(s):
    c.set_source_rgb(*[int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)])

def line(x, y, z, w, col=ink, b=3):
    color(col)
    c.set_line_width(b)
    c.move_to(x, y)
    c.line_to(z, w)
    c.stroke()

def box(x, y, w, h, r, col):
    color(col)
    c.new_sub_path()
    for a, b, n in [(x + w - r, y + r, -1), (x + w - r, y + h - r, 0), (x + r, y + h - r, 1), (x + r, y + r, 2)]:
        c.arc(a, b, r, n * pi / 2, (n + 1) * pi / 2)
    c.close_path()
    c.fill()

def circle(x, y, r, col):
    color(col)
    c.arc(x, y, r, 0, 2 * pi)
    c.fill()

def label(x, y, t, z=22, col=ink, align=0.5):
    color(col)
    c.select_font_face('DejaVu Sans', 0, 1)
    c.set_font_size(z)
    e = c.text_extents(t)
    c.move_to(x - e[2] * align - e[0], y - e[1] - e[3] / 2)
    c.show_text(t)

def car(x, y, col, s, lab):
    box(x - 51, y - 29, 102, 34, 10, ink)
    box(x - 48, y - 26, 96, 23, 7, col)
    box(x - 30, y - 64, 60, 37, 8, ink)
    box(x - 27, y - 61, 54, 30, 6, paper)
    label(x, y - 46, lab, 15)
    for offset in (-33, 33):
        circle(x + offset, y + 5, 13, ink)
        circle(x + offset, y + 5, 7, paper)
        a = s / 13
        line(x + offset - 5 * math.cos(a), y + 5 - 5 * math.sin(a), x + offset + 5 * math.cos(a), y + 5 + 5 * math.sin(a), ink, 3)

def arrow(x, y):
    line(x - 81, y, x - 5, y, pine, 7)
    for dy in (-10, 10):
        line(x - 16, y + dy, x - 5, y, pine, 6)
    label(x - 43, y - 22, '4 N', 17, pine)

def rail(y):
    line(32, y, 768, y, ink, 3)
    for i in range(31):
        line(40 + 24 * i, y + 4, 40 + 24 * i, y + (12 if i % 5 == 0 else 8), '#93B2A5', 1.8)

# The displayed time is simulation time. The replay slows the motion for comparison.
def frame(i, t):
    box(0, 0, W, H, 0, paper)
    box(0, 0, W, 68, 0, pine)
    label(29, 34, 'PocketLesson', 24, '#FFFFFF', 0)
    label(765, 34, 'F = m × a' if i == 0 else 'v = d / t', 30, mint, 1)
    if i == 0:
        dt = min(max((t - 2) / 2, 0), 2)
        if 8 < t < 11:
            dt = (t - 8) * 2 / 3
        for k, y in enumerate([171, 295]):
            m = k + 1
            a = 4 / m
            d = a * dt ** 2 / 2
            delta = d * 45
            rail(y + 18)
            car(192 + delta, y, [mint, blue][k], delta, str(m) + ' kg')
            if t <= 6 or 8 < t < 11:
                arrow(137 + delta, y - 12)
            label(750, y - 23, '4 / ' + str(m) + ' = ' + str(int(a)) + ' m/s²' if t > 6 else f'{d:.1f} m', 19, ink, 1)
        desc = '4 N    /    1 kg     =     4 m/s²' if t < 2 else f't = {dt:.1f} s'
        if 6 < t <= 8:
            desc = '4 N   /   2 kg    =    2 m/s²'
        if t > 11:
            desc = 'm × 2           a ÷ 2'
    else:
        dt = min(max(t - 1, 0), 4)
        if 7 < t < 11:
            dt = t - 7
        d = 3 * dt
        rail(232)
        for n in range(5):
            label(102 + 149 * n, 263, str(3 * n) + ' m', 17)
        car(102 + d * 149 / 3, 214, sand, d * 149 / 3, 'v')
        label(395, 115, 't = %.1f s' % dt, 28)
        for n in range(5):
            circle(102 + 149 * n, 304, 6, pine if n <= dt else '#BCD3CD')
        if dt > 0:
            line(102, 304, 102 + d * 149 / 3, 304, pine, 4)
        desc = '%.1f m' % d if t < 5 or 7 < t < 11 else '12 m   /   4 s    =    3 m/s'
    box(48, 352, 704, 70, 21, '#DDEEDC')
    label(400, 388, desc, 29)
for i, name in enumerate(('force', 'speed')):
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    c = cairo.Context(surf)
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    p = subprocess.Popen([
        'ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo',
        '-pix_fmt', 'bgra', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
        '-an', '-vcodec', 'libx264', '-preset', 'fast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
        f'public/assets/{name}.mp4'
    ], stdin=subprocess.PIPE)
    for j in range(14 * FPS):
        frame(i, j / FPS)
        surf.flush()
        p.stdin.write(surf.get_data())
        if j == FPS * 4:
            surf.write_to_png('public/assets/' + name + '.png')
    p.stdin.close()
    assert p.wait() == 0
