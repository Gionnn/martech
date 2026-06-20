/**
 * searchEngine.ts
 *
 * Natural-language search over tagged media assets — no API, runs in the browser.
 *
 * Approach:
 *  1. Parse the query into positive keywords and negative constraints ("no text", "not portrait")
 *  2. Score each asset by how many tokens match its tags, objects, mood, channels, orientation
 *  3. Apply hard filters (negations, type filter, orientation filter)
 *  4. Sort by score descending
 */

import type { MediaAnalysisResult } from './types';

// Simple synonym map for common marketing terms
const SYNONYMS: Record<string, string[]> = {
	people: ['person'],
	human: ['person'],
	man: ['person'],
	woman: ['person'],
	runner: ['person', 'active'],
	running: ['person', 'active'],
	sport: ['active'],
	sports: ['active'],
	exercise: ['active'],
	nature: ['outdoor', 'natural'],
	outside: ['outdoor'],
	exterior: ['outdoor'],
	inside: ['indoor', 'home'],
	interior: ['indoor', 'home'],
	clean: ['minimal'],
	simple: ['minimal'],
	busy: ['dynamic'],
	energetic: ['active', 'dynamic'],
	calm: ['minimal'],
	warm: ['warm'],
	cool: ['cool'],
	bright: ['bright'],
	dark: ['dark'],
	food: ['food & drink'],
	drink: ['food & drink'],
	animal: ['lifestyle'],
	pet: ['lifestyle'],
	car: ['car'],
	vehicle: ['car'],
	story: ['instagram stories', 'tiktok', 'reels'],
	stories: ['instagram stories', 'tiktok', 'reels'],
	reel: ['reels', 'tiktok'],
	youtube: ['youtube'],
	instagram: ['instagram feed', 'instagram stories'],
	facebook: ['facebook'],
	tiktok: ['tiktok'],
	horizontal: ['landscape'],
	vertical: ['portrait'],
	square: ['square'],
	widescreen: ['landscape'],
	photo: ['image'],
	video: ['video'],
	clip: ['video'],
	film: ['video'],
	shot: ['image', 'video'],
};

export interface SearchResult {
	asset: MediaAnalysisResult;
	score: number;
}

export function searchAssets(
	query: string,
	assets: MediaAnalysisResult[],
	typeFilter: 'all' | 'image' | 'video' = 'all',
	orientationFilter: 'all' | 'landscape' | 'portrait' | 'square' = 'all',
): SearchResult[] {
	if (!query.trim() && typeFilter === 'all' && orientationFilter === 'all') {
		return assets.map((a) => ({ asset: a, score: 1 }));
	}

	const { positive, negative } = parseQuery(query);

	return assets
		.filter((asset) => {
			// Hard type filter
			if (typeFilter !== 'all' && asset.type !== typeFilter) return false;
			// Hard orientation filter
			if (
				orientationFilter !== 'all' &&
				asset.orientation !== orientationFilter
			)
				return false;
			// Hard negation filters
			for (const neg of negative) {
				if (neg === 'text' && asset.hasText) return false;
				if (matchesAny(neg, assetTokens(asset))) return false;
			}
			return true;
		})
		.map((asset) => {
			if (!positive.length) return { asset, score: 1 };
			const tokens = assetTokens(asset);
			let score = 0;
			for (const term of positive) {
				const expanded = [term, ...(SYNONYMS[term] || [])];
				for (const exp of expanded) {
					if (tokens.some((t) => t.includes(exp) || exp.includes(t))) {
						score += 1;
						break;
					}
				}
			}
			return { asset, score };
		})
		.filter((r) => r.score > 0 || !positive.length)
		.sort((a, b) => b.score - a.score);
}

function parseQuery(query: string): { positive: string[]; negative: string[] } {
	const positive: string[] = [];
	const negative: string[] = [];

	// Tokenise on spaces/commas
	const raw = query
		.toLowerCase()
		.split(/[\s,]+/)
		.filter(Boolean);
	let skipNext = false;

	for (let i = 0; i < raw.length; i++) {
		if (skipNext) {
			skipNext = false;
			continue;
		}
		const word = raw[i];

		if (word === 'no' || word === 'not' || word === 'without') {
			// Treat next word as negation
			if (raw[i + 1]) {
				negative.push(raw[i + 1]);
				skipNext = true;
			}
		} else if (word.startsWith('-')) {
			negative.push(word.slice(1));
		} else if (word.length > 2) {
			positive.push(word);
		}
	}

	return { positive, negative };
}

function assetTokens(asset: MediaAnalysisResult): string[] {
	return [
		...asset.tags,
		...asset.objects.map((o) => o.label.toLowerCase()),
		...asset.classifications.map((c) => c.label.toLowerCase()),
		...asset.mood,
		asset.orientation,
		asset.type,
		...asset.channelSuitability.map((c) => c.toLowerCase()),
		asset.filename.toLowerCase().replace(/[_\-\.]/g, ' '),
	];
}

function matchesAny(term: string, tokens: string[]): boolean {
	const expanded = [term, ...(SYNONYMS[term] || [])];
	return tokens.some((t) =>
		expanded.some((e) => t.includes(e) || e.includes(t)),
	);
}
