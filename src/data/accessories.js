// Caps, belts and wallets
import { FINISHES } from './footwear.js';
export { FINISHES };

// what the four colours of each collection colour, in order
export const KINDS = {
  caps: {
    title: 'Caps', noun: 'Cap', heading: 'Style',
    models: { Baseball: 4999, Snapback: 5499, Dad: 4499, Bucket: 5999, 'Sun hat': 6999, Beanie: 3999 },
    parts: ['crown', 'brim', 'trim', 'logo'],
    finish: ['Matte', 'Matte', 'Satin', 'Satin'],
    sizes: ['S', 'M', 'L', 'XL'], sizeLabel: 'Size',
    places: [['side', 'On the side'], ['back', 'At the back']],
    colourways: {
      'Noir Or': ['#141414', '#141414', '#d4af6a', '#f4efe4'],
      'Ivory Gold': ['#f1ead9', '#f1ead9', '#d4af6a', '#7a5a1f'],
      'Bordeaux': ['#4a1220', '#4a1220', '#d4af6a', '#f4efe4'],
      'Emerald': ['#0f3d32', '#111111', '#d4af6a', '#f4efe4'],
      'Navy': ['#14264a', '#14264a', '#c9ccd3', '#f4efe4'],
    },
  },
  belts: {
    title: 'Belts', noun: 'Belt', heading: 'Style',
    models: { Dress: 7999, Classic: 8999, Statement: 14999, Slim: 6999, Sport: 5999 },
    parts: ['strap', 'edge', 'buckle', 'stitching'],
    finish: ['Satin', 'Matte', 'Metallic', 'Satin'],
    sizes: [28, 30, 32, 34, 36, 38, 40, 42], sizeLabel: 'Waist (inches)',
    places: [['tail', 'On the strap']],
    colourways: {
      'Noir Or': ['#141414', '#0a0a0a', '#d4af6a', '#d4af6a'],
      'Cognac': ['#8a4b22', '#4a2410', '#d4af6a', '#e7dcc6'],
      'Ivory Gold': ['#f1ead9', '#d9c3a0', '#d4af6a', '#d4af6a'],
      'Bordeaux': ['#4a1220', '#1d0a10', '#c9ccd3', '#c9ccd3'],
      'Emerald': ['#0f3d32', '#06201a', '#d4af6a', '#d4af6a'],
    },
  },
  wallets: {
    title: 'Wallets', noun: 'Wallet', heading: 'Style',
    models: { Bifold: 8999, Cardholder: 5999, Long: 11999, Clutch: 15999, Mini: 4999 },
    parts: ['body', 'edge', 'hardware', 'stitching'],
    finish: ['Satin', 'Matte', 'Metallic', 'Matte'],
    sizes: [], sizeLabel: '',
    places: [['front', 'On the front']],
    colourways: {
      'Noir Or': ['#141414', '#0a0a0a', '#d4af6a', '#d4af6a'],
      'Cognac': ['#8a4b22', '#4a2410', '#d4af6a', '#e7dcc6'],
      'Ivory Gold': ['#f1ead9', '#d9c3a0', '#d4af6a', '#d4af6a'],
      'Bordeaux': ['#4a1220', '#1d0a10', '#d4af6a', '#d4af6a'],
      'Emerald': ['#0f3d32', '#06201a', '#d4af6a', '#d4af6a'],
    },
  },
};

// the name shown for each model
export function displayName(kind, model) {
  if (kind === 'caps') return ['Bucket', 'Beanie'].includes(model) ? (model === 'Bucket' ? 'Bucket hat' : 'Beanie') : model === 'Sun hat' ? model : model + ' cap';
  if (kind === 'belts') return model + ' belt';
  return model === 'Cardholder' ? model : model + ' wallet';
}