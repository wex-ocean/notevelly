export type NoteColorClass =
  | 'bg-yellow-note'
  | 'bg-green-note'
  | 'bg-blue-note'
  | 'bg-pink-note'
  | 'bg-orange-note'
  | 'bg-purple-note';

export interface ColorOption {
  id: string;
  class: NoteColorClass;
}

export const COLOR_OPTIONS: readonly ColorOption[] = [
  { id: 'yellow', class: 'bg-yellow-note' },
  { id: 'green', class: 'bg-green-note' },
  { id: 'blue', class: 'bg-blue-note' },
  { id: 'pink', class: 'bg-pink-note' },
  { id: 'orange', class: 'bg-orange-note' },
  { id: 'purple', class: 'bg-purple-note' },
];

export interface StickyNote {
  id: string;
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  rot: number;
  zIndex: number;
}
