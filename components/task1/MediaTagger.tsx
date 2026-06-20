'use client';

import { useState, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import type { MediaAnalysisResult } from '@/lib/types';

interface FileEntry {
	file: File;
	status: 'pending' | 'loading' | 'analyzing' | 'done' | 'error';
	progress: string;
	result?: MediaAnalysisResult;
	errorMsg?: string;
}

interface MediaTaggerProps {
	onTagsGenerated: (results: MediaAnalysisResult[]) => void;
}

const ACCEPTED = [
	'image/jpeg',
	'image/png',
	'image/webp',
	'image/gif',
	'video/mp4',
	'video/webm',
	'video/quicktime',
];

export default function MediaTagger({ onTagsGenerated }: MediaTaggerProps) {
	const [entries, setEntries] = useState<FileEntry[]>([]);
	const [isRunning, setIsRunning] = useState(false);
	const [dragging, setDragging] = useState(false);
	const [modelsStatus, setModelsStatus] = useState<string>('');
	const inputRef = useRef<HTMLInputElement>(null);

	const addFiles = useCallback((files: File[]) => {
		const valid = files.filter((f) => ACCEPTED.includes(f.type));
		setEntries((prev) => [
			...prev,
			...valid.map((f) => ({
				file: f,
				status: 'pending' as const,
				progress: '',
			})),
		]);
	}, []);

	const onDrop = useCallback(
		(e: React.DragEvent) => {
			e.preventDefault();
			setDragging(false);
			addFiles(Array.from(e.dataTransfer.files));
		},
		[addFiles],
	);

	const analyzeAll = async () => {
		const pending = entries.filter(
			(e) => e.status === 'pending' || e.status === 'error',
		);
		if (!pending.length) return;
		setIsRunning(true);

		// Dynamic import so TF.js only loads in the browser when the user clicks Analyze
		const { analyzeImage, analyzeVideo } = await import('@/lib/mediaAnalyzer');

		const completedResults: MediaAnalysisResult[] = [];

		for (const entry of pending) {
			const { file } = entry;

			const updateEntry = (patch: Partial<FileEntry>) =>
				setEntries((prev) =>
					prev.map((e) => (e.file === file ? { ...e, ...patch } : e)),
				);

			updateEntry({ status: 'loading', progress: 'Loading models…' });

			try {
				const onProgress = (msg: string) => {
					setModelsStatus(msg);
					updateEntry({ status: 'analyzing', progress: msg });
				};

				const result = file.type.startsWith('video/')
					? await analyzeVideo(file, onProgress)
					: await analyzeImage(file, onProgress);

				updateEntry({ status: 'done', result, progress: 'Done' });
				completedResults.push(result);
			} catch (err: any) {
				updateEntry({
					status: 'error',
					errorMsg: err?.message ?? 'Unknown error',
					progress: '',
				});
			}
		}

		setIsRunning(false);
		setModelsStatus('');

		// Propagate completed results to parent (Task 2 browser) — called after all state updates settle
		if (completedResults.length) {
			onTagsGenerated(completedResults);
		}
	};

	const exportJSON = () => {
		const results = entries.filter((e) => e.result).map((e) => e.result!);
		// Omit large thumbnail blobs from export to keep the file readable
		const clean = results.map(({ thumbnail, ...rest }) => rest);
		const blob = new Blob([JSON.stringify(clean, null, 2)], {
			type: 'application/json',
		});
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = 'media-tags.json';
		a.click();
		URL.revokeObjectURL(url);
	};

	const removeEntry = (file: File) => {
		setEntries((prev) => prev.filter((e) => e.file !== file));
	};

	const clearAll = () => setEntries([]);

	const doneCount = entries.filter((e) => e.status === 'done').length;
	const totalCount = entries.length;

	return (
		<div className='space-y-6'>
			{/* Explainer */}
			<Card>
				<CardHeader className='pb-3'>
					<CardTitle className='text-xl'>
						Task 1 — Auto-Tag a Media Library
					</CardTitle>
					<div className='flex items-start gap-2 mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800'>
						<span className='mt-0.5 flex-shrink-0'>⚠️</span>
						<p>
							<strong>Heads up:</strong> AI models run entirely in your browser,
							so the first analysis may take 15–30 s while they download (~6 MB).
							Results are good for broad tagging but won&apos;t match a
							cloud vision API — expect occasional misses on unusual subjects.
						</p>
					</div>
				</CardHeader>
				<CardContent className='text-sm text-muted-foreground space-y-2'>
					<p>
						Drop images or videos below and click <strong>Analyze All</strong>.
						Two AI models run entirely in your browser — no server, no API key,
						no cost:
					</p>
					<ul className='list-disc list-inside space-y-1'>
						<li>
							<strong>COCO-SSD</strong> — detects objects (person, bicycle, dog,
							bottle…)
						</li>
						<li>
							<strong>MobileNet</strong> — classifies the overall scene (trail,
							yoga, meal…)
						</li>
						<li>
							<strong>Canvas color analysis</strong> — extracts dominant colors
							and infers mood/tone
						</li>
						<li>
							<strong>Videos</strong> — sampled at 0 %, 25 %, 50 %, 75 % of
							duration
						</li>
					</ul>
					<p>
						Output is structured JSON with{' '}
						<em>
							objects, scene, mood, colors, orientation, and channel suitability
						</em>{' '}
						— exactly what a marketing team needs to search and reuse assets.
					</p>
				</CardContent>
			</Card>

			{/* Drop zone */}
			<div
				onDragOver={(e) => {
					e.preventDefault();
					setDragging(true);
				}}
				onDragLeave={() => setDragging(false)}
				onDrop={onDrop}
				onClick={() => inputRef.current?.click()}
				className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors
          ${dragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/30'}`}
			>
				<input
					ref={inputRef}
					type='file'
					multiple
					accept='image/*,video/*'
					className='hidden'
					onChange={(e) => addFiles(Array.from(e.target.files ?? []))}
				/>
				<p className='text-lg font-medium'>Drop images & videos here</p>
				<p className='text-sm text-muted-foreground mt-1'>
					JPG, PNG, WebP, GIF, MP4, WebM, MOV — or click to browse
				</p>
			</div>

			{/* Controls */}
			{entries.length > 0 && (
				<div className='space-y-3'>
					{/* Prominent analyze button — only shown while there are pending files */}
					{entries.some(
						(e) => e.status === 'pending' || e.status === 'error',
					) &&
						!isRunning && (
							<button
								onClick={analyzeAll}
								className='w-full py-4 rounded-xl bg-primary text-primary-foreground font-semibold text-base
                         shadow-lg hover:opacity-90 active:scale-[0.98] transition-all
                         ring-2 ring-primary/40 ring-offset-2'
							>
								✦ Analyze All (
								{
									entries.filter(
										(e) => e.status === 'pending' || e.status === 'error',
									).length
								}{' '}
								file
								{entries.filter(
									(e) => e.status === 'pending' || e.status === 'error',
								).length !== 1
									? 's'
									: ''}
								)
							</button>
						)}

					{isRunning && (
						<div className='w-full py-4 rounded-xl bg-primary/10 border border-primary/30 text-primary font-semibold text-base text-center animate-pulse'>
							⏳ Analyzing…{' '}
							{modelsStatus && (
								<span className='font-normal text-sm opacity-70 ml-1'>
									{modelsStatus}
								</span>
							)}
						</div>
					)}

					<div className='flex flex-wrap gap-2 items-center'>
						{doneCount > 0 && (
							<Button
								variant='outline'
								onClick={exportJSON}
							>
								Export JSON ({doneCount})
							</Button>
						)}
						<Button
							variant='ghost'
							onClick={clearAll}
							disabled={isRunning}
							className='text-muted-foreground'
						>
							Clear all
						</Button>
					</div>
				</div>
			)}

			{/* Progress bar when running */}
			{isRunning && (
				<Progress
					value={totalCount ? (doneCount / totalCount) * 100 : 0}
					className='h-2'
				/>
			)}

			{/* File list + results */}
			{entries.length > 0 && (
				<div className='space-y-3'>
					<p className='text-sm text-muted-foreground'>
						{doneCount} / {totalCount} analyzed
					</p>
					{entries.map((entry) => (
						<FileCard
							key={entry.file.name + entry.file.size}
							entry={entry}
							onRemove={() => removeEntry(entry.file)}
						/>
					))}
				</div>
			)}

			<AssessmentNotes />
		</div>
	);
}

// ─── Individual file result card ──────────────────────────────────────────────

function FileCard({
	entry,
	onRemove,
}: {
	entry: FileEntry;
	onRemove: () => void;
}) {
	const [expanded, setExpanded] = useState(false);
	const { file, status, progress, result, errorMsg } = entry;

	const statusColor =
		status === 'done'
			? 'text-green-600'
			: status === 'error'
				? 'text-red-500'
				: 'text-muted-foreground';

	return (
		<Card className='overflow-hidden'>
			<div className='flex items-start gap-3 p-4'>
				{/* Thumbnail */}
				<div className='flex-shrink-0 w-20 h-14 rounded overflow-hidden bg-muted flex items-center justify-center text-xs text-muted-foreground'>
					{result?.thumbnail ? (
						// eslint-disable-next-line @next/next/no-img-element
						<img
							src={result.thumbnail}
							alt={file.name}
							className='w-full h-full object-cover'
						/>
					) : (
						<span>{file.type.startsWith('video/') ? '🎬' : '🖼️'}</span>
					)}
				</div>

				{/* Info */}
				<div className='flex-1 min-w-0'>
					<p className='font-medium text-sm truncate text-muted-foreground'>
						{file.name}
					</p>
					{result?.suggestedName && (
						<div className='flex items-center gap-1.5 mt-0.5'>
							<p className='font-semibold text-sm truncate'>
								📝 {result.suggestedName}
							</p>
							<button
								onClick={() =>
									navigator.clipboard.writeText(result.suggestedName)
								}
								className='text-xs text-muted-foreground hover:text-foreground flex-shrink-0 px-1 rounded hover:bg-muted'
								title='Copy suggested name'
							>
								copy
							</button>
						</div>
					)}
					<p className='text-xs text-muted-foreground'>
						{(file.size / 1024 / 1024).toFixed(1)} MB ·{' '}
						{file.type.split('/')[1].toUpperCase()}
					</p>
					<p className={`text-xs mt-1 ${statusColor}`}>
						{status === 'done'
							? `✓ ${result?.tags.length} tags generated`
							: status === 'error'
								? `✗ ${errorMsg}`
								: progress || 'Pending'}
					</p>
					{result && (
						<div className='flex flex-wrap gap-1 mt-2'>
							{result.tags.slice(0, 6).map((tag) => (
								<Badge
									key={tag}
									variant='secondary'
									className='text-xs'
								>
									{tag}
								</Badge>
							))}
							{result.tags.length > 6 && (
								<Badge
									variant='outline'
									className='text-xs'
								>
									+{result.tags.length - 6}
								</Badge>
							)}
						</div>
					)}
				</div>

				{/* Actions */}
				<div className='flex flex-col gap-1 flex-shrink-0'>
					{result && (
						<Button
							size='sm'
							variant='ghost'
							onClick={() => setExpanded(!expanded)}
							className='text-xs h-7 px-2'
						>
							{expanded ? 'Hide' : 'Details'}
						</Button>
					)}
					<Button
						size='sm'
						variant='ghost'
						onClick={onRemove}
						className='text-xs h-7 px-2 text-muted-foreground'
					>
						✕
					</Button>
				</div>
			</div>

			{/* Expanded details */}
			{expanded && result && (
				<>
					<Separator />
					<div className='p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm'>
						<div>
							<p className='font-semibold mb-1 text-xs uppercase tracking-wide text-muted-foreground'>
								Suggested Name
							</p>
							<div className='flex items-center gap-2'>
								<code className='text-sm font-mono bg-muted px-2 py-0.5 rounded'>
									{result.suggestedName}
								</code>
								<button
									onClick={() =>
										navigator.clipboard.writeText(result.suggestedName)
									}
									className='text-xs text-muted-foreground hover:text-foreground px-1.5 py-0.5 rounded border hover:bg-muted'
								>
									Copy
								</button>
							</div>
						</div>

						<div>
							<p className='font-semibold mb-1 text-xs uppercase tracking-wide text-muted-foreground'>
								Detected Objects
							</p>
							{result.objects.length ? (
								<div className='flex flex-wrap gap-1'>
									{result.objects.map((o) => (
										<Badge
											key={o.label}
											className='text-xs bg-blue-100 text-blue-800 border-blue-200'
										>
											{o.label} {Math.round(o.confidence * 100)}%
										</Badge>
									))}
								</div>
							) : (
								<p className='text-muted-foreground text-xs'>None detected</p>
							)}
						</div>

						<div>
							<p className='font-semibold mb-1 text-xs uppercase tracking-wide text-muted-foreground'>
								Scene Classification
							</p>
							{result.classifications.slice(0, 3).map((c) => (
								<p
									key={c.label}
									className='text-xs'
								>
									{c.label}{' '}
									<span className='text-muted-foreground'>
										({Math.round(c.probability * 100)}%)
									</span>
								</p>
							))}
						</div>

						<div>
							<p className='font-semibold mb-1 text-xs uppercase tracking-wide text-muted-foreground'>
								Dominant Colors
							</p>
							<div className='flex gap-1'>
								{result.dominantColors.map((c) => (
									<div
										key={c}
										className='w-6 h-6 rounded border'
										style={{ backgroundColor: c }}
										title={c}
									/>
								))}
							</div>
						</div>

						<div>
							<p className='font-semibold mb-1 text-xs uppercase tracking-wide text-muted-foreground'>
								Channel Suitability
							</p>
							<div className='flex flex-wrap gap-1'>
								{result.channelSuitability.map((ch) => (
									<Badge
										key={ch}
										className='text-xs bg-orange-100 text-orange-800 border-orange-200'
									>
										{ch}
									</Badge>
								))}
							</div>
						</div>

						<div>
							<p className='font-semibold mb-1 text-xs uppercase tracking-wide text-muted-foreground'>
								Mood / Tone
							</p>
							<div className='flex flex-wrap gap-1'>
								{result.mood.map((m) => (
									<Badge
										key={m}
										className='text-xs bg-green-100 text-green-800 border-green-200'
									>
										{m}
									</Badge>
								))}
							</div>
						</div>

						<div>
							<p className='font-semibold mb-1 text-xs uppercase tracking-wide text-muted-foreground'>
								Technical
							</p>
							<p className='text-xs'>
								{result.width} × {result.height} · {result.orientation} ·{' '}
								{result.aspectRatio}
							</p>
							{result.duration && (
								<p className='text-xs'>
									Duration: {result.duration.toFixed(1)}s ·{' '}
									{result.analyzedFrames} frames sampled
								</p>
							)}
						</div>
					</div>

					<Separator />
					<div className='p-3 bg-muted/40'>
						<p className='font-semibold text-xs uppercase tracking-wide text-muted-foreground mb-1'>
							Raw JSON output
						</p>
						<pre className='text-xs overflow-x-auto max-h-48 whitespace-pre-wrap break-all'>
							{JSON.stringify({ ...result, thumbnail: '…omitted…' }, null, 2)}
						</pre>
					</div>
				</>
			)}
		</Card>
	);
}

// ─── Assessment notes ─────────────────────────────────────────────────────────

function AssessmentNotes() {
	const [open, setOpen] = useState(false);

	return (
		<div className='border rounded-xl overflow-hidden'>
			<button
				onClick={() => setOpen((v) => !v)}
				className='w-full flex items-center justify-between px-5 py-4 text-left hover:bg-muted/40 transition-colors'
			>
				<span className='font-semibold text-sm'>
					Assessment notes — how &amp; why this was built
				</span>
				<span className='text-muted-foreground text-lg'>
					{open ? '▲' : '▼'}
				</span>
			</button>

			{open && (
				<div className='px-5 pb-6 space-y-6 text-sm border-t'>
					<Note
						title='What the output looks like'
						icon='📄'
					>
						Every file produces a JSON record with these fields:
						<ul className='mt-2 space-y-1 list-disc list-inside text-muted-foreground'>
							<li>
								<strong>objects</strong> — detected things (person, bicycle,
								bottle…) with confidence %
							</li>
							<li>
								<strong>classifications</strong> — top scene labels from
								MobileNet (trail, yoga, meal…)
							</li>
							<li>
								<strong>dominantColors</strong> — top 5 hex values sampled from
								the canvas
							</li>
							<li>
								<strong>mood</strong> — derived tone: active / outdoor / warm /
								minimal / food &amp; drink…
							</li>
							<li>
								<strong>orientation</strong> — landscape / portrait / square
							</li>
							<li>
								<strong>channelSuitability</strong> — YouTube, Instagram Feed,
								TikTok, Reels… derived from aspect ratio
							</li>
							<li>
								<strong>suggestedName</strong> — 2–3 word slug built from
								subject + scene + tone
							</li>
							<li>
								<strong>tags</strong> — flat list combining all of the above for
								easy search
							</li>
						</ul>
						<p className='mt-2 text-muted-foreground'>
							Click <strong>Export JSON</strong> above to download the full
							structured output. Each analyzed file tab also has a{' '}
							<em>Details → Raw JSON output</em> panel showing the exact record.
						</p>
					</Note>

					<Note
						title='Why these tags are useful for a marketing team'
						icon='🎯'
					>
						<ul className='space-y-2 text-muted-foreground'>
							<li>
								<strong>Objects</strong> — answers "what's in the shot?" without
								opening the file. A creative director can filter to every asset
								with a "person" + "bicycle" to build a cycling campaign.
							</li>
							<li>
								<strong>Channel suitability</strong> — saves the 30-second
								mental calculation of "is this 9:16 for Stories or 16:9 for
								YouTube?" The aspect ratio math is done once at ingest.
							</li>
							<li>
								<strong>Mood / tone</strong> — separates "energetic outdoor"
								from "calm indoor" without anyone writing a caption. Useful for
								A/B creative testing by tone.
							</li>
							<li>
								<strong>Dominant colors</strong> — lets a designer find
								everything that matches the brand palette or a campaign color
								scheme in one search.
							</li>
							<li>
								<strong>Suggested name</strong> — replaces <em>IMG_2931.jpg</em>{' '}
								with
								<em>person-outdoor-active</em> so the file system is navigable
								without opening each file.
							</li>
						</ul>
					</Note>

					<Note
						title='How video is handled'
						icon='🎬'
					>
						<p className='text-muted-foreground mb-2'>
							Videos are sampled at{' '}
							<strong>4 frames: 0 %, 25 %, 50 %, 75 %</strong> of duration. Each
							frame is drawn to a canvas, then run through the same COCO-SSD +
							MobileNet pipeline as images. Results are deduplicated — if
							"person" appears in 3 frames, it&apos;s kept once at the highest
							confidence.
						</p>
						<p className='text-muted-foreground mb-1'>
							<strong>Why 4 frames?</strong>
						</p>
						<ul className='space-y-1 list-disc list-inside text-muted-foreground'>
							<li>
								1 frame misses scene changes (e.g. an intro card vs the action
								shot).
							</li>
							<li>
								Every frame would take minutes in the browser and produce mostly
								redundant tags.
							</li>
							<li>
								4 frames catches the beginning, two mid-points, and near-end —
								enough for most ad creative.
							</li>
						</ul>
						<p className='mt-2 text-muted-foreground'>
							<strong>What&apos;s not done here:</strong> audio transcription
							(would need Whisper or Web Speech API), scene-change detection
							(optical flow), or on-screen text via OCR (Tesseract.js adds ~30
							MB). These are easy additions but add latency and complexity the
							brief didn&apos;t require.
						</p>
					</Note>

					<Note
						title='How it scales and what it costs'
						icon='📈'
					>
						<p className='text-muted-foreground mb-2'>
							Right now everything runs in the browser — zero server cost, zero
							per-file API charge. That&apos;s fine for hundreds of files per
							session. For tens of thousands, the model changes:
						</p>
						<div className='grid sm:grid-cols-2 gap-4'>
							<div className='bg-muted/40 rounded-lg p-3'>
								<p className='font-semibold mb-1'>Pressure points at scale</p>
								<ul className='space-y-1 text-muted-foreground text-xs list-disc list-inside'>
									<li>
										Browser tab memory (~2 GB limit) — solved by a worker queue
										with Node.js
									</li>
									<li>
										Inference speed — MobileNet + COCO-SSD = ~200 ms/image on
										GPU, ~1 s on CPU
									</li>
									<li>
										Video file reads — large MP4s stall the browser; a
										server-side pre-processor extracts frames first
									</li>
									<li>
										Storage — base64 thumbnails bloat the JSON; swap to S3 keys
									</li>
								</ul>
							</div>
							<div className='bg-muted/40 rounded-lg p-3'>
								<p className='font-semibold mb-1'>
									At 10 k+ assets: recommended stack
								</p>
								<ul className='space-y-1 text-muted-foreground text-xs list-disc list-inside'>
									<li>
										Upload to S3 → trigger Lambda → run TF.js (Node) or a GPU
										container
									</li>
									<li>Results written to Postgres; thumbnails back to S3</li>
									<li>Dead-letter queue for failed files; retry up to 3×</li>
									<li>
										Cost: ~$0.0001/image on Lambda GPU — $1 per 10 k images
									</li>
								</ul>
							</div>
						</div>
					</Note>

					<Note
						title='Build decision — tools and models'
						icon='🛠️'
					>
						<div className='space-y-2 text-muted-foreground'>
							<p>
								<strong>TensorFlow.js + COCO-SSD + MobileNet v1</strong> —
								chosen because they run entirely in the browser with no API key,
								no per-request cost, and no rate limit. Model weights (~6 MB
								total) are fetched from Google&apos;s free CDN on first use and
								cached by the browser.
							</p>
							<p>
								<strong>
									Why not a cloud vision API (Google Vision, AWS Rekognition)?
								</strong>{' '}
								— They&apos;re more accurate and handle edge cases better, but
								cost $1–3 per 1 000 images and require a backend to hold
								credentials. For an assessment tool running on a laptop,
								that&apos;s the wrong trade-off. The same abstraction layer (
								<code className='bg-muted px-1 rounded'>analyzeImage()</code>)
								could swap in a cloud API call with one function change.
							</p>
							<p>
								<strong>
									Why not a large vision-language model (GPT-4o, Gemini)?
								</strong>{' '}
								— They produce richer descriptions but cost ~$0.002–0.005 per
								image and add latency. For bulk tagging where speed and cost
								matter, a lightweight local model beats a frontier model. A
								hybrid works well: local model for bulk, frontier model for
								high-value assets that need copy or alt-text.
							</p>
						</div>
					</Note>

					<Note
						title='Weaknesses and how to improve them'
						icon='⚠️'
					>
						<div className='grid sm:grid-cols-2 gap-4'>
							<div className='space-y-3 text-muted-foreground'>
								<p className='font-semibold text-foreground'>Current limitations</p>
								<ul className='space-y-2 list-disc list-inside text-xs'>
									<li>
										<strong>Model accuracy</strong> — COCO-SSD and MobileNet v1
										were trained on general datasets. They miss domain-specific
										subjects (branded products, faces in context, abstract art)
										and sometimes misclassify similar objects.
									</li>
									<li>
										<strong>No OCR</strong> — on-screen text (headlines, logos,
										subtitles) is not detected. A file with bold copy reads the
										same as one without.
									</li>
									<li>
										<strong>No audio analysis</strong> — for videos, the
										soundtrack (speech, music genre, silence) is completely
										ignored even though it matters for ad suitability.
									</li>
									<li>
										<strong>Mood is rule-based</strong> — the mood tags
										(&ldquo;energetic&rdquo;, &ldquo;minimal&rdquo;) come from
										a hand-written lookup table, not from learned features. Edge
										cases and nuanced tones are missed.
									</li>
									<li>
										<strong>Color is pixel-sampled</strong> — dominant colors
										are averaged across a low-resolution canvas sample, so they
										can drift from the visually dominant hue in busy images.
									</li>
									<li>
										<strong>First-run latency</strong> — model weights download
										on the first use (~6 MB, 15–30 s on a slow connection).
										Subsequent runs are instant (browser-cached), but the cold
										start is jarring.
									</li>
								</ul>
							</div>
							<div className='space-y-3 text-muted-foreground'>
								<p className='font-semibold text-foreground'>How to improve</p>
								<ul className='space-y-2 list-disc list-inside text-xs'>
									<li>
										<strong>Swap to a vision-language model</strong> — a single
										call to GPT-4o Vision or Gemini Flash returns objects, mood,
										copy suggestions, and alt-text in one pass. Cost is ~$0.002
										per image; justifiable for high-value DAM workflows.
									</li>
									<li>
										<strong>Add Tesseract.js for OCR</strong> — detects
										on-screen text with ~30 MB overhead. Worth it for assets
										that frequently contain copy (banner ads, slides, stills
										from broadcast).
									</li>
									<li>
										<strong>Add Web Speech / Whisper for audio</strong> — even a
										rough transcript of spoken words in a video ad dramatically
										improves tagging and brand-safety classification.
									</li>
									<li>
										<strong>Fine-tune on branded assets</strong> — a small
										fine-tuned image classifier trained on the team&apos;s own
										library (product SKUs, talent, brand colours) would
										outperform a generic model for their specific content.
									</li>
									<li>
										<strong>Human-in-the-loop correction</strong> — let editors
										reject or edit tags inline and feed corrections back as
										training signal, improving accuracy over time without manual
										labelling sprints.
									</li>
									<li>
										<strong>Pre-bundle model weights</strong> — ship the WASM
										weights with the app (or via a CDN cache header) to
										eliminate the cold-start download entirely.
									</li>
								</ul>
							</div>
						</div>
					</Note>
				</div>
			)}
		</div>
	);
}

function Note({
	title,
	icon,
	children,
}: {
	title: string;
	icon: string;
	children: React.ReactNode;
}) {
	return (
		<div className='pt-4'>
			<h4 className='font-semibold mb-2 flex items-center gap-2 text-sm'>
				<span>{icon}</span> {title}
			</h4>
			<div className='text-sm'>{children}</div>
		</div>
	);
}
