import os
import random
import logging
from PIL import Image

logger = logging.getLogger(__name__)

class SpawnArtEngine:
    def __init__(self, layers_dir="core/layers", output_dir="../ui/public/assets/avatars"):
        self.layers_dir = layers_dir
        self.output_dir = output_dir
        self.image_size = (1024, 1024)
        self._ensure_directories()

    def _ensure_directories(self):
        os.makedirs(self.output_dir, exist_ok=True)
        # Create base layer folders if they don't exist
        layer_folders = [
            "00_Background",
            "01_Body",
            "02_Clothing",
            "03_Mouth",
            "04_Eyes",
            "05_Headwear",
            "06_Accessory"
        ]
        for folder in layer_folders:
            os.makedirs(os.path.join(self.layers_dir, folder), exist_ok=True)

    def _get_random_layer(self, folder_path: str):
        if not os.path.exists(folder_path):
            return None
        files = [f for f in os.listdir(folder_path) if f.endswith('.png')]
        if not files:
            return None
        return os.path.join(folder_path, random.choice(files))

    def generate_avatar(self, spawn_name: str, pra_traits: dict) -> str:
        """
        Generates a layered avatar based on the SPAWNR Art Engine logic.
        Uses PRA traits as a seed or weight for specific layers (if needed).
        """
        logger.info(f"Generating avatar for {spawn_name}...")
        
        # Base canvas
        base_image = Image.new("RGBA", self.image_size, (0, 0, 0, 0))
        
        layer_folders = sorted([f for f in os.listdir(self.layers_dir) if os.path.isdir(os.path.join(self.layers_dir, f))])
        
        layers_used = []
        for folder in layer_folders:
            folder_path = os.path.join(self.layers_dir, folder)
            layer_file = self._get_random_layer(folder_path)
            
            if layer_file:
                try:
                    layer_img = Image.open(layer_file).convert("RGBA")
                    # Resize layer to fit canvas if needed
                    if layer_img.size != self.image_size:
                        layer_img = layer_img.resize(self.image_size, Image.NEAREST)
                    base_image = Image.alpha_composite(base_image, layer_img)
                    layers_used.append(os.path.basename(layer_file))
                except Exception as e:
                    logger.error(f"Failed to process layer {layer_file}: {e}")

        # Fallback: if no layers were found, generate a colored square with text
        if not layers_used:
            from PIL import ImageDraw, ImageFont
            logger.warning("No PNG layers found. Generating fallback placeholder avatar.")
            base_image = Image.new("RGBA", self.image_size, (20, 20, 25, 255))
            draw = ImageDraw.Draw(base_image)
            # Draw a simple shape representing the 'ghost/blob'
            draw.ellipse((256, 256, 768, 800), fill=(random.randint(50,255), random.randint(50,255), random.randint(50,255), 255))
        
        filename = f"{spawn_name.lower().replace(' ', '_')}.png"
        output_path = os.path.join(self.output_dir, filename)
        
        try:
            base_image.save(output_path, "PNG")
            logger.info(f"Avatar generated successfully: {output_path}")
            return f"/assets/avatars/{filename}"
        except Exception as e:
            logger.error(f"Failed to save avatar: {e}")
            return ""

avatar_engine = SpawnArtEngine()
