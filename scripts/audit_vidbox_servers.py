import asyncio
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright

SOURCE = Path("VidBox/src/main/kotlin/recloudstream/VidBoxProvider.kt").read_text()
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
MOVIE_ID = "550"  # fixed public movie fixture       # Fight Club
IMDB_ID = "tt0137523"
TV_ID, SEASON, EPISODE = "1399", "1", "1"  # Game of Thrones S1E1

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
        if "$" in url:
            continue
        if url not in seen:
            seen.add(url)
            out.append((name, url))
    return out

movie_block = source_block("private fun movieServerUrls", "private fun extractJsonObject")
tv_block = source_block("private fun tvServerUrls", "private fun movieServerUrls")
sources = [("movie", *x) for x in build_sources(movie_block, "movie")]
sources += [("tv", *x) for x in build_sources(tv_block, "tv")]

MEDIA_RE = re.compile(r"(?i)(\.m3u8|\.mpd|\.mp4|\.m4s|\.ts)(?:\?|$)|/manifest|/playlist|/stream")
async def inspect(page, name, media, url):
    events = []
    def on_response(resp):
        u = resp.url
        if MEDIA_RE.search(u) or "video/" in (resp.headers.get("content-type", "")):
            events.append({
                "status": resp.status, "url": u[:450],
                "type": resp.headers.get("content-type", "")[:100]
            })
    page.on("response", on_response)
    nav_status, nav_error = None, None
    try:
        response = await page.goto(url, wait_until="domcontentloaded", timeout=12000)
        nav_status = response.status if response else None
    except Exception as e:
        nav_error = str(e)[:180]
    await page.wait_for_timeout(4500)
    # Try the player controls in each frame; the browser is launched with autoplay enabled.
    try:
        for frame in page.frames:
            try:
                await frame.evaluate("""() => {
                  document.querySelectorAll('video').forEach(v => { v.muted=true; const p=v.play(); if(p?.catch) p.catch(()=>{}); });
                }""")
            except Exception:
                pass
    except Exception:
        pass
    await page.wait_for_timeout(2500)
    videos = []
    for frame in page.frames:
        try:
            data = await frame.evaluate("""() => Array.from(document.querySelectorAll('video')).map(v => ({
              src: v.currentSrc || v.src || '',
              readyState: v.readyState, networkState: v.networkState,
              paused: v.paused, error: v.error?.code || null,
              duration: Number.isFinite(v.duration) ? Math.round(v.duration) : null
            }))""")
            videos.extend(data)
        except Exception:
            continue
    good_media = [e for e in events if 200 <= e["status"] < 300]
    playing = any(v["readyState"] >= 2 and not v["paused"] and v["src"] for v in videos)
    if playing:
        result = "PLAYING"
    elif good_media:
        result = "STREAM_RESPONSE_OK"
    elif nav_status in (401, 403, 407, 429, 451):
        result = "BLOCKED"
    elif nav_status and 200 <= nav_status < 300:
        result = "PLAYER_PAGE_ONLY"
    else:
        result = "FAILED"
    title = ""
    try:
        title = (await page.title())[:120]
    except Exception:
        pass
    return {
        "media": media, "server": name, "result": result, "http": nav_status,
        "final_url": page.url[:400], "title": title, "videos": videos[:5],
        "media_responses": good_media[:8], "error": nav_error
    }

async def main():
    print("AUDIT_SOURCE_COUNT", len(sources), flush=True)
    print("AUDIT_TARGETS", "Fight Club (movie 550)", "Game of Thrones S1E1 (tv 1399/1/1)", flush=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True, args=[
            "--no-sandbox", "--autoplay-policy=no-user-gesture-required",
            "--disable-dev-shm-usage"
        ])
        context = await browser.new_context(user_agent=UA, ignore_https_errors=True)
        await context.route("**/*", lambda route: route.abort() if route.request.resource_type in ("font",) else route.continue_())
        page = await context.new_page()
        counts = {}
        results = []
        for media, name, url in sources:
            row = await inspect(page, name, media, url)
            results.append(row)
            counts[row["result"]] = counts.get(row["result"], 0) + 1
            print("SERVER_AUDIT", json.dumps(row, ensure_ascii=False), flush=True)
        print("SERVER_AUDIT_SUMMARY", json.dumps(counts, ensure_ascii=False), flush=True)
        Path("server-audit-results.json").write_text(json.dumps(results, indent=2, ensure_ascii=False))
        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
