## Python Implementation (`main.py`)

```python
import requests
import cloudscraper
from bs4 import BeautifulSoup

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/123.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "en-US,en;q=0.9",
    "Accept": (
        "text/html,application/xhtml+xml,application/xml;"
        "q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8"
    ),
    "Accept-Encoding": "gzip, deflate, br",
    "Referer": "https://medium.com/",
    "Connection": "keep-alive",
}


def scrape_url(url):
    try:
        print(f"Scraping: {url}")
        scraper = cloudscraper.create_scraper(
            browser={"browser": "chrome", "platform": "darwin", "mobile": False}
        )
        scraper.headers.update(HEADERS)

        # Warm up Medium session to pick up cookies Medium expects
        scraper.get("https://medium.com/", timeout=10)

        response = scraper.get(url, timeout=10)
        response.raise_for_status()

        soup = BeautifulSoup(response.text, "html.parser")
        title = soup.title.string if soup.title else "No title found"
        print(f"Title: {title}")

        article = soup.find("article") or soup.find("div", {"data-test-id": "post-content"})
        if not article:
            print("Could not locate article body.")
            return

        paragraphs = [
            " ".join(chunk.strip() for chunk in p.stripped_strings)
            for p in article.find_all(["p", "h2", "h3", "li"])
            if p.get_text(strip=True)
        ]

        if not paragraphs:
            # fallback to full article text
            paragraphs = ["\n".join(article.stripped_strings)]

        print("\n--- Article Content ---\n")
        print("\n\n".join(paragraphs))
        print("\n--- End of Article ---\n")

    except Exception as e:
        print(f"Error scraping {url}: {e}")


if __name__ == "__main__":
    urls = [
        "https://medium.com/stackademic/silero-vad-the-lightweight-high-precision-voice-activity-detector-26889a862636"
    ]

    for url in urls:
        scrape_url(url)
```

## Node.js Implementation (`index.js`)

```javascript
const puppeteer = require("puppeteer-extra");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");

puppeteer.use(StealthPlugin());

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) " +
    "AppleWebKit/537.36 (KHTML, like Gecko) " +
    "Chrome/123.0.0.0 Safari/537.36",
  "Accept-Language": "en-US,en;q=0.9",
  Accept:
    "text/html,application/xhtml+xml,application/xml;" +
    "q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
  "Accept-Encoding": "gzip, deflate, br",
  Referer: "https://medium.com/",
  Connection: "keep-alive",
};

async function scrapeUrl(browser, url) {
  console.log(`Scraping: ${url}`);
  const page = await browser.newPage();
  await page.setUserAgent(HEADERS["User-Agent"]);
  await page.setExtraHTTPHeaders({
    "Accept-Language": HEADERS["Accept-Language"],
  });

  try {
    await page.goto("https://medium.com/", {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    });

    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });

    if (page.url().includes("__cf_chl") || (await page.title()) === "Just a moment...") {
      try {
        await page.waitForNavigation({ waitUntil: "networkidle2", timeout: 45000 });
        await page.waitForFunction(
          () => document.title && !document.title.includes("Just a moment"),
          { timeout: 15000 }
        );
      } catch {
        // ignore timeout and proceed with current page content
      }
    }

    const result = await page.evaluate(() => {
      const pickArticle =
        document.querySelector("article") ||
        document.querySelector('[data-test-id="post-content"]');

      const title = document.title || "No title found";

      if (!pickArticle) {
        return { title, content: [] };
      }

      const nodes = pickArticle.querySelectorAll("p, h2, h3, li");
      const content = Array.from(nodes)
        .map((node) => node.textContent.trim())
        .filter(Boolean);

      if (!content.length) {
        content.push(pickArticle.textContent.trim());
      }

      return { title, content };
    });

    console.log(`Title: ${result.title}`);
    if (!result.content.length) {
      console.log("Could not locate article body.");
    } else {
      console.log("\n--- Article Content ---\n");
      console.log(result.content.join("\n\n"));
      console.log("\n--- End of Article ---\n");
    }
  } catch (error) {
    console.error(`Error scraping ${url}: ${error.message}`);
  } finally {
    await page.close();
  }
}

async function main() {
  const urls = [
    "https://medium.com/stackademic/silero-vad-the-lightweight-high-precision-voice-activity-detector-26889a862636",
  ];

  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    for (const url of urls) {
      await scrapeUrl(browser, url);
    }
  } finally {
    await browser.close();
  }
}

main();
```

## Web Scraping Comparison: Python vs Node.js

