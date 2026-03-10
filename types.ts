
import { type Language } from './utils/translations';

export interface LabelImage {
  description: string;
  url: string;
}

export interface RecordInfo {
  artist: string;
  title: string;
  catalogNumber: string;
  label: string;
  year: string;
  format: string;
  value: string;
  notes: string;
  history: string;
  coverImageUrl?: string;
  labelImageUrl?: string;
  labelImages?: LabelImage[];
  userLabelImage?: string;
}

export interface CollectionRecord extends RecordInfo {
  id: number;
  dateAdded: string;
  language: Language;
}
