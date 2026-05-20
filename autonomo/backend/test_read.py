import requests
from bs4 import BeautifulSoup
try:
    url = "https://www.honolulumagazine.com/where-eat-not-first-time-oahu/"
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}
    response = requests.get(url, headers=headers, timeout=10)
    soup = BeautifulSoup(response.text, "html.parser")
    for element in soup(["script", "style", "nav", "footer", "header"]):
        element.extract()
    text = soup.get_text(separator=' ', strip=True)
    print("Success, length:", len(text))
    print(text[:200])
except Exception as e:
    print(f"Error: {e}")
