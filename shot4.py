from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch()
    for n in 'AB':
        pg=b.new_page(viewport={'width':390,'height':844});pg.goto(f'file:///home/claude/kids/pub{n}/index.html');pg.wait_for_timeout(1500);print(n,pg.eval_on_selector_all('button','e=>e.map(x=>x.innerText.trim())')[:4])
