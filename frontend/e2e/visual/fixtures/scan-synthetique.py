"""Fabrique scan-synthetique.jp2 : une page scannée factice (aucune donnée réelle), compressée en JPEG 2000.

Sert au test visuel de l'aperçu PDF (e2e/visual/pdf-preview.visual.ts) : les PDF scannés embarquent
souvent leurs pages en JPEG 2000, que pdf.js ne décode qu'avec ses fichiers wasm.

Relancer depuis ce dossier :
  docker run --rm --memory 1g -v "$PWD:/w" -w /w python:3.12-alpine \
    sh -c "pip install -q pillow==12.0.0 && python scan-synthetique.py"
"""
import random

from PIL import Image, ImageDraw, features

assert features.check("jpg_2000"), "Pillow sans JPEG 2000"
random.seed(237)

WIDTH, HEIGHT = 620, 877  # A4 à 75 points par pouce
PAPER = 245
image = Image.new("L", (WIDTH, HEIGHT), PAPER)
pixels = image.load()

# Grain du papier.
for _ in range(WIDTH * HEIGHT // 6):
    pixels[random.randrange(WIDTH), random.randrange(HEIGHT)] = random.randint(225, 255)

draw = ImageDraw.Draw(image)
draw.rectangle((60, 60, 360, 84), fill=30)  # titre
y = 130
while y < HEIGHT - 190:
    x = 60
    while True:
        word = random.randint(18, 70)
        if x + word > WIDTH - 60:
            break
        draw.rectangle((x, y, x + word, y + 9), fill=random.randint(20, 60))  # un « mot »
        x += word + random.randint(8, 14)
    y += random.choice((22, 22, 22, 40))  # interligne, parfois un paragraphe
draw.ellipse((WIDTH - 200, HEIGHT - 170, WIDTH - 80, HEIGHT - 50), outline=70, width=4)  # cachet

image = image.rotate(0.6, fillcolor=PAPER)  # léger biais de numérisation
image.save("scan-synthetique.jp2", quality_mode="rates", quality_layers=[30], irreversible=True)
print("scan-synthetique.jp2", image.size)
