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

