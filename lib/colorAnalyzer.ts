/**
 * Extracts the top N dominant colors from a canvas context.
 * Samples pixels in a grid, then clusters by proximity in RGB space.
 */
export function extractDominantColors(
	canvas: HTMLCanvasElement,
	topN = 5,
): string[] {
	const ctx = canvas.getContext('2d');
	if (!ctx) return [];

	// Sample at reduced resolution for speed
	const sampleW = 50;
	const sampleH = Math.round((canvas.height / canvas.width) * sampleW) || 50;
	const offscreen = document.createElement('canvas');
	offscreen.width = sampleW;
	offscreen.height = sampleH;
	const offCtx = offscreen.getContext('2d')!;
	offCtx.drawImage(canvas, 0, 0, sampleW, sampleH);

	const data = offCtx.getImageData(0, 0, sampleW, sampleH).data;
	const colorMap: Map<string, number> = new Map();

	for (let i = 0; i < data.length; i += 4) {
		const r = Math.round(data[i] / 32) * 32;
		const g = Math.round(data[i + 1] / 32) * 32;
		const b = Math.round(data[i + 2] / 32) * 32;
		const key = `${r},${g},${b}`;
		colorMap.set(key, (colorMap.get(key) || 0) + 1);
	}

	return Array.from(colorMap.entries())
		.sort((a, b) => b[1] - a[1])
		.slice(0, topN)
		.map(([key]) => {
			const [r, g, b] = key.split(',').map(Number);
			return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
		});
}

/**
 * Returns which marketing channels this asset suits based on its dimensions.
 */
export function getChannelSuitability(width: number, height: number): string[] {
	const ratio = width / height;
	const channels: string[] = [];

	if (ratio >= 1.7 && ratio <= 1.8)
		channels.push('YouTube', 'Facebook', 'Twitter');
	else if (ratio >= 1.4) channels.push('Facebook', 'Desktop Banner', 'Twitter');
	else if (ratio >= 0.9 && ratio <= 1.1)
		channels.push('Instagram Feed', 'Facebook Feed');
	else if (ratio >= 0.75 && ratio < 0.9)
		channels.push('Instagram Feed', 'Pinterest');
	else if (ratio < 0.75) channels.push('Instagram Stories', 'TikTok', 'Reels');

	if (channels.length === 0) channels.push('General');
	return channels;
}

/**
 * Returns mood/tone tags derived from objects and dominant colors.
 */
export function getMoodTags(
	objects: Array<{ label: string }>,
	colors: string[],
): string[] {
	const mood: Set<string> = new Set();
	const objectLabels = objects.map((o) => o.label.toLowerCase());

	// Activity-based mood
	if (
		objectLabels.some((l) =>
			[
				'person',
				'sports ball',
				'bicycle',
				'skateboard',
				'surfboard',
				'skis',
				'snowboard',
			].includes(l),
		)
	) {
		mood.add('active');
	}
	if (
		objectLabels.some((l) =>
			['dog', 'cat', 'bird', 'horse', 'sheep', 'cow'].includes(l),
		)
	) {
		mood.add('lifestyle');
	}
	if (objectLabels.some((l) => ['tree', 'potted plant', 'bench'].includes(l))) {
		mood.add('outdoor');
		mood.add('natural');
	}
	if (
		objectLabels.some((l) =>
			[
				'chair',
				'couch',
				'dining table',
				'bed',
				'refrigerator',
				'laptop',
				'tv',
			].includes(l),
		)
	) {
		mood.add('indoor');
		mood.add('home');
	}
	if (
		objectLabels.some((l) =>
			['car', 'truck', 'bus', 'motorcycle', 'bicycle'].includes(l),
		)
	) {
		mood.add('urban');
	}
	if (
		objectLabels.some((l) =>
			[
				'food',
				'pizza',
				'cake',
				'sandwich',
				'hot dog',
				'apple',
				'banana',
				'orange',
				'broccoli',
				'carrot',
				'donut',
				'bottle',
				'wine glass',
				'cup',
				'fork',
				'knife',
				'spoon',
				'bowl',
			].includes(l),
		)
	) {
		mood.add('food & drink');
	}

	// Color-based warmth/energy
	if (colors.length > 0) {
		const [r, g, b] = hexToRgb(colors[0]);
		if (r > 150 && g < 100) mood.add('warm');
		else if (b > 150 && r < 100) mood.add('cool');
		if (r > 200 && g > 200 && b > 200) mood.add('bright');
		else if (r < 80 && g < 80 && b < 80) mood.add('dark');
		if (r > 180 && g > 180) mood.add('sunny');
	}

	// Energy from number of objects
	if (objects.length >= 4) mood.add('dynamic');
	else if (objects.length <= 1) mood.add('minimal');

	return Array.from(mood);
}

