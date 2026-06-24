/**
 * Generate a random hex color code
 * @returns A random hex color string (e.g., "#FF5733")
 */
export const RandomHexColor = (): string => {
  // Generate a random number between 0 and 16777215 (0xFFFFFF)
  const randomColor = Math.floor(Math.random() * 16777215);
  // Convert to hexadecimal and pad with zeros to ensure 6 digits
  const hexColor = randomColor.toString(16).padStart(6, '0');
  // Return with # prefix
  return `#${hexColor}`;
};

/**
 * Generate a random hex color with constraints to ensure good visibility
 * @param options Optional constraints for color generation
 * @returns A random hex color string with good contrast
 */
export const RandomVisibleColor = (options?: {
  minBrightness?: number; // Minimum brightness (0-255), default: 50
  maxBrightness?: number; // Maximum brightness (0-255), default: 200
}): string => {
  const minBrightness = options?.minBrightness ?? 50;
  const maxBrightness = options?.maxBrightness ?? 200;

  // Generate RGB values within the specified brightness range
  const r = Math.floor(Math.random() * (maxBrightness - minBrightness) + minBrightness);
  const g = Math.floor(Math.random() * (maxBrightness - minBrightness) + minBrightness);
  const b = Math.floor(Math.random() * (maxBrightness - minBrightness) + minBrightness);

  // Convert to hex and pad with zeros
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
};

/**
 * Generate a random color from a predefined palette
 * @returns A hex color from a set of visually distinct colors
 */
export const RandomPaletteColor = (): string => {
  const colorPalette = [
    '#FF6B6B', // Coral
    '#4ECDC4', // Turquoise
    '#45B7D1', // Sky Blue
    '#FFBE0B', // Amber
    '#FB5607', // Orange
    '#8338EC', // Violet
    '#3A86FF', // Azure
    '#38B000', // Green
    '#9D4EDD', // Purple
    '#FF006E', // Pink
    '#0077B6', // Blue
    '#2A9D8F'  // Teal
  ];

  const randomIndex = Math.floor(Math.random() * colorPalette.length);
  return colorPalette[randomIndex];
};

/**
 * Generate a random HSL color
 * @param options Optional constraints for HSL generation
 * @returns A random HSL color string (e.g., "hsl(120, 100%, 50%)")
 */
export const RandomHSLColor = (options?: {
  saturation?: [number, number]; // Saturation range (0-100), default: [50, 100]
  lightness?: [number, number];   // Lightness range (0-100), default: [40, 80]
}): string => {
  // Full range for hue (0-360)
  const hue = Math.floor(Math.random() * 361);

  // Default or custom saturation range
  const satMin = options?.saturation?.[0] ?? 50;
  const satMax = options?.saturation?.[1] ?? 100;
  const saturation = Math.floor(Math.random() * (satMax - satMin + 1) + satMin);

  // Default or custom lightness range
  const lightMin = options?.lightness?.[0] ?? 40;
  const lightMax = options?.lightness?.[1] ?? 80;
  const lightness = Math.floor(Math.random() * (lightMax - lightMin + 1) + lightMin);

  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
};