### 1. Project Summary
- **Goal**: Scrape the Medium article `https://medium.com/stackademic/silero-vad-the-lightweight-high-precision-voice-activity-detector-26889a862636`.
- **Python stack** (`main.py`): `requests` → `cloudscraper` → `BeautifulSoup`.
- **Node.js stack** (`index.js`): `puppeteer-extra` with stealth plugin → DOM extraction in the browser context.

### 2. Implementation Effort
- **Python**
  - ~40 lines of code.
  - Dependencies: `requests`, `cloudscraper`, `beautifulsoup4`.
  - Quick iteration inside `.venv`; minimal setup.
- **Node.js**
  - ~100 lines plus `package.json`.
  - Dependencies: `cloudscraper`, `cheerio`, `puppeteer`, `puppeteer-extra`, `puppeteer-extra-plugin-stealth`.
  - Required npm initialization, Chromium download, and extra anti-bot handling.

**Takeaway**: Python is faster to implement and easier to maintain for straightforward HTTP scraping.

### 3. Reliability Against Anti-Bot Protection
- Python succeeded because `cloudscraper` currently solves Medium’s Cloudflare challenge. This could break if protections change or if `cloudscraper` lags behind.
- Initial Node HTTP attempts failed (403). Switching to headless Chromium with stealth mode successfully mimicked a human browser and bypassed the challenge consistently.

**Takeaway**: Node with headless automation is more resilient when targeting aggressively protected or highly dynamic pages.

### 4. Performance & Resource Usage
- **Python**
  - Launch time: milliseconds.
  - Memory footprint: tiny (single process).
  - Suitable for serverless or cron jobs scraping many URLs quickly when access is allowed.
- **Node (Puppeteer)**
  - Launch time: several seconds (Chromium start-up).
  - Memory: hundreds of MB per browser instance.
  - Lower throughput unless multiple tabs/page reuse is managed carefully.

**Takeaway**: Python is more resource-efficient for unprotected endpoints; Node’s headless approach trades efficiency for reliability.

### 5. Scalability & Maintainability
- **Python**
  - Easier deployments, smaller containers.
  - Scaling horizontally is cheap but may require external proxy services if more sites add anti-bot layers.
- **Node**
  - Heavier Docker images / CI setup due to Chromium.
  - Needs ongoing maintenance (Chromium/stealth updates) but offers future-proofing for JS-heavy pages and complex interactions.

**Takeaway**: For long-term scraping of protected, dynamic sites, Node.js is better positioned despite operational overhead.

### 6. Recommendations
1. **Default to Python** when HTTP requests are accepted. Faster development, cheaper runtime, simpler maintenance.
2. **Use Node.js (Puppeteer Extra + stealth)** for pages protected by Cloudflare/BotGuard, or when you need full DOM execution, lazy loading, or interactive flows.
3. **Hybrid strategy**: attempt Python first; if a target returns 403/“Just a moment…”, fall back to the Node headless workflow to ensure coverage without always paying the headless cost.

### 7. Next Steps
- Automate both scripts to run against a wider URL list and log success rates, timings, and resource usage for quantitative comparison.
- Containerize each implementation for easier deployment (Python slim image vs Node + Chromium).
- Add structured output (JSON files) if the scraped data needs downstream processing.

This document reflects hands-on implementation results from November 20, 2025. Update the assessment if site protections or dependency capabilities change.

| Criteria | Python (`main.py`) | Node.js (`index.js`) |
| --- | --- | --- |
| Implementation effort | ~40 lines, light dependencies (`requests`, `cloudscraper`, `bs4`); quick to build in `.venv`. | ~100 lines, multiple packages (`cloudscraper`, `cheerio`, `puppeteer`, `puppeteer-extra` + stealth); needs npm setup and Chromium download. |
| Anti-bot reliability | Works today because `cloudscraper` solves the Cloudflare challenge; may break if site tightens protections. | Headless Chromium with stealth reliably mimics a real browser and bypasses Cloudflare interstitials. |
| Performance & resource use | Starts instantly, tiny memory footprint, ideal for high-throughput jobs against lenient endpoints. | Slower startup (Chromium) and high memory usage; lower throughput unless reusing pages/tabs carefully. |
| Scalability & maintenance | Easier deployments, smaller containers; may need proxies or alternative tools as more sites adopt anti-bot defenses. | Heavier images, ongoing Chromium/stealth updates; better suited for JS-heavy or highly protected sites. |
| Recommended use | Default choice when HTTP requests are accepted; pair with fallback if 403s appear. | Use for Cloudflare/BotGuard-protected pages or when full DOM execution/interaction is required. |

