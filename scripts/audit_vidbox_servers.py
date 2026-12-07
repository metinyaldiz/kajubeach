import asyncio, json
from pathlib import Path
from playwright.async_api import async_playwright

BASE = "https://vidbox.wtf"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36"
CASES = [
    ("Clayface", "1400940"),
    ("Spider-Man: Brand New Day", "969681"),
]

async def inspect_title(context, title, movie_id, test_all):
    page = await context.new_page()
    result = {"title": title, "id": movie_id}
    active = {"server": "", "responses": []}
    def on_response(resp):
        ctype = resp.headers.get("content-type", "")
        if any(x in resp.url.lower() for x in (".m3u8", ".mpd", ".mp4", "/api/", "stream", "manifest")) or "video/" in ctype:
            active["responses"].append({"status": resp.status, "url": resp.url[:400], "type": ctype[:100]})
    page.on("response", on_response)
    try:
        response = await page.goto(f"{BASE}/movie/{movie_id}", wait_until="domcontentloaded", timeout=30000)
        result["detail_status"] = response.status if response else None
        result["detail_title"] = (await page.locator("h1").first.inner_text(timeout=5000)).strip()
        # Start the exact session CloudStream should start, and retain its raw response.
        start = await page.evaluate("""async ({id}) => {
          const r = await fetch('/api/watch/start', {
            method: 'POST',
            headers: {'Content-Type':'application/json', 'Accept':'application/json, text/plain, */*', 'X-Requested-With':'XMLHttpRequest'},
            body: JSON.stringify({type:'movie', id, season:1, episode:1, context:'start', returnTo:'/movie/'+id})
          });
          return {status:r.status, contentType:r.headers.get('content-type'), body:(await r.text()).slice(0,4000)};
        }""", {"id": movie_id})
        result["watch_start"] = start
        watch = await page.goto(f"{BASE}/watch/movie", wait_until="domcontentloaded", timeout=30000)
        result["watch_status"] = watch.status if watch else None
        await page.wait_for_timeout(2500)

        async def open_menu():
            try:
                await page.get_by_text("Select a server", exact=True).first.click(timeout=2500)
                await page.wait_for_timeout(300)
                return True
            except Exception:
                return False

        result["menu_opened"] = await open_menu()
        texts = await page.locator("button").all_inner_texts()
        excluded = {"Select a server", "Add server", "Add to Watchlist", "Download", "Filter", "Search", "More"}
        names = []
        for text in texts:
            name = text.strip()
            if name and name not in excluded and not name.lower().startswith("move ") and name not in names:
                names.append(name)
        result["server_names"] = names
        if not test_all:
            names = names[:5]

        rows = []
        for name in names:
            active["server"] = name
            active["responses"] = []
            await open_menu()
            try:
                await page.get_by_text(name, exact=True).last.click(timeout=3000)
                clicked = True
            except Exception as e:
                clicked = False
                click_error = str(e)[:180]
            await page.wait_for_timeout(3000)
            frames = await page.locator("iframe").evaluate_all("(els) => els.map(x => x.src).filter(Boolean)")
            videos = []
            for frame in page.frames:
                try:
                    videos += await frame.evaluate("""() => Array.from(document.querySelectorAll('video')).map(v => ({
                      src:v.currentSrc||v.src||'', readyState:v.readyState, paused:v.paused,
                      error:v.error?.code||null
                    }))""")
                except Exception:
                    pass
            media = [r for r in active["responses"] if 200 <= r["status"] < 300]
            blocked = [r for r in active["responses"] if r["status"] in (401,403,429,451)]
            row = {"server":name,"clicked":clicked,"frames":frames[:5],"videos":videos[:3],
                   "media_responses":media[:8],"blocked":blocked[:4]}
            if not clicked: row["click_error"] = click_error
            rows.append(row)
            print("TITLE_SERVER", json.dumps({"title":title,**row}, ensure_ascii=False), flush=True)
        result["server_results"] = rows
    except Exception as e:
        result["error"] = repr(e)[:500]
    finally:
        await page.close()
    print("TITLE_AUDIT", json.dumps(result, ensure_ascii=False), flush=True)
    return result

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True, args=["--no-sandbox","--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required"])
        context = await browser.new_context(user_agent=UA, ignore_https_errors=True)
        await context.route("**/*", lambda route: route.abort() if route.request.resource_type == "font" else route.continue_())
        results = []
        for i, (title, movie_id) in enumerate(CASES):
            results.append(await inspect_title(context, title, movie_id, test_all=(i == 0)))
        Path("vidbox-live-title-audit.json").write_text(json.dumps(results, indent=2, ensure_ascii=False))
        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
