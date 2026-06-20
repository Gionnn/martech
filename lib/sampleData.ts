import type { MediaAnalysisResult } from './types';

/** Derive a suggested name from a filename */
function nameFromFilename(filename: string): string {
  return filename.replace(/\.[^.]+$/, '').replace(/[_\s]+/g, '-').toLowerCase();
}

/**
 * 5 sample assets using real picsum.photos images (specific IDs, content verified).
 * Tags, objects, mood and colors match what is actually in each photo.
 *
 * ID 0  → MacBook Air near mug on table (Alejandro Escamilla)
 * ID 10 → Aerial view of green forest beside lake (Paul Jarvis)
 * ID 20 → Pencils and smartphone on top of books (Aleks Dorohovich)
 * ID 26 → Black headphones near eyeglasses (Vadim Sherbakov)
 * ID 29 → Snow mountain with clouds — Everest area (Go Wild)
 */
const pid = (id: number, w = 400, h = 267) => `https://picsum.photos/id/${id}/${w}/${h}`;

export const SAMPLE_ASSETS: MediaAnalysisResult[] = (
  [
    {
      id: 'sample-001',
      filename: 'macbook-air-mug-desk.jpg',
      type: 'image' as const,
      size: 3200000,
      width: 5000,
      height: 3333,
      orientation: 'landscape' as const,
      aspectRatio: '3:2',
      channelSuitability: ['Facebook', 'Desktop Banner', 'Twitter'],
      objects: [
        { label: 'laptop', confidence: 0.96 },
        { label: 'cup', confidence: 0.91 },
      ],
      classifications: [
        { label: 'laptop, laptop computer', probability: 0.84 },
        { label: 'desk', probability: 0.62 },
      ],
      dominantColors: ['#f5f0eb', '#c8a882', '#8b6914', '#e8e0d5'],
      hasText: false,
      mood: ['indoor', 'minimal', 'warm', 'calm'],
      tags: ['laptop', 'cup', 'desk', 'workspace', 'indoor', 'minimal', 'warm', 'calm', 'white', 'brown', 'work', 'landscape', 'facebook'],
      thumbnail: pid(0, 400, 267),
      timestamp: '2025-06-15T09:00:00Z',
    },
    {
      id: 'sample-002',
      filename: 'aerial-forest-lake.jpg',
      type: 'image' as const,
      size: 2800000,
      width: 2500,
      height: 1667,
      orientation: 'landscape' as const,
      aspectRatio: '3:2',
      channelSuitability: ['YouTube', 'Facebook', 'Twitter'],
      objects: [],
      classifications: [
        { label: 'lakeside, lakeshore', probability: 0.71 },
        { label: 'alp, alpine, mountain peak', probability: 0.48 },
      ],
      dominantColors: ['#2d5a27', '#4a7a3d', '#1a3d1a', '#6b9e5e'],
      hasText: false,
      mood: ['outdoor', 'natural', 'cool', 'minimal'],
      tags: ['forest', 'trees', 'lake', 'aerial', 'nature', 'outdoor', 'natural', 'green', 'cool', 'landscape', 'youtube', 'facebook'],
      thumbnail: pid(10, 400, 267),
      timestamp: '2025-06-14T08:30:00Z',
    },
    {
      id: 'sample-003',
      filename: 'books-pencils-phone-desk.jpg',
      type: 'image' as const,
      size: 2100000,
      width: 3670,
      height: 2462,
      orientation: 'landscape' as const,
      aspectRatio: '3:2',
      channelSuitability: ['Facebook', 'Desktop Banner', 'Twitter'],
      objects: [
        { label: 'book', confidence: 0.88 },
        { label: 'cell phone', confidence: 0.82 },
      ],
      classifications: [
        { label: 'book jacket, dust cover, dust jacket', probability: 0.73 },
        { label: 'desk', probability: 0.54 },
      ],
      dominantColors: ['#c4956a', '#e8d5b7', '#8b6040', '#f5e8d0'],
      hasText: false,
      mood: ['indoor', 'minimal', 'warm'],
      tags: ['book', 'cell phone', 'pencil', 'desk', 'workspace', 'indoor', 'minimal', 'warm', 'brown', 'work', 'landscape', 'facebook'],
      thumbnail: pid(20, 400, 267),
      timestamp: '2025-06-13T10:00:00Z',
    },
    {
      id: 'sample-004',
      filename: 'headphones-eyeglasses-flatlay.jpg',
      type: 'image' as const,
      size: 1900000,
      width: 4209,
      height: 2769,
      orientation: 'landscape' as const,
      aspectRatio: '3:2',
      channelSuitability: ['Facebook', 'Instagram Feed', 'Desktop Banner'],
      objects: [
        { label: 'glasses', confidence: 0.79 },
      ],
      classifications: [
        { label: 'sunglasses', probability: 0.61 },
        { label: 'sunglass', probability: 0.42 },
      ],
      dominantColors: ['#3a3a3a', '#707070', '#b0b0b0', '#e8e8e8'],
      hasText: false,
      mood: ['minimal', 'dark', 'indoor'],
      tags: ['glasses', 'headphones', 'accessories', 'product', 'flat lay', 'minimal', 'dark', 'black', 'grey', 'indoor', 'landscape', 'facebook', 'instagram feed'],
      thumbnail: pid(26, 400, 267),
      timestamp: '2025-06-12T14:00:00Z',
    },
    {
      id: 'sample-005',
      filename: 'everest-snow-mountain-clouds.jpg',
      type: 'image' as const,
      size: 4500000,
      width: 4000,
      height: 2670,
      orientation: 'landscape' as const,
      aspectRatio: '3:2',
      channelSuitability: ['YouTube', 'Facebook', 'Twitter'],
      objects: [],
      classifications: [
        { label: 'alp, alpine, mountain peak', probability: 0.89 },
        { label: 'valley', probability: 0.43 },
      ],
      dominantColors: ['#dce8f0', '#a0bcd0', '#6080a0', '#e8f0f8'],
      hasText: false,
      mood: ['outdoor', 'natural', 'cool', 'bright'],
      tags: ['mountain', 'snow', 'clouds', 'everest', 'landscape', 'outdoor', 'natural', 'cool', 'bright', 'blue', 'white', 'nature', 'youtube', 'facebook'],
      thumbnail: pid(29, 400, 267),
      timestamp: '2025-06-11T07:00:00Z',
    },
  ] as Omit<MediaAnalysisResult, 'suggestedName'>[]
).map((a) => ({
  ...a,
  suggestedName: nameFromFilename(a.filename),
}));
