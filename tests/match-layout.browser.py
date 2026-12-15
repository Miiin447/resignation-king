"""Offline Chrome regression for the real match UI. Requires Playwright.

Run: python tests/match-layout.browser.py
Use --chrome to select Chromium, --repo to select a checkout, and --output
to save the same frames for a visual comparison.
"""
import argparse
import functools
import http.server
import json
import re
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--repo', type=Path, default=Path(__file__).resolve().parents[1])
parser.add_argument('--chrome', default=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
parser.add_argument('--output', type=Path)
parser.add_argument('--observe', action='store_true')
parser.add_argument('--color-scheme', choices=('light', 'dark'), default='light')
args = parser.parse_args()
docs = args.repo.resolve() / 'docs'
if args.output:
    args.output.mkdir(parents=True, exist_ok=True)

event = {'id': 20, 'title': '영원히 승인되지 않는 연차', 'text': '연차로 트릭에서 질 때마다 스트레스 +1.'}
players = [dict(seat=i, name=f'WWWWWWWWWWW{i + 1}', bid=1, points=int(i == 0),
                stress=0, out=False, submitted=True) for i in range(6)]
history = [dict(winner=0, table=[dict(seat=i, card=i + 13) for i in range(6)], stressEffects=[])]
state = dict(code='ABC234', phase='play', version=1, round=7, event=event, trick=2, turn=0,
             table=[dict(seat=i, card=i - 1) for i in range(1, 6)], history=history, winners=[],
             players=players, me=0, myBid=1, hand=[7, 8, 9, 10, 11, 12], legal=[7, 8, 9, 10, 11, 12],
             exitRace=True, outcomesV1=True, balanceRulesV1=True, cardRulesV2=True,
             mode='standard', stressLimit=6, trickCount=7, maxRounds=7, chat=[])


class Fixture(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def guess_type(self, path):
        return 'text/javascript' if path.endswith(('.mjs', '.js')) else super().guess_type(path)

    def do_GET(self):
        path = self.path.split('?')[0]
        if path == '/':
            page = (docs / 'index.html').read_text(encoding='utf-8')
            page = re.sub(r'^---[\s\S]*?---\s*', '', page).replace('{{ site.github.build_revision }}', 'fixture')
            self.respond(page.encode(), 'text/html; charset=utf-8')
        elif path == '/config.js':
            self.respond(b"export const url=''; export const publishableKey='';", 'text/javascript')
        else:
            super().do_GET()

    def do_POST(self):
        data = json.loads(self.rfile.read(int(self.headers.get('Content-Length', '0'))) or b'{}')
        response = {'list': {'rooms': []}, 'feedback-list': {'notes': []},
                    'lobby-chat-read': {'messages': [], 'version': 0},
                    'art': {'image': './events/missing-layout-fixture.webp' if data.get('event') == 6
                            else './events/20.webp'}}.get(data.get('type'), state)
        self.respond(json.dumps({**response, 'serverNow': int(time.time() * 1000)}).encode(), 'application/json')

    def respond(self, body, kind):
        self.send_response(200)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def exercise(browser, width, height, scale=1, reduced=False):
    context = browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=scale,
                                  has_touch=width <= 760 or height <= 430, is_mobile=width <= 760,
                                  reduced_motion='reduce' if reduced else 'no-preference', color_scheme=args.color_scheme)
    context.route('**/*', lambda route: route.continue_() if route.request.url.startswith(origin) else route.abort())
    context.add_init_script("""
      localStorage.setItem('office-/--token','fixture');
      localStorage.setItem('resignation-king-music-volume','0');
      localStorage.setItem('resignation-king-effects','off');
      sessionStorage.setItem('office-/--room','ABC234');
      const NativeWorker=window.Worker;
      window.fixtureWorkers=[];
      window.Worker=class extends NativeWorker {
        constructor(...args){super(...args);fixtureWorkers.push(this);}
      };
    """)
    page = context.new_page()
    safe_bottom = 34 if width == 412 and reduced else 0
    if safe_bottom:
        context.new_cdp_session(page).send('Emulation.setSafeAreaInsetsOverride',
                                           {'insets': {'top': 12, 'bottom': safe_bottom, 'left': 0, 'right': 0}})
    errors, pending, failures = [], [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('**/events/20.webp*', lambda route: pending.append(route))

    def check(condition, message):
        if not condition:
            failures.append(message)

    def save(stage):
        if args.output:
            page.screenshot(path=args.output / f'{width}x{height}{'-safe' if safe_bottom else ''}-{stage}.png', scale='css')

    def push(snapshot):
        page.evaluate("""data=>fixtureWorkers[0].dispatchEvent(
          new MessageEvent('message',{data:{...data,serverNow:Date.now()}}))""", snapshot)

    try:
        page.goto(origin, wait_until='domcontentloaded')
        panel = page.locator('#game > .round-action')
        panel.wait_for()
        caption = page.locator('.event-preview-caption')
        pending_width = caption.bounding_box()['width']
        pending_y = panel.bounding_box()['y']
        save('art-pending')
        if pending:
            pending[0].continue_()
        page.locator('#current-round-event img').wait_for()
        page.unroute('**/events/20.webp*')
        visible_width = caption.bounding_box()['width']
        visible_y = panel.bounding_box()['y']
        check(abs(pending_y - visible_y) <= 1, f'event artwork moved the match panel from {pending_y} to {visible_y}')
        check(abs(pending_width - visible_width) <= 1, f'caption width changed from {pending_width} to {visible_width}')

        hand = page.locator('.hand-cards button.can-play')
        hand.first.wait_for()
        lengths = panel.evaluate('e=>[e.scrollHeight,e.clientHeight]')
        if lengths[0] > lengths[1] + 2:
            check(panel.evaluate("e=>getComputedStyle(e).overflowY==='auto'"), 'match content escapes its allocated panel')
        if safe_bottom:
            chat = page.locator('#chat-input').bounding_box()
            check(chat['y'] + chat['height'] <= height - safe_bottom + 1, 'chat input enters the bottom safe area')
        save('six-handed')
        jump = page.locator('.hand-jump')
        if jump.is_visible() and (width <= 760 or height <= 620):
            check(jump.evaluate("""button => {
                const b = button.getBoundingClientRect();
                const board = document.querySelector('.player-board').getBoundingClientRect();
                return b.top >= 0 && b.bottom <= board.top && b.left >= 0 && b.right <= innerWidth &&
                    button.contains(document.elementFromPoint(b.x+b.width/2, b.y+b.height/2));
            }"""), 'hand shortcut covers participants or is unreachable')
            jump.tap()
            check(hand.first.evaluate('e=>e===document.activeElement'), 'shortcut lost card focus')
        else:
            hand.first.scroll_into_view_if_needed()
        hand_is_clickable = hand.first.evaluate("""e=>{const b=e.getBoundingClientRect();
           return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}""")
        check(hand_is_clickable, 'hand button is covered')
        old_scroll = panel.evaluate('e=>e.scrollTop')
        changed_players = [{**p, 'avatar': {'kind': 'preset', 'id': 2}} if p['seat'] == 5 else p for p in players]
        push({**state, 'version': 2, 'players': changed_players})
        check(abs(panel.evaluate('e=>e.scrollTop') - old_scroll) <= 1, 'same trick lost its scroll position')

        if hand_is_clickable:
            with page.expect_request(lambda request: request.method == 'POST' and request.url.endswith('/api/game')
                                     and request.post_data_json.get('type') == 'play'):
                if width <= 760:
                    hand.first.tap()
                else:
                    hand.first.focus()
                    page.keyboard.press('Enter')

        version = 3
        if safe_bottom and not args.observe:
            page.locator('#current-round-event button').tap()
            page.locator('#round-event-details:popover-open').wait_for()
            push({**state, 'version': version, 'event': {'id': 6, 'title': '방향성이 바뀌었습니다', 'text': '낮은 카드가 이겨요.'}})
            page.locator('#round-event-details').wait_for(state='hidden')
            page.locator('#current-round-event img').wait_for(state='detached', timeout=5000)
            check(caption.bounding_box()['width'] > visible_width, 'failed artwork reserves a narrow text column')
            version += 1

        retired = [{**player, 'stress': 6, 'out': True} for player in players]
        push({**state, 'phase': 'end', 'version': version, 'hand': [], 'legal': [], 'table': [], 'players': retired,
              'rankGroups': [list(range(6))], 'winners': list(range(6))})
        page.locator('#settlement[open]').wait_for()
        if not reduced and not args.observe:
            # Sample the real press at contact, including the rotation of the portrait seal.
            error = page.evaluate("""() => {
              const tools = [...document.querySelectorAll('#settlement .stamp-tool')];
              if (!tools.length) throw Error('missing ranking presses');
              return Math.max(...tools.map(tool => {
                const press = tool.getAnimations().find(a => a.id === 'stamp-body');
                press.currentTime = 240;
                const ink = tool.parentElement;
                const a = ink.getBoundingClientRect(), b = tool.getBoundingClientRect();
                if (getComputedStyle(ink).borderRadius !== getComputedStyle(tool).borderRadius)
                  throw Error('rubber corners differ from the ink');
                return Math.max(...['left','top','right','bottom'].map(k => Math.abs(a[k]-b[k])));
              }));
            }""")
            check(error < .1, f'stamp misses its impression by {error}px')
        page.wait_for_timeout(380)
        body = page.locator('#settlement-body').bounding_box()
        next_button = page.locator('#settlement-next')
        footer = next_button.bounding_box()
        check(page.locator('.ranking-list li').count() == 6, 'the six winning names are missing from the ranking')
        check(body['y'] + body['height'] <= footer['y'] + 1 and body['height'] >= 80, 'title crowds the scrollable ranking')
        check(footer['y'] + footer['height'] <= height - safe_bottom + 1, 'settlement footer is outside the viewport')
        check(page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), 'document overflows horizontally')
        save('shared-finish')
        if width <= 760:
            next_button.tap()
        else:
            next_button.focus()
            page.keyboard.press('Enter')
        page.locator('#settlement').wait_for(state='hidden')
        page.get_by_role('button',name='정산 다시 보기').click()
        check(page.locator('#settlement .stamp-tool').count() == 0, 'reopening replayed the stamps')
        page.keyboard.press('Escape')
        if not args.observe:
            page.unroute('**/events/20.webp*')
            page.reload(wait_until='domcontentloaded')
            panel.wait_for()
            check(page.locator('.stamp-tool, #settlement[open], #round-event-details:popover-open').count() == 0,
                  'reload left stale overlays')
        check(not errors, f'browser errors {errors}')
        print(f'{width}x{height} scale={scale} reduced={reduced}: '
              f'event {pending_y:g}->{visible_y:g}, body {body["height"]:g}px, '
              f'footer bottom {footer["y"] + footer["height"]:g}px, {failures or "PASS"}')
        if failures and not args.observe:
            raise AssertionError(failures)
    finally:
        context.close()


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Fixture, directory=str(docs)))
origin = f'http://127.0.0.1:{server.server_port}/'
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chrome, headless=True,
                                             args=['--disable-background-networking'])
        for viewport in [(1440, 900), (1920, 1080), (2560, 1440), (1152, 720, 1.25),
                         (390, 650), (412, 760), (430, 850), (320, 480), (360, 540),
                         (844, 390), (412, 760, 1, True)]:
            exercise(browser, *viewport)
        browser.close()
finally:
    server.shutdown()
