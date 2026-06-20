/**
 * mediaAnalyzer.ts
 *
 * All ML inference runs 100% in the browser using TensorFlow.js.
 * - COCO-SSD: detects objects (80 classes — person, car, dog, etc.)
 * - MobileNet v1 (alpha 0.25): classifies the scene (1000 ImageNet classes, tiny model ~1MB)
 * - Canvas API: color extraction and video frame sampling
 *
 * Models are downloaded from Google's free CDN on first use and cached by the browser.
 * No API keys, no server costs, no rate limits.
 */

import type { MediaAnalysisResult } from './types';
import {
	extractDominantColors,
	getChannelSuitability,
	getMoodTags,
	buildTagList,
	calcAspectRatio,
	getOrientation,
	makeThumbnail,
	generateSmartName,
} from './colorAnalyzer';

// Minimal shapes for TF.js model outputs (packages don't re-export these types)
interface CocoDetection {
	class: string;
	score: number;
	bbox: [number, number, number, number];
}

interface MobileNetClassification {
	className: string;
	probability: number;
}

interface CocoModel {
	detect(input: HTMLCanvasElement): Promise<CocoDetection[]>;
}

interface MobileNetModel {
	classify(input: HTMLCanvasElement): Promise<MobileNetClassification[]>;
}

// Singleton model cache — loaded once per browser session
let cocoModel: CocoModel | null = null;
let mobileNetModel: MobileNetModel | null = null;
let modelsReady = false;

export async function loadModels(
	onProgress?: (msg: string) => void,
): Promise<void> {
	if (modelsReady) return;

	onProgress?.('Loading TensorFlow.js…');
	await import('@tensorflow/tfjs');

	onProgress?.('Downloading object detection model (COCO-SSD ~5 MB)…');
	const cocoSsd = await import('@tensorflow-models/coco-ssd');
	cocoModel = await cocoSsd.load();

	onProgress?.('Downloading classification model (MobileNet ~1 MB)…');
	const mobilenet = await import('@tensorflow-models/mobilenet');
	mobileNetModel = (await (
		mobilenet as {
			load: (opts: {
				version: number;
				alpha: number;
			}) => Promise<MobileNetModel>;
		}
	).load({ version: 1, alpha: 0.25 })) as MobileNetModel;

	modelsReady = true;
	onProgress?.('Models ready — starting analysis…');
}

export function areModelsReady(): boolean {
	return modelsReady;
}

// ─── Image analysis ───────────────────────────────────────────────────────────

export async function analyzeImage(
	file: File,
	onProgress?: (msg: string) => void,
): Promise<MediaAnalysisResult> {
	await loadModels(onProgress);
	onProgress?.(`Analyzing ${file.name}…`);

	return new Promise((resolve, reject) => {
		const img = new Image();
		const url = URL.createObjectURL(file);

		img.onload = async () => {
			try {
				const canvas = document.createElement('canvas');
				canvas.width = img.naturalWidth;
				canvas.height = img.naturalHeight;
				const ctx = canvas.getContext('2d')!;
				ctx.drawImage(img, 0, 0);

				const result = await runAnalysisOnCanvas(
					canvas,
					file.name,
					'image',
					file.size,
				);
				URL.revokeObjectURL(url);
				resolve(result);
			} catch (err) {
				URL.revokeObjectURL(url);
				reject(err);
			}
		};

		img.onerror = () => {
			URL.revokeObjectURL(url);
			reject(new Error(`Could not load image: ${file.name}`));
		};

		img.src = url;
	});
}

// ─── Video analysis ───────────────────────────────────────────────────────────

