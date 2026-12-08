"""Records the running DHIKRA web build (presentation stage) via the Chrome DevTools screencast.
Frames are saved with timestamps; ffmpeg later rebuilds a constant-frame-rate video."""
import asyncio, base64, json, os, sys, time
from playwright.async_api import async_playwright

URL = sys.argv[1]
OUT = sys.argv[2]
os.makedirs(OUT, exist_ok=True)

frames = []
marks = []


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--disable-gpu-vsync', '--force-color-profile=srgb'])
        ctx = await b.new_context(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(URL)
        await pg.evaluate('localStorage.clear()')
        await pg.reload()
        await pg.wait_for_timeout(4000)
        js = pg.evaluate
        await js("window.dhikra.card('title')")
        await pg.wait_for_timeout(800)

        cdp = await ctx.new_cdp_session(pg)
        t0 = None

        def on_frame(ev):
            nonlocal t0
            ts = ev['metadata']['timestamp']
            if t0 is None:
                t0 = ts
            i = len(frames)
            path = f'{OUT}/f{i:05d}.jpg'
            with open(path, 'wb') as f:
                f.write(base64.b64decode(ev['data']))
            frames.append((path, ts - t0))
            asyncio.ensure_future(cdp.send('Page.screencastFrameAck', {'sessionId': ev['sessionId']}))

        cdp.on('Page.screencastFrame', on_frame)
        await cdp.send('Page.startScreencast', {'format': 'jpeg', 'quality': 90, 'maxWidth': 1920, 'maxHeight': 1080, 'everyNthFrame': 1})
        start = time.time()

        def mark(name):
            marks.append((name, time.time() - start))

        async def wait(s):
            await asyncio.sleep(s)

        async def cap(text, step=None):
            await js('([t,s]) => window.dhikra.caption(t, s)', [text, step])

        async def focus(f):
            await js('(f) => window.dhikra.focus(f)', f)

        async def card(c):
            await js('(c) => window.dhikra.card(c)', c)

        async def step(n):
            await js('(n) => window.dispatchEvent(new CustomEvent("dhikra-step", { detail: n }))', n)

        async def cg(screen, params=None):
            await js('([s,p]) => window.dhikraStore.getState().requestCaregiverNav(s, p)', [screen, params])

        async def pt(screen, params=None):
            await js('([s,p]) => window.dhikraStore.getState().requestPatientNav(s, p)', [screen, params])

        # ───────── storyboard (all actions run in the real app) ─────────
        mark('title'); await wait(6.5)
        await card('ecosystem'); mark('ecosystem'); await wait(9)
        await card(None); await focus('all')
        await cap('The running app: Ahmed’s phone, Amina’s phone and three simulated wearables — one shared live state', 'LIVE APP')
        mark('overview'); await wait(6.5)

        await focus('left')
        await cap('Patient mode: large text, high contrast, voice-first — one tap to every need', 'PATIENT')
        await wait(5.5)

        await step(2)
        await cap('“Who is this?” The glasses see Amina — her name and a memory are spoken in the earpiece', 'FACES')
        await wait(8.5)
        await step(3)
        await cap('Unknown face, low confidence → DHIKRA never invents a name', 'FACES')
        await wait(6)
        await step(4)
        await cap('Object recognition: the glasses spot the keys and remember where they are', 'OBJECTS')
        await wait(6)
        await step(5)
        await cap('“Where are my keys?” — answered from memory stored on the phone', 'ASSISTANT')
        await wait(7.5)

        await focus('center'); await cg('cg_dashboard')
        await step(6)
        await cap('2:00 PM reminder on the phone and in the earpiece', 'MEDICATION')
        await wait(6)
        await cg('cg_meds')
        await step(7)
        await cap('“I have done it” syncs to Amina — as a self-report, never as proof the dose was taken', 'MEDICATION')
        await wait(7)

        await focus('left')
        await step(8)
        await cap('“Take me to the park”: real route calculation, arrows in the glasses, turns in the earpiece', 'NAVIGATION')
        await wait(9)
        await focus('all')
        await step(9)
        await cap('Wrong turn detected → Amina is alerted and the route is recalculated', 'NAVIGATION')
        await wait(8)

        await step(10)
        await cap('Bracelet: GPS, heart rate and blood pressure (simulated). A reading above Amina’s limit raises an alert — never a diagnosis', 'BRACELET')
        await wait(8)

        await focus('right')
        await cg('cg_dashboard')
        await cap('Caregiver mode: status, location, vitals, medication and devices at a glance', 'CAREGIVER')
        await wait(4)
        await cg('cg_map')
        await wait(3.5)
        await cg('cg_reminders')
        await wait(3)
        await cg('cg_devices')
        await wait(3.5)

        await focus('center')
        await cg('cg_map')
        await step(11)
        await cap('Ahmed wanders out of his safe zone → Amina gets a timestamped alert; Ahmed is offered a way home', 'GEOFENCE')
        await wait(11)

        await focus('all')
        await step(12)
        await cap('SOS on the bracelet button → both phones switch to emergency, last location attached', 'SOS')
        await wait(7.5)
        await step(13)
        await cap('Amina responds — Ahmed is told that help is coming', 'SOS')
        await wait(6)

        await focus('center')
        await step(14)
        await cap('Privacy Center: data stays on Ahmed’s phone; caregivers see only what is explicitly shared', 'PRIVACY')
        await wait(8.5)

        await cap(None); await focus('all')
        await card('honesty'); mark('honesty'); await wait(9.5)
        await card('end'); mark('end'); await wait(6)

        await cdp.send('Page.stopScreencast')
        await wait(0.5)
        with open(f'{OUT}/frames.json', 'w') as f:
            json.dump({'frames': frames, 'marks': marks, 'duration': time.time() - start}, f)
        print('frames', len(frames), 'duration', round(time.time() - start, 1), 'errors', errs)
        await b.close()


asyncio.run(main())
