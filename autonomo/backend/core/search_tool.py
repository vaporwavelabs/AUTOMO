import requests
from bs4 import BeautifulSoup
import urllib.parse
import json
import socket
import subprocess
import time

class LLMSearchEngine:
    def __init__(self, searxng_url="http://localhost:8080", use_tor=True, proxy_url="socks5h://10.152.152.10:9050"):
        self.base_url = searxng_url
        self.use_tor = use_tor
        
        # Note: 10.152.152.10:9050 is the standard Whonix Gateway VM IP for host connections.
        self.proxies = {
            'http': proxy_url,
            'https': proxy_url
        } if use_tor else None

    def _ensure_whonix_running(self):
        """Checks if the Whonix Gateway proxy is open; if not, automatically starts the VM."""
        if not self.use_tor: return
        
        # Test if the proxy port is already accepting connections
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.settimeout(2)
            if s.connect_ex(('10.152.152.10', 9050)) == 0:
                return # Already running
                
        # If not running, start the VM headlessly
        print("[AUTO-START] Whonix Gateway proxy offline. Attempting to boot Whonix-Gateway-LXQt...")
        try:
            result = subprocess.run([r"C:\Program Files\Oracle\VirtualBox\VBoxManage.exe", "startvm", "Whonix-Gateway-LXQt", "--type", "headless"], capture_output=True, text=True)
            if result.returncode != 0 and "already locked" not in result.stderr:
                print(f"[AUTO-START] Failed to start Whonix VM: {result.stderr}")
                return
            elif "already locked" in result.stderr:
                print("[AUTO-START] Whonix Gateway is already running, but proxy port is unresponsive. Waiting for Tor network to bootstrap...")
            else:
                print("[AUTO-START] VM boot command sent. Waiting for Tor proxy to initialize...")
            
            # Poll for proxy availability (can take 30-45 seconds for Tor to fully bootstrap)
            for _ in range(25):
                time.sleep(2)
                with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                    s.settimeout(2)
                    if s.connect_ex(('10.152.152.10', 9050)) == 0:
                        print("[AUTO-START] Whonix Gateway is online and Tor network is routing.")
                        return
            print("[AUTO-START] Warning: VM booted but Tor proxy port 9050 is still unreachable.")
        except Exception as e:
            print(f"[AUTO-START] Failed to start Whonix VM: {e}")

    def search(self, query: str, max_results: int = 5) -> list:
        """
        Queries the local SearXNG instance and returns structured results.
        If use_tor is True, it bypasses the clearnet SearXNG, boots Whonix if needed, and routes directly.
        """
        if self.use_tor:
            self._ensure_whonix_running()
            return self._fallback_search(query, max_results)

        payload = {
            'q': query,
            'format': 'json',
            'pageno': 1
        }
        try:
            response = requests.get(self.base_url, params=payload, timeout=10)
            response.raise_for_status()
            data = response.json()
            
            results = []
            for result in data.get('results', [])[:max_results]:
                results.append({
                    'title': result.get('title'),
                    'url': result.get('url'),
                    'snippet': result.get('content')
                })
            return results
        except requests.exceptions.ConnectionError:
            # Fallback if local SearXNG is offline entirely
            return self._fallback_search(query, max_results)
        except Exception as e:
            return [{"error": f"Failed to fetch search results: {str(e)}"}]

    def _fallback_search(self, query: str, max_results: int = 5) -> list:
        """Fallback to DuckDuckGo Lite HTML scraping. No external API limits."""
        try:
            url = "https://lite.duckduckgo.com/lite/"
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
            data = {'q': query}
            
            response = requests.post(url, headers=headers, data=data, proxies=self.proxies, timeout=20)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            results = []
            
            links = soup.find_all('a', class_='result-link', limit=max_results)
            snippets = soup.find_all('td', class_='result-snippet', limit=max_results)
            
            for link, snippet in zip(links, snippets):
                results.append({
                    'title': link.text.strip(),
                    'url': link.get('href', ''),
                    'snippet': snippet.text.strip()
                })
                
            if not results:
                return [{"error": "Fallback search returned no results."}]
            return results
        except Exception as e:
            return [{"error": f"Fallback search failed: {str(e)}"}]

    def extract_page_content(self, url: str) -> str:
        """
        Scrapes raw text from a webpage, routed through Tor/Whonix Proxy.
        """
        try:
            if self.use_tor:
                self._ensure_whonix_running()
            headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
            response = requests.get(url, headers=headers, proxies=self.proxies, timeout=30)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, 'html.parser')
            for script in soup(["script", "style", "nav", "footer", "header"]):
                script.decompose()
                
            text = soup.get_text(separator=' ')
            lines = (line.strip() for line in text.splitlines())
            chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
            clean_text = '\n'.join(chunk for chunk in chunks if chunk)
            
            return clean_text[:4000]
        except Exception as e:
            return f"Could not extract content from page via Tor: {str(e)}"
