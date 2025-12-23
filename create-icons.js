/**
 * Simple script to create placeholder icons for the Chrome extension
 * Creates icon16.png, icon48.png, and icon128.png
 */

const fs = require('fs');
const path = require('path');

// Simple function to create a PNG icon using data URL
function createIcon(size, filename) {
  // Create an SVG icon with a simple "Ad Block" design
  const svg = `
    <svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <!-- Background -->
      <rect width="${size}" height="${size}" fill="#1a73e8" rx="${size * 0.15}"/>

      <!-- "No Ads" symbol - circle with slash -->
      <circle cx="${size/2}" cy="${size/2}" r="${size * 0.3}"
              fill="none" stroke="white" stroke-width="${size * 0.1}"/>
      <line x1="${size * 0.3}" y1="${size * 0.7}"
            x2="${size * 0.7}" y2="${size * 0.3}"
            stroke="white" stroke-width="${size * 0.1}"
            stroke-linecap="round"/>
    </svg>
  `;

  // For Node.js, we'll create SVG files instead
  // In a real scenario, you'd use a library like 'sharp' or 'canvas' to convert to PNG
  const svgPath = path.join(__dirname, 'public', 'icons', filename.replace('.png', '.svg'));
  fs.writeFileSync(svgPath, svg.trim());

  console.log(`Created ${svgPath}`);
  return svgPath;
}

// Create icons directory if it doesn't exist
const iconsDir = path.join(__dirname, 'public', 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

console.log('Creating icon files...\n');

// Create SVG versions (we'll convert to PNG using an online tool or ImageMagick)
createIcon(16, 'icon16.png');
createIcon(48, 'icon48.png');
createIcon(128, 'icon128.png');

console.log('\nSVG files created!');
console.log('Note: These are SVG files. For production, convert them to PNG using:');
console.log('  - ImageMagick: convert icon.svg icon.png');
console.log('  - Online tool: https://cloudconvert.com/svg-to-png');
console.log('  - Or install sharp: npm install sharp');
