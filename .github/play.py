"""Installs the APK on the running emulator, plays it, and photographs every step into shots/."""
import pathlib, re, subprocess, sys, time

APP = 'com.irawanastudios.prismflux'
shots = pathlib.Path('shots')
shots.mkdir(exist_ok=True)
failed = []


def adb(*args, raw=False):
    out = subprocess.run(['adb', *args], capture_output=True, timeout=180).stdout
    return out if raw else out.decode(errors='replace')


def shot(name):
    (shots / f'{len(list(shots.glob("*.png"))) + 1:02}-{name}.png').write_bytes(adb('exec-out', 'screencap', '-p', raw=True))


def find(label):
    """The middle of the first thing on screen whose label or text contains `label`."""
    for _ in range(6):
        screen = adb('exec-out', 'uiautomator', 'dump', '/dev/tty')
        for node in re.findall(r'<node[^>]*>', screen):
            names = re.findall(r'(?:text|content-desc)="([^"]*)"', node)
            if any(label in n for n in names):
                x1, y1, x2, y2 = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', node).groups())
                return (x1 + x2) // 2, (y1 + y2) // 2
        time.sleep(1.5)
    (shots / 'last-screen.xml').write_text(screen)
    return None


def tap(label, wait=1.5):
    spot = find(label)
    print('tap', label, spot, flush=True)
    if spot:
        adb('shell', 'input', 'tap', *map(str, spot))
        time.sleep(wait)
    else:
        failed.append(f'could not find "{label}"')
        shot('missing')


def expect(label):
    ok = find(label) is not None
    print('see', label, ok, flush=True)
    if not ok:
        failed.append(f'expected to see "{label}"')
        shot('unexpected')


def start(*args, wait=9):
    adb('shell', 'am', 'start', '-W', *args)
    time.sleep(wait)


def go(path, name):
    start('-a', 'android.intent.action.VIEW', '-d', f'prismflux://{path}', APP, wait=4)
    shot(name)


print(adb('install', '-r', sys.argv[1]))
adb('logcat', '-c')
start('-n', f'{APP}/.MainActivity', wait=2)
shot('intro')
time.sleep(10)
expect('Light the first one')
shot('home')

tap('She found 25 gems')
expect('25 gems')
shot('gift')

tap('Light the first one', wait=3)
shot('level-1')
tap('Row 2, column 4')
shot('mirror-placed')
tap('Row 2, column 4', wait=2.5)
expect('Next')
shot('level-1-won')

tap('Next', wait=3)
piece, spot = find('Mirror, 2 left'), find('Row 2, column 4')
print('drag', piece, spot, flush=True)
if piece and spot:
    # carried pieces ride 46 points above the finger
    density = int(re.search(r'(\d+)\s*$', adb('shell', 'wm', 'density')).group(1)) / 160
    end = (spot[0], round(spot[1] + 46 * density))
    adb('shell', 'input', 'motionevent', 'DOWN', *map(str, piece))
    for k in range(1, 9):
        adb('shell', 'input', 'motionevent', 'MOVE', *(str(round(a + (b - a) * k / 8)) for a, b in zip(piece, end)))
    time.sleep(1)
    shot('dragging')
    adb('shell', 'input', 'motionevent', 'UP', *map(str, end))
    time.sleep(1.5)
expect('Row 2, column 4: Mirror')
shot('dropped')

go('play/tonight', 'tonight')
go('levels', 'levels')
go('shop', 'shop')
go('guide', 'guide')
go('settings', 'settings')
tap('සිංහල')
shot('settings-sinhala')
go('levels', 'levels-sinhala')

adb('shell', 'am', 'force-stop', APP)
start('-n', f'{APP}/.MainActivity', wait=12)
expect('පහන් කූඩුව 2')
shot('after-restart')

log = adb('logcat', '-d')
(shots / 'log.txt').write_text(log)
trouble = [l for l in log.splitlines() if re.search(r'FATAL EXCEPTION|Fatal signal|ReactNativeJS.*(Error|error)|ANR in ' + APP, l)]
if not adb('shell', 'pidof', APP).strip():
    failed.append('the app is no longer running')
print('\n'.join(trouble[:40]) or 'nothing worrying in the log')
print('memory:', *re.findall(r'TOTAL PSS:\s+\d+', adb('shell', 'dumpsys', 'meminfo', APP)))
print('PROBLEMS: ' + '; '.join(failed) if failed else 'ALL GOOD')
sys.exit(bool(failed or trouble))
