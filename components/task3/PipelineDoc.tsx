'use client';

export default function PipelineDoc() {
	return (
		<div className='space-y-6 max-w-4xl'>
			<div className='bg-card border rounded-xl p-6'>
				<h2 className='text-2xl font-bold mb-1'>
					Task 3 — Multi-Source Customer Pipeline
				</h2>
			</div>

			{/* Architecture diagram */}
			<Section
				title='End-to-End Architecture'
				icon='🗺️'
			>
				<p className='mb-4 text-sm'>
					Below is the full flow. Each box is a stage; the pipeline runs once
					per day but is safe to re-run at any point.
				</p>
				<div className='flex justify-center'>
					{/* eslint-disable-next-line @next/next/no-img-element */}
					<img
						src='/images/pipeline-architecture.png'
						alt='End-to-end pipeline architecture: Sources → Stage 1 Ingest & Normalise → Stage 2 Identity Resolution → Stage 3 Merge & Source-of-Truth → Stage 4 Segment → Stage 5 Fan-out → Stage 6 Observability'
						className='max-w-full rounded-lg border shadow-sm'
					/>
				</div>
			</Section>

			{/* Questions to ask first */}
			<Section
				title="1 · Questions I'd Ask Before Writing Code"
				icon='❓'
			>
				<QA q="Which source has the 'truth' email address for a person?">
					Usually the CRM — that's where the team already trusts the data. I'd
					confirm this before building merge rules.
				</QA>
				<QA q="What does 'segment' mean here — is there a written definition?">
					Marketing teams often have this in a spreadsheet. I need the exact
					rules (e.g. "active challenger = bought in last 90 days") before I can
					automate them.
				</QA>
				<QA q="What counts as a 'duplicate send'?">
					Same person + same campaign, or same person in a 24-hour window? This
					shapes the idempotency design.
				</QA>
				<QA q='What API rate limits do the destinations have?'>
					Email platforms often cap at 200 req/min. Knowing this upfront means I
					build the right queue, not a retry loop that still gets throttled.
				</QA>
				<QA q='What happens when a source goes down?'>
					Does the pipeline skip that source for the day, fail completely, or
					process the rest and flag the gap? The answer determines recovery
					logic.
				</QA>
			</Section>

			{/* Identity resolution */}
			<Section
				title='2 · Identity Resolution & Deduplication'
				icon='🔍'
			>
				<p className='mb-3 text-sm'>
					The goal is to decide: are two records the same human?
				</p>
				<div className='space-y-3 text-sm'>
					<StepBlock
						step='Step 1'
						color='bg-blue-100 text-blue-800'
					>
						<strong>Exact match first</strong> — normalise email to lowercase
						and phone to E.164 format. If two records share either, they&apos;re
						the same person. Fast, no ambiguity.
					</StepBlock>
					<StepBlock
						step='Step 2'
						color='bg-purple-100 text-purple-800'
					>
						<strong>Fuzzy match second</strong> — for records with no
						email/phone overlap, compare first name + last name + postcode using
						Jaro-Winkler similarity (≥ 0.92 threshold). Assigns a confidence
						score 0–1.
					</StepBlock>
					<StepBlock
						step='Step 3'
						color='bg-amber-100 text-amber-800'
					>
						<strong>Quarantine uncertain matches</strong> — scores 0.75–0.91 go
						into a review queue. A non-technical teammate sees a side-by-side
						card: &ldquo;Is this the same person? Yes / No / Merge later.&rdquo;
						Confirmed matches teach the system; rejections add a block rule.
					</StepBlock>
					<StepBlock
						step='Step 4'
						color='bg-green-100 text-green-800'
					>
						<strong>Merge into global_person_id</strong> — once matched, all
						source records point to one canonical ID. Future pipeline runs use
						this ID for upserts, never re-creating the person.
					</StepBlock>
				</div>
				<p className='text-sm text-muted-foreground mt-3'>
					<strong>What I do when I&apos;m not sure:</strong> I don&apos;t guess.
					A wrong merge (two people becoming one) is worse than a missed merge.
					Quarantine is cheap; a person getting someone else&apos;s data is a
					trust and compliance problem.
				</p>
			</Section>

			{/* Normalisation */}
			<Section
				title='3 · Normalisation & Source of Truth'
				icon='🧹'
			>
				<div className='grid sm:grid-cols-2 gap-4 text-sm'>
					<div className='bg-muted/40 rounded-lg p-4'>
						<p className='font-semibold mb-2'>Format rules</p>
						<ul className='space-y-1 text-muted-foreground'>
							<li>📧 Email → lowercase, trim whitespace</li>
							<li>📱 Phone → E.164 (+447911123456)</li>
							<li>📅 Date → UTC ISO-8601</li>
							<li>🌍 Timezone → infer from country code if missing</li>
							<li>✏️ Names → title-case, strip extra spaces</li>
						</ul>
					</div>
					<div className='bg-muted/40 rounded-lg p-4'>
						<p className='font-semibold mb-2'>
							Source precedence (which wins when records disagree)
						</p>
						<ol className='space-y-1 text-muted-foreground list-decimal list-inside'>
							<li>CRM — manually maintained, highest trust</li>
							<li>Shopify — real purchase data</li>
							<li>Webinar registration</li>
							<li>Quiz / lead form (lowest trust — people enter anything)</li>
						</ol>
						<p className='text-xs mt-2'>
							If the higher-trust source has a blank field, fall through to the
							next. Never overwrite a good value with null.
						</p>
					</div>
				</div>
			</Section>

			{/* Segmentation */}
			<Section
				title='4 · Segmentation & Fan-out'
				icon='📡'
			>
				<p className='mb-3 text-sm'>
					Each merged person record is evaluated against a small set of rules to
					assign a segment. Rules live in a config file (not hardcoded) so a
					non-developer can change them.
				</p>
				<div className='bg-muted/40 rounded-lg p-4 text-sm mb-4'>
					<p className='font-medium mb-2'>Example segment rules:</p>
					<ul className='space-y-1 text-muted-foreground'>
						<li>
							🏃 <strong>Active Challenger</strong> — purchased challenge in
							last 90 days
						</li>
						<li>
							💤 <strong>Lapsed</strong> — was active, no purchase in 90–180
							days
						</li>
						<li>
							🆕 <strong>New Lead</strong> — quiz or webinar sign-up, no
							purchase ever
						</li>
						<li>
							🌟 <strong>VIP</strong> — 3+ challenges purchased
						</li>
					</ul>
				</div>
				<p className='text-sm mb-3'>
					<strong>Fan-out:</strong> Once segmented, each destination receives
					only the people relevant to it. Email platform gets everyone with an
					email. SMS only people who opted in. Ad networks only people with a
					hashed email for audience matching.
				</p>
				<p className='text-sm text-muted-foreground'>
					<strong>Handling a slow or down destination:</strong> Each destination
					runs in its own job. If the SMS platform is rate-limited, the email
					and CRM jobs still complete. The SMS job retries with exponential
					backoff. After 3 failures it writes to the dead-letter queue and posts
					to Slack.
				</p>
			</Section>

			{/* Idempotency */}
			<Section
				title='5 · Idempotency, Re-runs & Backfill'
				icon='🔄'
			>
				<p className='mb-3 text-sm'>
					The job must be safe to run twice on the same day, and must be able to
					fill in missed days.
				</p>
				<div className='space-y-3 text-sm'>
					<StepBlock
						step='Key idea'
						color='bg-slate-100 text-slate-800'
					>
						Every write is keyed on{' '}
						<code className='bg-muted px-1 rounded'>
							person_id + date + destination
						</code>
						. Running the job again just upserts the same values — no
						duplicates, no double sends.
					</StepBlock>
					<StepBlock
						step='Backfill'
						color='bg-slate-100 text-slate-800'
					>
						The pipeline accepts a{' '}
						<code className='bg-muted px-1 rounded'>--date</code> parameter. To
						fill 3 missed days:{' '}
						<code className='bg-muted px-1 rounded'>run --date 2025-06-17</code>
						, repeat for 18 and 19. The dedup key prevents anyone from being
						messaged twice.
					</StepBlock>
					<StepBlock
						step='State tracking'
						color='bg-slate-100 text-slate-800'
					>
						A <code className='bg-muted px-1 rounded'>pipeline_runs</code> table
						records every run: date, stage reached, record counts, errors. If
						the job dies mid-way, the next run picks up from the last successful
						stage for that date.
					</StepBlock>
				</div>
			</Section>

			{/* Failure handling */}
			<Section
				title='6 · Failure Handling & Observability'
				icon='🚨'
			>
				<div className='grid sm:grid-cols-2 gap-4 text-sm'>
					<div className='space-y-2'>
						<p className='font-semibold'>What happens when a record fails?</p>
						<ul className='space-y-1 text-muted-foreground'>
							<li>Retry up to 3× with exponential backoff</li>
							<li>If still failing → move to dead-letter queue</li>
							<li>Dead-letter = a table with the raw record + error message</li>
							<li>
								Weekly digest email to the team: &ldquo;12 records need
								attention&rdquo;
							</li>
						</ul>
					</div>
					<div className='space-y-2'>
						<p className='font-semibold'>How we know something broke at 3am</p>
						<ul className='space-y-1 text-muted-foreground'>
							<li>Pipeline posts ✅ or ❌ to Slack on completion</li>
							<li>If no Slack message by 7am → separate watchdog alert</li>
							<li>
								Anomaly check: if record count drops &gt;30% vs last week →
								warning
							</li>
							<li>
								All errors have a correlation ID so we can trace a specific
								record
							</li>
						</ul>
					</div>
				</div>
			</Section>

			{/* Human in the loop */}
			<Section
				title='7 · The Human in the Loop'
				icon='👤'
			>
				<p className='mb-3 text-sm'>
					A non-technical teammate needs to be able to check the run, trust the
					numbers, and intervene — without calling an engineer.
				</p>
				<div className='bg-muted/40 rounded-lg p-4 text-sm'>
					<p className='font-semibold mb-2'>
						What they see every morning in Slack:
					</p>
					<div className='bg-background rounded p-3 font-mono text-xs border'>
						<p>✅ Daily pipeline — June 20 — completed in 4m 12s</p>
						<p>📥 Sources: Quiz 342 · Shopify 89 · Webinar 24 · CRM 1,204</p>
						<p>🔗 New merges: 47 · Updated: 312 · New persons: 29</p>
						<p>📤 Email: 891 synced · SMS: 203 · Ads: 650 · CRM: 1,241</p>
						<p>⚠️ 3 records in review queue → [Review]</p>
					</div>
					<p className='text-muted-foreground mt-2 text-xs'>
						The [Review] button opens a simple web page where they
						approve/reject fuzzy matches. An [Override] button lets them
						manually fix a segment for a specific person. Every override is
						logged so we can audit it.
					</p>
				</div>
			</Section>

			{/* Build decision */}
			<Section
				title='8 · My Build Decision'
				icon='🛠️'
			>
				<div className='grid sm:grid-cols-3 gap-4 text-sm'>
					<div className='bg-muted/40 rounded-lg p-4'>
						<p className='font-semibold mb-2'>Orchestration</p>
						<p className='text-muted-foreground'>
							<strong>Temporal.io</strong> — durable workflows that survive
							crashes, handle retries natively, and give a visual timeline of
							every run. Cheaper to run than Airflow for a team this size. Could
							also use n8n for a code-light option.
						</p>
					</div>
					<div className='bg-muted/40 rounded-lg p-4'>
						<p className='font-semibold mb-2'>Storage</p>
						<p className='text-muted-foreground'>
							<strong>Postgres</strong> — familiar, great for upserts by
							composite key, row-level locking prevents race conditions on
							re-runs. Supabase for quick hosting.
						</p>
					</div>
					<div className='bg-muted/40 rounded-lg p-4'>
						<p className='font-semibold mb-2'>Language / framework</p>
						<p className='text-muted-foreground'>
							<strong>TypeScript + Node.js</strong> — same language as the
							front-end stack, so any developer can read and fix it. Zod for
							runtime schema validation of every source record at the boundary.
						</p>
					</div>
				</div>
				<div className='mt-4 bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm'>
					<p className='font-semibold text-amber-900 mb-1'>
						What I&apos;d cut to ship fast
					</p>
					<p className='text-amber-800'>
						Start with just email + CRM as sources, one destination (email
						platform), and manual segmentation rules. That handles 80% of the
						value. Add SMS, ad networks, and fuzzy matching in sprint 2 — each
						one is an isolated stage so adding it doesn&apos;t risk breaking
						what&apos;s already running.
					</p>
				</div>
			</Section>
		</div>
	);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function Section({
	title,
	icon,
	children,
}: {
	title: string;
	icon: string;
	children: React.ReactNode;
}) {
	return (
		<div className='bg-card border rounded-xl p-6 space-y-3'>
			<h3 className='text-lg font-semibold flex items-center gap-2'>
				<span>{icon}</span> {title}
			</h3>
			{children}
		</div>
	);
}

function QA({ q, children }: { q: string; children: React.ReactNode }) {
	return (
		<div className='mb-3'>
			<p className='font-medium text-sm mb-1'>❓ {q}</p>
			<p className='text-sm text-muted-foreground pl-5'>{children}</p>
		</div>
	);
}

function StepBlock({
	step,
	color,
	children,
}: {
	step: string;
	color: string;
	children: React.ReactNode;
}) {
	return (
		<div className='flex gap-3'>
			<span
				className={`text-xs font-bold px-2 py-1 rounded flex-shrink-0 self-start ${color}`}
			>
				{step}
			</span>
			<p className='text-sm text-muted-foreground'>{children}</p>
		</div>
	);
}
