import asyncio
import json
import re
from pathlib import Path
from playwright.async_api import async_playwright

SOURCE = Path("VidBox/src/main/kotlin/recloudstream/VidBoxProvider.kt").read_text()
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36"
BASE = "https://vidbox.wtf"
MOVIE_ID, IMDB_ID = "550", "tt0137523"
TV_ID, SEASON, EPISODE = "1399", "1", "1"

def source_block(start, end):
    a = SOURCE.index(start)
    b = SOURCE.index(end, a) if end else len(SOURCE)
    return SOURCE[a:b]

def build_sources(block, media):
    rows = re.findall(r'"([^"]+)"\s+to\s+"([^"]+)"', block)
    out, seen = [], set()
    for name, raw in rows:
        url = raw.replace("$vidriftBase", "https://embed.vidrift.net")
        url = url.replace("$id", MOVIE_ID if media == "movie" else TV_ID)
        url = url.replace("$imdbId", IMDB_ID)
        url = url.replace("$season", SEASON).replace("$episode", EPISODE)
        url = url.replace("$path", f"{TV_ID}/{SEASON}/{EPISODE}")
        if "$" in url or not url.startswith("https://"):
            continue
        if url not in seen:
            seen.add(url)
            out.append((name, url))
    return out

tv_block = source_block("private fun tvServerUrls", "private fun movieServerUrls")
movie_block = source_block("private fun movieServerUrls", "private fun extractJsonObject")
sources = [("movie", *x) for x in build_sources(movie_block, "movie")]
sources += [("tv", *x) for x in build_sources(tv_block, "tv")]

MEDIA_RE = re.compile(r"(?i)(\.m3u8|\.mpd|\.mp4|\.m4s|\.ts)(?:\?|$)|/manifest|/playlist|/stream")

async def inspect_site_flow(context):
    page = await context.new_page()
    result = {"test": "VidBox actual Select a server UI"}
    active = {"server": "", "responses": []}
    page.on("response", lambda resp: active["responses"].append({
        "status": resp.status, "url": resp.url[:350],
        "type": resp.headers.get("content-type", "")[:100]
    }) if MEDIA_RE.search(resp.url) or "video/" in resp.headers.get("content-type", "") else None)
    try:
        response = await page.goto(BASE + "/movie/" + MOVIE_ID, wait_until="domcontentloaded", timeout=12000)
        result["detail_http"] = response.status if response else None
        try:
            await page.get_by_text("Play", exact=True).first.click(timeout=5000)
            result["play_clicked"] = True
        except Exception as e:
            result["play_clicked"] = False
            result["click_error"] = str(e)[:160]
        await page.wait_for_timeout(1000)
        result["watch_start_api"] = await page.evaluate("""async ({id}) => {
          const r = await fetch('/api/watch/start', {
            method: 'POST', headers: {'Content-Type':'application/json'},
            body: JSON.stringify({type:'movie', id, season:1, episode:1, context:'start', returnTo:'/movie/'+id})
          });
          return {status:r.status, body:(await r.text()).slice(0,500)};
        }""", {"id": MOVIE_ID})
        response = await page.goto(BASE + "/watch/movie", wait_until="domcontentloaded", timeout=12000)
        result["watch_http"] = response.status if response else None
        await page.wait_for_timeout(2000)

        async def open_server_menu():
            try:
                await page.get_by_text("Select a server", exact=True).first.click(timeout=2500)
                await page.wait_for_timeout(350)
                return True
            except Exception:
                return False

        result["menu_opened"] = await open_server_menu()
        buttons = await page.locator("button").all_inner_texts()
        excluded = {"Select a server", "Add server", "Add to Watchlist", "Download", "Filter", "Search", "More"}
        names = []
        for value in buttons:
            name = value.strip()
            if not name or name in excluded or name.lower().startswith("move "):
                continue
            if name not in names:
                names.append(name)
        result["server_buttons_found"] = names
        try:
            await page.get_by_text("Select a server", exact=True).first.click(timeout=2000)
            await page.wait_for_timeout(250)
        except Exception:
            pass
        ui_results = []
        for name in names:
            active["server"] = name
            active["responses"] = []
            menu_ok = await open_server_menu()
            try:
                await page.get_by_text(name, exact=True).last.click(timeout=3000)
                click_ok = True
            except Exception as e:
                click_ok = False
                click_error = str(e)[:120
                ]
            await page.wait_for_timeout(2500)
            for frame in page.frames:
                try:
                    await frame.evaluate("""() => document.querySelectorAll('video').forEach(v => {
                      v.muted=true; const p=v.play(); if(p?.catch) p.catch(()=>{});
                    })""")
                except Exception:
                    pass
            await page.wait_for_timeout(700)
            videos = []
            for frame in page.frames:
                try:
                    videos.extend(await frame.evaluate("""() => Array.from(document.querySelectorAll('video')).map(v => ({
                      src:v.currentSrc||v.src||'', readyState:v.readyState, paused:v.paused,
                      error:v.error?.code||null, duration:Number.isFinite(v.duration)?Math.round(v.duration):null
                    }))"""))
                except Exception:
                    pass
            frame_urls = await page.locator("iframe").evaluate_all("(els) => els.map(x => x.src).filter(Boolean)")
            media_ok = [r for r in active["responses"] if 200 <= r["status"] < 300]
            blocked = [r for r in active["responses"] if r["status"] in (401,403,429,451)]
            playing = any(v["readyState"] >= 2 and not v["paused"] and v["src"] for v in videos)
            if playing:
                state = "PLAYING"
            elif media_ok:
                state = "STREAM_RESPONSE_OK"
            elif blocked:
                state = "BLOCKED"
            elif frame_urls:
                state = "FRAME_ONLY"
            else:
                state = "NO_FRAME"
            row = {
                "server": name, "menu_opened": menu_ok, "click_ok": click_ok,
                "result": state, "frames": frame_urls[:8], "videos": videos[:4],
                "media_responses": media_ok[:5], "blocked_responses": blocked[:3]
            }
            if not click_ok:
                row["click_error"] = click_error
            ui_results.append(row)
            print("SITE_SERVER_AUDIT", json.dumps(row, ensure_ascii=False), flush=True)
        result["server_ui_summary"] = {}
        for row in ui_results:
            result["server_ui_summary"][row["result"]] = result["server_ui_summary"].get(row["result"], 0) + 1
        result["server_ui_results"] = ui_results
        result["watch_url"] = page.url
    except Exception as e:
        result["error"] = str(e)[:240]
    finally:
        await page.close()
    print("SITE_PLAYER_FLOW", json.dumps(result, ensure_ascii=False), flush=True)
    return result

async def main():
    print("AUDIT_TARGET", "VidBox movie 550 - actual Select a server UI", flush=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True, args=[
            "--no-sandbox", "--autoplay-policy=no-user-gesture-required", "--disable-dev-shm-usage"
        ])
        context = await browser.new_context(
            user_agent=UA, ignore_https_errors=True,
            extra_http_headers={"Referer": BASE + "/watch/movie"}
        )
        await context.route("**/*", lambda route: route.abort() if route.request.resource_type == "font" else route.continue_())
        site_flow = await inspect_site_flow(context)
        summary = site_flow.get("server_ui_summary", {})
        print("SERVER_AUDIT_SUMMARY", json.dumps(summary, ensure_ascii=False), flush=True)
        Path("server-audit-results.json").write_text(json.dumps({
            "site_flow": site_flow, "summary": summary
        }, indent=2, ensure_ascii=False))
        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
