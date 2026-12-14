import type { ImageSourcePropType } from 'react-native';

export interface ShelfDecoration {
  id: string;
  label: string;
  source: ImageSourcePropType;
}

// Static require calls keep Metro bundling reliable for all 12 shelf decorations.
export const SHELF_DECORATIONS: ShelfDecoration[] = [
  { id: 'deco-1', label: 'Decoration 1', source: require('../../assets/decorations/deco-icon1.png') },
  { id: 'deco-2', label: 'Decoration 2', source: require('../../assets/decorations/deco-icon2.png') },
  { id: 'deco-3', label: 'Decoration 3', source: require('../../assets/decorations/deco-icon3.png') },
  { id: 'deco-4', label: 'Decoration 4', source: require('../../assets/decorations/deco-icon4.png') },
  { id: 'deco-5', label: 'Decoration 5', source: require('../../assets/decorations/deco-icon5.png') },
  { id: 'deco-6', label: 'Decoration 6', source: require('../../assets/decorations/deco-icon6.png') },
  { id: 'deco-7', label: 'Decoration 7', source: require('../../assets/decorations/deco-icon7.png') },
  { id: 'deco-8', label: 'Decoration 8', source: require('../../assets/decorations/deco-icon8.png') },
  { id: 'deco-9', label: 'Decoration 9', source: require('../../assets/decorations/deco-icon9.png') },
  { id: 'deco-10', label: 'Decoration 10', source: require('../../assets/decorations/deco-icon10.png') },
  { id: 'deco-11', label: 'Decoration 11', source: require('../../assets/decorations/deco-icon11.png') },
  { id: 'deco-12', label: 'Decoration 12', source: require('../../assets/decorations/deco-icon12.png') },
];

// The plant picker stores plant keys, so point those at decoration images.
const PLANT_KEY_TO_DECO: Record<string, string> = {
  pink_tulips: 'deco-1',
  blue_bells: 'deco-2',
  lavender_pot: 'deco-3',
  aloe_plant: 'deco-4',
  terracotta_fern: 'deco-5',
};

export function resolveShelfDecorationId(id?: string): string | undefined {
  if (!id) {
    return undefined;
  }
  return PLANT_KEY_TO_DECO[id] ?? id;
}

export function getShelfDecorationById(id?: string): ShelfDecoration | undefined {
  const decoId = resolveShelfDecorationId(id);
  return SHELF_DECORATIONS.find((item) => item.id === decoId);
}