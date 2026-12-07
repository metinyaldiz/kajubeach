import asyncio, json
from pathlib import Path
from playwright.async_api import async_playwright

BASE = "https://vidbox.wtf"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36"
CASES = [("Clayface", "1400940"), ("Spider-Man: Brand New Day", "969681")]

async def inspect_title(context, title, movie_id, test_all):
    page = await context.new_page()
    result = {"title": title, "id": movie_id}
    active = {"server": "", "responses": [], "failures": []}
    def on_response(resp):
        ctype = resp.headers.get("content-type", "")
        if any(x in resp.url.lower() for x in (".m3u8", ".mpd", ".mp4", "/api/", "stream", "manifest")) or "video/" in ctype:
            active["responses"].append({"status": resp.status, "url": resp.url[:350], "type": ctype[:100]})
    page.on("response", on_response)
    page.on("requestfailed", lambda req: active["failures"].append({"url":req.url[:300],"error":req.failure}))
    try:
        response = await page.goto(f"{BASE}/movie/{movie_id}", wait_until="domcontentloaded", timeout=20000)
        result["detail_status"] = response.status if response else None
        result["detail_title"] = (await page.locator("h1").first.inner_text(timeout=5000)).strip()
        start = await page.evaluate("""async ({id}) => {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 10000);
          try {
            const r = await fetch('/api/watch/start', {
              method:'POST', credentials:'same-origin', signal:controller.signal,
              headers:{'Content-Type':'application/json','Accept':'application/json, text/plain, */*','X-Requested-With':'XMLHttpRequest'},
              body:JSON.stringify({type:'movie',id,season:1,episode:1,context:'start',returnTo:'/movie/'+id})
            });
            return {status:r.status,contentType:r.headers.get('content-type'),body:(await r.text()).slice(0,3000)};
          } catch(e) { return {error:String(e)}; }
          finally { clearTimeout(timer); }
        }""", {"id":movie_id})
        result["watch_start"] = start
        watch = await page.goto(f"{BASE}/watch/movie", wait_until="domcontentloaded", timeout=20000)
        result["watch_status"] = watch.status if watch else None
        await page.wait_for_timeout(1500)

        async def open_menu():
            try:
                await page.get_by_text("Select a server", exact=True).first.click(timeout=1200)
                await page.wait_for_timeout(200)
                return True
            except Exception:
                return False

        result["menu_opened"] = await open_menu()
        texts = await page.locator("button").all_inner_texts()
        excluded = {"Select a server","Add server","Add to Watchlist","Download","Filter","Search","More"}
        names = []
        for value in texts:
            name = value.strip()
            if name and name not in excluded and not name.lower().startswith("move ") and name not in names:
                names.append(name)
        result["server_names"] = names
        selected_names = names if test_all else names[:5]
        rows = []
        for name in selected_names:
            active["server"] = name
            active["responses"] = []
            active["failures"] = []
            await open_menu()
            try:
                await page.get_by_text(name, exact=True).last.click(timeout=1500)
                clicked, click_error = True, None
            except Exception as e:
                clicked, click_error = False, str(e)[:150]
            await page.wait_for_timeout(1400)
            frames = await page.locator("iframe").evaluate_all("(els)=>els.map(x=>x.src).filter(Boolean)")
            videos = []
            for frame in page.frames:
                try:
                    videos += await frame.evaluate("""()=>Array.from(document.querySelectorAll('video')).map(v=>({
                      src:v.currentSrc||v.src||'',readyState:v.readyState,paused:v.paused,error:v.error?.code||null
                    }))""")
                except Exception: pass
            row = {"server":name,"clicked":clicked,"frames":frames[:5],"videos":videos[:3],
                   "responses":active["responses"][:8],"request_failures":active["failures"][:5]}
            if click_error: row["click_error"] = click_error
            rows.append(row)
            print("TITLE_SERVER",json.dumps({"title":title,**row},ensure_ascii=False),flush=True)
        result["server_results"] = rows
    except Exception as e:
        result["error"] = repr(e)[:500]
    finally:
        await page.close()
    print("TITLE_AUDIT",json.dumps(result,ensure_ascii=False),flush=True)
    return result

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True,args=["--no-sandbox","--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required"])
        context = await browser.new_context(user_agent=UA,ignore_https_errors=True)
        await context.route("**/*",lambda route: route.abort() if route.request.resource_type=="font" else route.continue_())
        results=[]
        for i,(title,movie_id) in enumerate(CASES):
            results.append(await inspect_title(context,title,movie_id,test_all=(i==0)))
        Path("server-audit-results.json").write_text(json.dumps(results,indent=2,ensure_ascii=False))
        await browser.close()

if __name__=="__main__":
    asyncio.run(main())
