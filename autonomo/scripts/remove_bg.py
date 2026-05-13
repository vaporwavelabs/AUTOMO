import os
from PIL import Image
from collections import deque

images = [
    r"C:\Users\exped\.gemini\antigravity\brain\a87febb1-10ba-4205-8cab-23689cf7a2b3\media__1778052301878.jpg",
    r"C:\Users\exped\.gemini\antigravity\brain\a87febb1-10ba-4205-8cab-23689cf7a2b3\media__1778052301886.jpg",
    r"C:\Users\exped\.gemini\antigravity\brain\a87febb1-10ba-4205-8cab-23689cf7a2b3\media__1778052301898.jpg",
    r"C:\Users\exped\.gemini\antigravity\brain\a87febb1-10ba-4205-8cab-23689cf7a2b3\media__1778052301899.jpg",
    r"C:\Users\exped\.gemini\antigravity\brain\a87febb1-10ba-4205-8cab-23689cf7a2b3\media__1778052301905.jpg",
]

output_dir = r"d:\AUTOMO\autonomo\ui\public\assets\avatars"
os.makedirs(output_dir, exist_ok=True)

def flood_fill_transparent(image_path, out_path, tolerance=50):
    img = Image.open(image_path).convert("RGBA")
    width, height = img.size
    pixels = img.load()
    
    bg_color = pixels[0, 0]
    
    def color_distance(c1, c2):
        return max(abs(c1[0]-c2[0]), abs(c1[1]-c2[1]), abs(c1[2]-c2[2]))
    
    visited = set()
    # Start from borders
    queue = deque()
    for x in range(width):
        queue.append((x, 0))
        queue.append((x, height - 1))
    for y in range(height):
        queue.append((0, y))
        queue.append((width - 1, y))
        
    while queue:
        x, y = queue.popleft()
        if (x, y) in visited:
            continue
        visited.add((x, y))
        
        if color_distance(pixels[x, y], bg_color) <= tolerance:
            pixels[x, y] = (0, 0, 0, 0)
            
            if x > 0 and (x-1, y) not in visited: queue.append((x-1, y))
            if x < width - 1 and (x+1, y) not in visited: queue.append((x+1, y))
            if y > 0 and (x, y-1) not in visited: queue.append((x, y-1))
            if y < height - 1 and (x, y+1) not in visited: queue.append((x, y+1))
                    
    img.save(out_path, "PNG")
    print(f"Saved {out_path}")

for i, img_path in enumerate(images):
    flood_fill_transparent(img_path, os.path.join(output_dir, f"ghost_{i+1}.png"))
