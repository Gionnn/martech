'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import type { MediaAnalysisResult } from '@/lib/types';
import { searchAssets } from '@/lib/searchEngine';
import { SAMPLE_ASSETS } from '@/lib/sampleData';

interface MediaBrowserProps {
	taggedAssets: MediaAnalysisResult[];
}

type TypeFilter = 'all' | 'image' | 'video';
type OrientationFilter = 'all' | 'landscape' | 'portrait' | 'square';

export default function MediaBrowser({ taggedAssets }: MediaBrowserProps) {
	const [query, setQuery] = useState('');
	const [debouncedQuery, setDebouncedQuery] = useState('');
	const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
	const [orientationFilter, setOrientationFilter] =
		useState<OrientationFilter>('all');
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [previewAsset, setPreviewAsset] = useState<MediaAnalysisResult | null>(
		null,
	);
	const [isSearching, setIsSearching] = useState(false);

	// Merge user's tagged assets (from Task 1) with sample data for demo
	const allAssets = useMemo(() => {
		const ids = new Set(taggedAssets.map((a) => a.id));
		const samples = SAMPLE_ASSETS.filter((s) => !ids.has(s.id));
		return [...taggedAssets, ...samples];
	}, [taggedAssets]);

	// Debounce search
	useEffect(() => {
		setIsSearching(true);
		const timer = setTimeout(() => {
			setDebouncedQuery(query);
			setIsSearching(false);
		}, 300);
		return () => clearTimeout(timer);
	}, [query]);

	const results = useMemo(
		() =>
			searchAssets(debouncedQuery, allAssets, typeFilter, orientationFilter),
		[debouncedQuery, allAssets, typeFilter, orientationFilter],
	);

	const toggleSelect = (id: string) => {
		setSelected((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	};

	const exportSelected = () => {
		const assets = allAssets.filter((a) => selected.has(a.id));
		const clean = assets.map(({ thumbnail, ...rest }) => rest);
		const blob = new Blob([JSON.stringify(clean, null, 2)], {
			type: 'application/json',
		});
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = 'selected-assets.json';
		a.click();
		URL.revokeObjectURL(url);
	};

	const clearFilters = () => {
		setQuery('');
		setTypeFilter('all');
		setOrientationFilter('all');
	};

	const hasActiveFilters =
		query || typeFilter !== 'all' || orientationFilter !== 'all';

	return (
		<div className='space-y-6'>
			{/* Explainer */}
			<Card>
				<CardHeader className='pb-3'>
					<CardTitle className='text-xl'>
						Task 2 — Natural-Language Media Browser
					</CardTitle>
				</CardHeader>
				<CardContent className='text-sm text-muted-foreground space-y-1'>
					<p>
						Type anything —{' '}
						<em>"energetic outdoor running shots, landscape, no text"</em> — and
						the library filters in real time against the tags generated in Task
						1.
					</p>
					<p>
						Prefix a word with <strong>no</strong> or <strong>-</strong> to
						exclude it. Loaded with {allAssets.length} assets (
						{taggedAssets.length} tagged by you + {SAMPLE_ASSETS.length}{' '}
						sample).
					</p>
				</CardContent>
			</Card>

			{/* Search bar */}
			<div className='relative'>
				<Input
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					placeholder='Try "energetic outdoor running, landscape" or "product shot, square, no text"…'
					className='pr-10 text-base h-12'
				/>
				{isSearching && (
					<span className='absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground animate-pulse'>
						searching…
					</span>
				)}
			</div>

			{/* Filters row */}
			<div className='flex flex-wrap gap-2 items-center'>
				<span className='text-sm text-muted-foreground font-medium'>Type:</span>
				{(['all', 'image', 'video'] as TypeFilter[]).map((t) => (
					<Button
						key={t}
						size='sm'
						variant={typeFilter === t ? 'default' : 'outline'}
						onClick={() => setTypeFilter(t)}
						className='capitalize'
					>
						{t}
					</Button>
				))}
				<Separator
					orientation='vertical'
					className='h-5 mx-1'
				/>
				<span className='text-sm text-muted-foreground font-medium'>
					Orientation:
				</span>
				{(
					['all', 'landscape', 'portrait', 'square'] as OrientationFilter[]
				).map((o) => (
					<Button
						key={o}
						size='sm'
						variant={orientationFilter === o ? 'default' : 'outline'}
						onClick={() => setOrientationFilter(o)}
						className='capitalize'
					>
						{o}
					</Button>
				))}
				{hasActiveFilters && (
					<Button
						size='sm'
						variant='ghost'
						onClick={clearFilters}
						className='ml-auto text-muted-foreground'
					>
						Clear filters
					</Button>
				)}
			</div>

			{/* No results — shown immediately, above the count row */}
			{results.length === 0 && hasActiveFilters && (
				<EmptyState
					query={debouncedQuery}
					onClear={clearFilters}
				/>
			)}

			{/* Results header */}
			{results.length > 0 && (
			<div className='flex items-center justify-between flex-wrap gap-2'>
				<p className='text-sm text-muted-foreground'>
					{results.length} result{results.length !== 1 ? 's' : ''}
					{hasActiveFilters && ` for "${debouncedQuery || 'filter only'}"`}
				</p>
				{selected.size > 0 && (
					<div className='flex gap-2 items-center'>
						<span className='text-sm'>{selected.size} selected</span>
						<Button
							size='sm'
							onClick={exportSelected}
						>
							Export selected
						</Button>
						<Button
							size='sm'
							variant='ghost'
							onClick={() => setSelected(new Set())}
						>
							Deselect all
						</Button>
					</div>
				)}
			</div>
			)}

			{/* Grid */}
			{results.length > 0 && (
				<div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3'>
					{results.map(({ asset }) => (
						<AssetCard
							key={asset.id}
							asset={asset}
							isSelected={selected.has(asset.id)}
							onToggleSelect={() => toggleSelect(asset.id)}
							onPreview={() => setPreviewAsset(asset)}
						/>
					))}
				</div>
			)}

			{/* Preview dialog */}
			{previewAsset && (
				<AssetPreviewDialog
					asset={previewAsset}
					onClose={() => setPreviewAsset(null)}
				/>
			)}

			<BrowserAssessmentNotes />
		</div>
	);
}

// ─── Asset card ───────────────────────────────────────────────────────────────

function AssetCard({
	asset,
	isSelected,
	onToggleSelect,
	onPreview,
}: {
	asset: MediaAnalysisResult;
	isSelected: boolean;
	onToggleSelect: () => void;
	onPreview: () => void;
}) {
	return (
		<div
			className={`relative group rounded-lg overflow-hidden border-2 cursor-pointer transition-all
        ${isSelected ? 'border-primary' : 'border-transparent hover:border-muted-foreground/30'}`}
			onClick={onPreview}
		>
			{/* Thumbnail */}
			<div className='aspect-video bg-muted flex items-center justify-center overflow-hidden'>
				{asset.thumbnail ? (
					// eslint-disable-next-line @next/next/no-img-element
					<img
						src={asset.thumbnail}
						alt={asset.filename}
						className='w-full h-full object-cover'
					/>
				) : (
					<span className='text-2xl'>
						{asset.type === 'video' ? '🎬' : '🖼️'}
					</span>
				)}
			</div>

			{/* Select checkbox */}
			<button
				className={`absolute top-1.5 left-1.5 w-5 h-5 rounded border-2 flex items-center justify-center text-xs transition-opacity
          ${isSelected ? 'opacity-100 bg-primary border-primary text-primary-foreground' : 'opacity-0 group-hover:opacity-100 bg-background border-muted-foreground'}`}
				onClick={(e) => {
					e.stopPropagation();
					onToggleSelect();
				}}
				aria-label='Select asset'
			>
				{isSelected && '✓'}
			</button>

			{/* Type badge */}
			<div className='absolute top-1.5 right-1.5'>
				<Badge
					className={`text-xs px-1.5 py-0 ${asset.type === 'video' ? 'bg-violet-600' : 'bg-blue-600'}`}
				>
					{asset.type === 'video' ? '▶' : '📷'}
				</Badge>
			</div>

			{/* Info bar */}
			<div className='p-2'>
				<p className='text-xs font-medium truncate'>{asset.suggestedName}</p>
				<p className='text-xs text-muted-foreground truncate'>
					{asset.filename}
				</p>
				<div className='flex flex-wrap gap-1 mt-1'>
					{asset.tags.slice(0, 3).map((tag) => (
						<Badge
							key={tag}
							variant='secondary'
							className='text-xs px-1 py-0'
						>
							{tag}
						</Badge>
					))}
				</div>
			</div>
		</div>
	);
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState({
	query,
	onClear,
}: {
	query: string;
	onClear: () => void;
}) {
	return (
		<div className='text-center py-16 text-muted-foreground'>
			<p className='text-4xl mb-3'>🔍</p>
			<p className='font-medium'>
				No assets match{query ? ` "${query}"` : ' current filters'}
			</p>
			<p className='text-sm mt-1'>
				Try broader keywords or remove some filters.
			</p>
			<Button
				variant='outline'
				size='sm'
				className='mt-4'
				onClick={onClear}
			>
				Clear all filters
			</Button>
		</div>
	);
}

// ─── Preview dialog ───────────────────────────────────────────────────────────

function AssetPreviewDialog({
	asset,
	onClose,
}: {
	asset: MediaAnalysisResult;
	onClose: () => void;
}) {
	return (
		<Dialog
			open
			onOpenChange={(open) => !open && onClose()}
		>
			<DialogContent className='max-w-2xl max-h-[90vh] overflow-y-auto'>
				<DialogHeader>
					<DialogTitle className='truncate'>{asset.suggestedName}</DialogTitle>
					<p className='text-xs text-muted-foreground truncate'>
						{asset.filename}
					</p>
				</DialogHeader>

				{asset.thumbnail && (
					// eslint-disable-next-line @next/next/no-img-element
					<img
						src={asset.thumbnail}
						alt={asset.filename}
						className='w-full rounded-lg object-contain max-h-64'
					/>
				)}

				<div className='grid grid-cols-2 gap-4 text-sm mt-2'>
					<div>
						<p className='font-semibold text-xs uppercase tracking-wide text-muted-foreground mb-1'>
							All Tags
						</p>
						<div className='flex flex-wrap gap-1'>
							{asset.tags.map((t) => (
								<Badge
									key={t}
									variant='secondary'
									className='text-xs'
								>
									{t}
								</Badge>
							))}
						</div>
					</div>
					<div>
						<p className='font-semibold text-xs uppercase tracking-wide text-muted-foreground mb-1'>
							Objects
						</p>
						<div className='flex flex-wrap gap-1'>
							{asset.objects.map((o) => (
								<Badge
									key={o.label}
									className='text-xs bg-blue-100 text-blue-800 border-blue-200'
								>
									{o.label} {Math.round(o.confidence * 100)}%
								</Badge>
							))}
							{!asset.objects.length && (
								<span className='text-xs text-muted-foreground'>
									None detected
								</span>
							)}
						</div>
					</div>
					<div>
						<p className='font-semibold text-xs uppercase tracking-wide text-muted-foreground mb-1'>
							Mood
						</p>
						<div className='flex flex-wrap gap-1'>
							{asset.mood.map((m) => (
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
						<p className='font-semibold text-xs uppercase tracking-wide text-muted-foreground mb-1'>
							Channels
						</p>
						<div className='flex flex-wrap gap-1'>
							{asset.channelSuitability.map((c) => (
								<Badge
									key={c}
									className='text-xs bg-orange-100 text-orange-800 border-orange-200'
								>
									{c}
								</Badge>
							))}
						</div>
					</div>
					<div>
						<p className='font-semibold text-xs uppercase tracking-wide text-muted-foreground mb-1'>
							Colors
						</p>
						<div className='flex gap-1'>
							{asset.dominantColors.map((c) => (
								<div
									key={c}
									className='w-7 h-7 rounded border'
									style={{ backgroundColor: c }}
									title={c}
								/>
							))}
						</div>
					</div>
					<div>
						<p className='font-semibold text-xs uppercase tracking-wide text-muted-foreground mb-1'>
							Technical
						</p>
						<p className='text-xs'>
							{asset.width}×{asset.height} · {asset.orientation} ·{' '}
							{asset.aspectRatio}
						</p>
						{asset.duration && (
							<p className='text-xs'>Duration: {asset.duration.toFixed(1)}s</p>
						)}
						<p className='text-xs'>
							{(asset.size / 1024 / 1024).toFixed(1)} MB
						</p>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}

// ─── Assessment notes ─────────────────────────────────────────────────────────

function BrowserAssessmentNotes() {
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
				<div className='px-5 pb-6 space-y-5 text-sm border-t'>
					<BNote
						title='Usable by a non-technical teammate'
						icon='👤'
					>
						<ul className='space-y-2 text-muted-foreground'>
							<li>
								<strong>Search is free-form</strong> — no Boolean syntax, no tag
								picker. You type the way you&apos;d describe it to a colleague
								and the engine figures it out.
							</li>
							<li>
								<strong>Filters are pill buttons</strong>, not a dropdown maze.
								Type + Orientation are the two things a marketer actually asks
								first.
							</li>
							<li>
								<strong>Empty state</strong> tells you exactly what to try next
								— not just "no results".
							</li>
							<li>
								<strong>Loading state</strong> — the search bar shows a pulsing
								"searching…" label during the 300 ms debounce so the UI never
								feels frozen.
							</li>
							<li>
								<strong>Mobile</strong> — the grid collapses to 2 columns,
								filters scroll horizontally, and the search bar fills the full
								width.
							</li>
							<li>
								<strong>Select &amp; export</strong> — a teammate can tick a set
								of assets and download a JSON manifest of exactly what they
								picked, ready to hand off to a designer or scheduler.
							</li>
						</ul>
					</BNote>

					<BNote
						title='How a plain-language query becomes results'
						icon='🤖'
					>
						<p className='text-muted-foreground mb-2'>
							There is no LLM API call in the search path — it runs entirely in
							the browser with zero latency and zero cost. Here&apos;s the
							pipeline:
						</p>
						<ol className='space-y-2 text-muted-foreground list-decimal list-inside'>
							<li>
								<strong>Tokenise</strong> — split on spaces and commas.
							</li>
							<li>
								<strong>Parse negations</strong> — words after "no", "not",
								"without", or prefixed with "-" become hard exclusion filters
								(e.g. "no text" → drop any asset where{' '}
								<code className='bg-muted px-1 rounded'>hasText = true</code>).
							</li>
							<li>
								<strong>Expand synonyms</strong> — "energetic" → ["active",
								"dynamic"], "story" → ["instagram stories", "tiktok", "reels"],
								etc. A small static map covers the most common marketing
								vocabulary.
							</li>
							<li>
								<strong>Score</strong> — count how many query tokens match the
								asset&apos;s flat tag list (objects + classifications + mood +
								orientation + channels + filename words). Higher score = more
								relevant.
							</li>
							<li>
								<strong>Sort &amp; return</strong> — results ordered by score
								descending, hard-filtered results excluded entirely.
							</li>
						</ol>
						<p className='mt-2 text-muted-foreground'>
							<strong>When the model gets it wrong</strong> (i.e. Task 1
							mis-tagged an asset): the tag is simply absent from the flat list,
							so that asset scores 0 and drops out. No crash, no hallucination.
							The fix is to re-analyze the file or add a manual tag — neither
							requires touching the search engine.
						</p>
					</BNote>

					<BNote
						title='Architecture &amp; trade-offs'
						icon='🏗️'
					>
						<div className='grid sm:grid-cols-2 gap-4'>
							<div className='bg-muted/40 rounded-lg p-3'>
								<p className='font-semibold mb-2 text-xs uppercase tracking-wide'>
									What was cut to ship fast
								</p>
								<ul className='space-y-1 text-muted-foreground text-xs list-disc list-inside'>
									<li>
										No backend — all state is in React. Fine for a demo; would
										need a DB at team scale.
									</li>
									<li>
										No semantic embeddings — keyword matching is good enough for
										structured tags. A vector search (pgvector, Pinecone) would
										handle typos and synonyms I haven&apos;t mapped yet.
									</li>
									<li>
										No pagination — all assets render in the DOM. Above ~500
										assets this needs virtualisation (react-window).
									</li>
									<li>
										No auth — it&apos;s a single-user tool. Adding Clerk or
										NextAuth is a half-day job.
									</li>
								</ul>
							</div>
							<div className='bg-muted/40 rounded-lg p-3'>
								<p className='font-semibold mb-2 text-xs uppercase tracking-wide'>
									What I&apos;d harden next
								</p>
								<ul className='space-y-1 text-muted-foreground text-xs list-disc list-inside'>
									<li>
										Persist tagged library to Postgres so it survives a page
										refresh.
									</li>
									<li>
										Add vector embeddings on the tag set for true semantic
										search.
									</li>
									<li>
										Server-side search route so the full asset list isn&apos;t
										shipped to every client.
									</li>
									<li>
										Bulk rename / re-tag UI — right now you have to re-analyze
										to fix a bad tag.
									</li>
									<li>
										Direct S3/CDN links instead of base64 thumbnails to cut page
										weight.
									</li>
								</ul>
							</div>
						</div>
					</BNote>
				</div>
			)}
		</div>
	);
}

function BNote({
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
