export interface DetectedObject {
	label: string;
	confidence: number;
}

export interface Classification {
	label: string;
	probability: number;
}

export interface MediaAnalysisResult {
	id: string;
	filename: string;
	type: 'image' | 'video';
	size: number;
	width: number;
	height: number;
	orientation: 'landscape' | 'portrait' | 'square';
	aspectRatio: string;
	channelSuitability: string[];
	objects: DetectedObject[];
	classifications: Classification[];
	dominantColors: string[];
	hasText: boolean;
	mood: string[];
	suggestedName: string;
	tags: string[];
	thumbnail: string | null;
	duration?: number;
	analyzedFrames?: number;
	timestamp: string;
	error?: string;
}
