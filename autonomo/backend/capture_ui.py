from playwright.sync_api import sync_playwright
import time

def take_screenshot():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        
        # Navigate to dashboard
        page.goto("http://localhost:5173")
        time.sleep(3) # Wait for load
        
        # We need to log in since there is an auth wall
        page.fill('input[placeholder="Email Address"]', "test@example.com")
        page.fill('input[type="password"]', "password")
        page.click('button:has-text("Sign Up")')
        time.sleep(2)
        
        # Type the trigger word into chat input to simulate a report
        page.fill('input[placeholder*="Message"]', "[TEAM REPORT GENERATED] Fake report data")
        page.keyboard.press("Enter")
        time.sleep(1)
        
        # Click on the generated report element
        page.click('div:has-text("Click to View Full Screen")')
        time.sleep(1)
        
        # Take a screenshot
        page.screenshot(path=r"d:\AUTOMO\team_report_fixed.png")
        browser.close()

if __name__ == "__main__":
    take_screenshot()
