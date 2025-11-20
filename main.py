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
