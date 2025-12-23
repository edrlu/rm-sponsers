#!/usr/bin/env python3
"""
Creates placeholder PNG icons for the Chrome extension
Requires: pip install Pillow
"""

from PIL import Image, ImageDraw, ImageFont
import os

def create_icon(size, filename):
    """Create a simple icon with the specified size"""
    # Create a new image with a blue background
    img = Image.new('RGB', (size, size), color='#1a73e8')
    draw = ImageDraw.Draw(img)

    # Draw a circle with a slash through it (no ads symbol)
    center = size // 2
    radius = int(size * 0.35)

    # Draw white circle outline
    draw.ellipse(
        [center - radius, center - radius, center + radius, center + radius],
        outline='white',
        width=max(2, size // 16)
    )

    # Draw diagonal slash
    slash_offset = int(radius * 0.7)
    draw.line(
        [center - slash_offset, center + slash_offset,
         center + slash_offset, center - slash_offset],
        fill='white',
        width=max(2, size // 16)
    )

    # Save the image
    icons_dir = os.path.join(os.path.dirname(__file__), 'public', 'icons')
    os.makedirs(icons_dir, exist_ok=True)
    filepath = os.path.join(icons_dir, filename)
    img.save(filepath, 'PNG')
    print(f'Created {filepath}')

if __name__ == '__main__':
    print('Creating Chrome extension icons...\n')

    try:
        create_icon(16, 'icon16.png')
        create_icon(48, 'icon48.png')
        create_icon(128, 'icon128.png')
        print('\n✓ All icons created successfully!')
    except Exception as e:
        print(f'\n✗ Error: {e}')
        print('\nPlease install Pillow: pip install Pillow')