export async function analyzeVideo(
	file: File,
	onProgress?: (msg: string) => void,
): Promise<MediaAnalysisResult> {
	await loadModels(onProgress);
	onProgress?.(`Sampling frames from ${file.name}…`);

	return new Promise((resolve, reject) => {
		const video = document.createElement('video');
		video.muted = true;
		video.playsInline = true;
		const url = URL.createObjectURL(file);

		video.onloadedmetadata = async () => {
			try {
				const duration = video.duration;
				// Sample at 0 %, 25 %, 50 %, 75 % — 4 frames gives good coverage without cost
				const timestamps = [0, 0.25, 0.5, 0.75].map((p) =>
					Math.min(p * duration, duration - 0.01),
				);

				const canvas = document.createElement('canvas');
				canvas.width = video.videoWidth;
				canvas.height = video.videoHeight;
				const ctx = canvas.getContext('2d')!;

				const allObjects: CocoDetection[] = [];
				const allClassifications: MobileNetClassification[] = [];
				const allColors: string[] = [];

				for (const ts of timestamps) {
					onProgress?.(`Analyzing frame at ${Math.round(ts)}s…`);
					await seekTo(video, ts);
					ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

					const [objs, clfs] = await Promise.all([
						cocoModel!.detect(canvas),
						mobileNetModel!.classify(canvas),
					]);

					allObjects.push(...objs);
					allClassifications.push(...clfs);
					allColors.push(...extractDominantColors(canvas));
				}

				URL.revokeObjectURL(url);

				// Deduplicate objects — keep highest confidence per label
				const bestObjects = dedupeByLabel(allObjects);
				const bestClfs = dedupeByClass(allClassifications);
				const colors = dedupeColors(allColors);

				const orientation = getOrientation(video.videoWidth, video.videoHeight);
				const aspectRatio = calcAspectRatio(
					video.videoWidth,
					video.videoHeight,
				);
				const channels = getChannelSuitability(
					video.videoWidth,
					video.videoHeight,
				);

				// Drop low-quality detections before building any output
				const mappedObjects = bestObjects
					.filter((o) => o.score >= 0.5)
					.map((o) => ({ label: o.class, confidence: round2(o.score) }));
				const mappedClfs = bestClfs
					.filter((c) => c.probability >= 0.1)
					.map((c) => ({
						label: c.className,
						probability: round2(c.probability),
					}));
				const mood = getMoodTags(mappedObjects, colors);
				const tags = buildTagList(
					mappedObjects,
					mappedClfs,
					colors,
					mood,
					orientation,
					channels,
				);
				const suggestedName = generateSmartName(
					mappedObjects,
					mappedClfs,
					mood,
				);

				// Use the first frame canvas for thumbnail
				await seekTo(video, 0);
				ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
				const thumbnail = makeThumbnail(canvas);

				resolve({
					id: crypto.randomUUID(),
					filename: file.name,
					type: 'video',
					size: file.size,
					width: video.videoWidth,
					height: video.videoHeight,
					orientation,
					aspectRatio,
					channelSuitability: channels,
					objects: mappedObjects,
					classifications: mappedClfs,
					dominantColors: colors,
					hasText: false,
					mood,
					suggestedName,
					tags,
					thumbnail,
					duration,
					analyzedFrames: timestamps.length,
					timestamp: new Date().toISOString(),
				});
			} catch (err) {
				URL.revokeObjectURL(url);
				reject(err);
			}
		};

		video.onerror = () => {
			URL.revokeObjectURL(url);
			reject(new Error(`Could not load video: ${file.name}`));
		};

		video.src = url;
	});
}

// ─── Shared canvas analysis ────────────────────────────────────────────────────

async function runAnalysisOnCanvas(
	canvas: HTMLCanvasElement,
	filename: string,
	type: 'image' | 'video',
	size: number,
): Promise<MediaAnalysisResult> {
	const [rawObjects, rawClassifications] = await Promise.all([
		cocoModel!.detect(canvas),
		mobileNetModel!.classify(canvas),
	]);

	const colors = extractDominantColors(canvas);
	const orientation = getOrientation(canvas.width, canvas.height);
	const aspectRatio = calcAspectRatio(canvas.width, canvas.height);
	const channels = getChannelSuitability(canvas.width, canvas.height);

	// Drop low-quality detections before building any output
	const objects = rawObjects
		.filter((o) => o.score >= 0.5)
		.map((o) => ({ label: o.class, confidence: round2(o.score) }));
	const classifications = rawClassifications
		.filter((c) => c.probability >= 0.1)
		.map((c) => ({ label: c.className, probability: round2(c.probability) }));
	const mood = getMoodTags(objects, colors);
	const tags = buildTagList(
		objects,
		classifications,
		colors,
		mood,
		orientation,
		channels,
	);
	const suggestedName = generateSmartName(objects, classifications, mood);
	const thumbnail = makeThumbnail(canvas);

	return {
		id: crypto.randomUUID(),
		filename,
		type,
		size,
		width: canvas.width,
		height: canvas.height,
		orientation,
		aspectRatio,
		channelSuitability: channels,
		objects,
		classifications,
		dominantColors: colors,
		hasText: false,
		mood,
		suggestedName,
		tags,
		thumbnail,
		timestamp: new Date().toISOString(),
	};
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function seekTo(video: HTMLVideoElement, time: number): Promise<void> {
	return new Promise((resolve) => {
		video.onseeked = () => resolve();
		video.currentTime = time;
	});
}

function dedupeByLabel(objects: CocoDetection[]): CocoDetection[] {
	const map = new Map<string, CocoDetection>();
	for (const o of objects) {
		if (!map.has(o.class) || map.get(o.class)!.score < o.score) {
			map.set(o.class, o);
		}
	}
	return Array.from(map.values()).sort((a, b) => b.score - a.score);
}

function dedupeByClass(
	clfs: MobileNetClassification[],
): MobileNetClassification[] {
	const map = new Map<string, MobileNetClassification>();
	for (const c of clfs) {
		if (
			!map.has(c.className) ||
			map.get(c.className)!.probability < c.probability
		) {
			map.set(c.className, c);
		}
	}
	return Array.from(map.values())
		.sort((a, b) => b.probability - a.probability)
		.slice(0, 5);
}

function dedupeColors(colors: string[]): string[] {
	const seen = new Set<string>();
	return colors.filter((c) => {
		if (seen.has(c)) return false;
		seen.add(c);
		return true;
	});
}

function round2(n: number): number {
	return Math.round(n * 100) / 100;
}