function hexToRgb(hex: string): [number, number, number] {
	const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
	return result
		? [
				parseInt(result[1], 16),
				parseInt(result[2], 16),
				parseInt(result[3], 16),
			]
		: [128, 128, 128];
}

/**
 * Assembles a flat tag list from all analysis dimensions.
 */
export function buildTagList(
	objects: Array<{ label: string }>,
	classifications: Array<{ label: string }>,
	colors: string[],
	mood: string[],
	orientation: string,
	channels: string[],
): string[] {
	const tags = new Set<string>();

	objects.forEach((o) => tags.add(o.label.toLowerCase()));
	classifications.forEach((c) => {
		// MobileNet labels can be verbose like "tabby, tabby cat" — take first part
		c.label
			.split(',')[0]
			.split(' ')
			.forEach((word) => {
				if (word.length > 3) tags.add(word.toLowerCase());
			});
	});
	mood.forEach((m) => tags.add(m));
	tags.add(orientation);
	channels.forEach((ch) => tags.add(ch.toLowerCase()));

	// Color names from hex
	colors.slice(0, 3).forEach((hex) => {
		const name = hexToColorName(hex);
		if (name) tags.add(name);
	});

	return Array.from(tags).filter(Boolean);
}

function hexToColorName(hex: string): string {
	const [r, g, b] = hexToRgb(hex);
	if (r > 200 && g < 100 && b < 100) return 'red';
	if (r > 200 && g > 150 && b < 100) return 'orange';
	if (r > 200 && g > 200 && b < 100) return 'yellow';
	if (r < 100 && g > 150 && b < 100) return 'green';
	if (r < 100 && g < 100 && b > 200) return 'blue';
	if (r > 150 && g < 100 && b > 150) return 'purple';
	if (r > 200 && g > 200 && b > 200) return 'white';
	if (r < 60 && g < 60 && b < 60) return 'black';
	if (Math.abs(r - g) < 30 && Math.abs(g - b) < 30) return 'grey';
	if (r > 160 && g > 120 && b < 100) return 'brown';
	return '';
}

export function calcAspectRatio(width: number, height: number): string {
	const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
	const d = gcd(width, height);
	return `${width / d}:${height / d}`;
}

export function getOrientation(
	width: number,
	height: number,
): 'landscape' | 'portrait' | 'square' {
	const ratio = width / height;
	if (Math.abs(ratio - 1) < 0.1) return 'square';
	return ratio > 1 ? 'landscape' : 'portrait';
}

export function makeThumbnail(canvas: HTMLCanvasElement, maxW = 400): string {
	const scale = Math.min(1, maxW / canvas.width);
	const thumb = document.createElement('canvas');
	thumb.width = Math.round(canvas.width * scale);
	thumb.height = Math.round(canvas.height * scale);
	thumb.getContext('2d')!.drawImage(canvas, 0, 0, thumb.width, thumb.height);
	return thumb.toDataURL('image/jpeg', 0.75);
}

/**
 * Generates a 2–3 word descriptive name from analysis results.
 * e.g. "person" + "outdoor" + "active" → "outdoor-runner-active"
 *      "bowl"   + "food"    + "warm"   → "food-bowl-warm"
 */
export function generateSmartName(
	objects: Array<{ label: string }>,
	classifications: Array<{ label: string; probability: number }>,
	mood: string[],
): string {
	const slug = (s: string) =>
		s
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '');

	const words: string[] = [];

	// Word 1: best noun — prefer something specific over the generic "person"
	const specificObj = objects.find((o) => o.label !== 'person');
	const anyObj = objects[0];
	const topClassWord = classifications[0]?.label.split(/[,\s]/)[0] ?? '';

	const noun = specificObj?.label ?? topClassWord ?? anyObj?.label ?? 'asset';
	words.push(slug(noun));

	// Word 2: scene context from mood (skip generic ones already covered by noun)
	const skipForWord2 = new Set(words);
	const sceneWord = mood.find((m) => !skipForWord2.has(slug(m)));
	if (sceneWord) words.push(slug(sceneWord));

	// Word 3: energy/tone modifier if we only have 2 words
	if (words.length < 3) {
		const skipForWord3 = new Set(words);
		const toneWord = mood.find((m) => !skipForWord3.has(slug(m)));
		if (toneWord) words.push(slug(toneWord));
		// Fall back to second classification word
		else if (classifications[0]) {
			const second = classifications[0].label.split(/[,\s]/)[1];
			if (second && second.length > 2) words.push(slug(second));
		}
	}

	return words.filter(Boolean).slice(0, 3).join('-') || 'untitled-asset';
}
