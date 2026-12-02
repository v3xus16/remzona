# === ЧАСТЬ 1: НАЧАЛО ===
import csv
import json
import time
import requests
from playwright.sync_api import sync_playwright

HOST = "https://www." + "etsp.ru"
PARTS_API = "https://google.com"

BRANDS = [
    "sitrak", "shacman", "howo", "faw", "foton", "jac", "dongfeng",
    "kamaz", "maz", "mercedes-benz", "man", "scania", "volvo", "daf"
]

MAX_PAGES_PER_SUBCAT = 3  # Оптимально: ~4000 ходовых позиций, сайт летает без лагов


def send_batch(items, clear_first=False):
    if not items and not clear_first:
        return

    mode = "w" if clear_first else "a"
    with open("etsp_backup.csv", mode, newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        if clear_first:
            w.writerow(["Артикул", "Название", "Цена", "Наличие", "Фото", "Ссылка"])
        w.writerows(items)

    try:
        payload = json.dumps({"action": "upload_parts", "items": items, "clear": clear_first}).encode("utf-8")
        res = requests.post(PARTS_API, data=payload, headers={"Content-Type": "text/plain;charset=utf-8"}, timeout=15)
        if res.status_code == 200 and '"ok":true' in res.text:
            print(f"  [>>>] Залито в Google Таблицу: {len(items)} шт.")
    except Exception:
        pass


def run():
    seen = set()
    batch = []
    first_upload = True

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36",
            viewport={"width": 1366, "height": 768}
        )
        page = context.new_page()
        page.route("**/*.{png,jpg,jpeg,webp,gif,svg,woff,woff2,ttf}", lambda r: r.abort())

        print("Подключаюсь к etsp.ru...")
        page.goto(HOST + "/", wait_until="domcontentloaded", timeout=30000)
        page.wait_for_timeout(1500)

        for brand in BRANDS:
            brand_url = f"{HOST}/catalogue/{brand}"
            print(f"\n=== МАРКА: {brand.upper()} ===")

            try:
                page.goto(brand_url, wait_until="domcontentloaded", timeout=20000)
                page.wait_for_timeout(1000)
            except Exception:
                continue

            subcats = page.evaluate("""(brandSlug) => {
                const links = Array.from(document.querySelectorAll('a[href*="/catalogue/' + brandSlug + '/"]'));
                const urls = new Set();
                links.forEach(a => {
                    const clean = a.href.split('?')[0].replace(/\\/$/, '');
                    if (clean.split('/').length >= 6) urls.add(clean);
                });
                return Array.from(urls);
            }""", brand)

            if not subcats:
                subcats = [brand_url]
# === ЧАСТЬ 1: КОНЕЦ ===
# === ЧАСТЬ 2: НАЧАЛО ===
            for sub_url in subcats:
                sub_name = sub_url.split("/")[-1]
                for page_num in range(1, MAX_PAGES_PER_SUBCAT + 1):
                    url = f"{sub_url}?page={page_num}"
                    try:
                        page.goto(url, wait_until="domcontentloaded", timeout=20000)
                        page.wait_for_selector('a[href*="/product/"]', timeout=4000)
                    except Exception:
                        break

                    cards = page.evaluate("""() => {
                        const out = [];
                        const links = document.querySelectorAll('a[href*="/product/"]');
                        const used = new Set();

                        links.forEach(a => {
                            const href = a.href;
                            if (used.has(href)) return;
                            let card = a.parentElement;
                            for (let i = 0; i < 4 && card; i++) {
                                if ((card.innerText || '').includes('₽')) break;
                                card = card.parentElement;
                            }
                            if (!card) return;

                            const text = card.innerText || '';
                            const priceMatch = text.match(/([\\d\\s\\u00A0]+[,.]?\\d*)\\s*₽/);
                            if (!priceMatch) return;

                            used.add(href);
                            const lines = text.split('\\n').map(s => s.trim()).filter(Boolean);
                            const title = lines.find(l => !l.includes('₽') && !l.startsWith('Производитель') && l !== 'Купить' && l.length > 4) || '';
                            const brandLine = lines.find(l => l.startsWith('Производитель:')) || '';
                            const artLine = lines.find(l => /^[A-Z0-9\\-\\.\\/]{4,}$/i.test(l) && !l.includes('₽') && !l.startsWith('Производитель')) || '—';
                            const imgEl = card.querySelector('img');
                            const img = imgEl ? (imgEl.getAttribute('data-src') || imgEl.getAttribute('src') || '') : '';

                            out.push({
                                art: artLine,
                                title: title + (brandLine ? ' (' + brandLine.replace('Производитель:', '').trim() + ')' : ''),
                                priceRaw: priceMatch[1],
                                img: img,
                                url: href
                            });
                        });
                        return out;
                    }""")

                    if not cards:
                        break

                    added = 0
                    for c in cards:
                        digits = "".join(ch for ch in c["priceRaw"].split(",")[0].split(".")[0] if ch.isdigit())
                        if not digits or int(digits) <= 0 or not c["title"]:
                            continue
                        key = (c["art"], c["title"])
                        if key in seen:
                            continue
                        seen.add(key)

                        img_url = c["img"]
                        if img_url.startswith("/"):
                            img_url = HOST + img_url

                        batch.append([
                            c["art"],
                            c["title"],
                            int(digits),
                            "В наличии (Склад Омега)",
                            img_url,
                            c["url"]
                        ])
                        added += 1

                    print(f"  [{sub_name}] стр.{page_num}: +{added} шт. (всего: {len(seen)})")

                    if len(batch) >= 100:
                        send_batch(batch, clear_first=first_upload)
                        first_upload = False
                        batch = []

                    if added == 0:
                        break

        if batch:
            send_batch(batch, clear_first=first_upload)

        browser.close()

    print(f"\nГОТОВО! Всего загружено: {len(seen)} позиций")


if __name__ == "__main__":
    run()
# === ЧАСТЬ 2: КОНЕЦ ===
