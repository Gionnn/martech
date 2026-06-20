'use client';

export default function AIReflection() {
	return (
		<div className='space-y-6 max-w-4xl'>
			<div className='bg-card border rounded-xl p-6'>
				<h2 className='text-2xl font-bold mb-1'>Task 4 — AI Usage</h2>
			</div>

			{/* Part A */}
			<div className='bg-card border rounded-xl p-6 space-y-4'>
				<h3 className='text-lg font-semibold flex items-center gap-2'>
					🤖 A · How I Used AI in This Assessment
				</h3>

				<div className='space-y-4 text-sm'>
					<Block
						label='GitHub Copilot (Claude Sonnet)'
						color='bg-violet-100 text-violet-900 border-violet-200'
					>
						I used it throughout the build. I described what I wanted, it wrote
						a first draft, I read it, kept what was right, fixed what was off,
						and deleted what was unnecessary. It&apos;s fast at repetitive
						structure — component scaffolding, TypeScript types, layout JSX.
						It&apos;s not good at decisions that need context about the actual
						problem: what tags are useful for a marketing team, how the merge
						logic should behave, where the real edge cases are. That thinking
						was mine.
					</Block>

					<Block
						label='What I decided myself'
						color='bg-blue-100 text-blue-900 border-blue-200'
					>
						<ul className='space-y-1 list-disc list-inside'>
							<li>
								Running the AI models in the browser instead of calling a cloud
								API — free, no credentials needed, works on a laptop
							</li>
							<li>
								Sampling 4 frames per video instead of every frame — every frame
								would take minutes; 4 covers the start, two midpoints, and near
								the end
							</li>
							<li>
								The quarantine step in identity resolution — Copilot wanted to
								merge everything above a confidence threshold; I added the human
								review queue because a wrong merge is worse than no merge
							</li>
							<li>
								All of Task 3 — the list of questions to ask first came from
								experience, not from prompting
							</li>
							<li>
								The search synonyms and negation logic — needed to know how
								marketing people actually describe images (&ldquo;outdoor&rdquo;,
								&ldquo;no text&rdquo;, &ldquo;energetic&rdquo;)
							</li>
						</ul>
					</Block>

					<Block
						label='Where Copilot got it wrong'
						color='bg-red-50 text-red-900 border-red-200'
					>
						<p className='mb-2'>Two concrete mistakes I caught before they shipped:</p>
						<ul className='space-y-1 list-disc list-inside'>
							<li>
								The video analyser first draft ran the ML model on every single
								frame — potentially hundreds per second. It would have locked up
								the browser tab. I replaced it with the explicit 4-frame approach.
							</li>
							<li>
								It suggested loading TensorFlow.js at the top of the file. That
								breaks Next.js because the module tries to run on the server where
								there&apos;s no browser canvas. Fixed by switching to a dynamic
								import that only runs when the user clicks Analyse.
							</li>
						</ul>
					</Block>

				</div>
			</div>

			{/* Part B */}
			<div className='bg-card border rounded-xl p-6 space-y-4'>
				<h3 className='text-lg font-semibold flex items-center gap-2'>
					💡 B · What I&apos;d Build With AI Here
				</h3>
				<p className='text-sm text-muted-foreground mb-2'>
					These are the ideas I&apos;d pitch in the first month — prioritised by
					effort-to-impact.
				</p>

				<div className='space-y-4'>
					<IdeaCard
						title='Creative Brief → Ad Variants'
						tag='Paid Media · High impact'
						tagColor='bg-orange-100 text-orange-800'
					>
						A marketer pastes a one-line brief (&quot;challenge launch,
						energetic, female audience, UK summer&quot;). The tool queries the
						media library (Task 2), picks the 3 best-matching assets, and
						generates copy variants for each channel (Instagram caption,
						Facebook headline, YouTube description). No more starting from a
						blank page.
					</IdeaCard>

					<IdeaCard
						title='Automated Performance Triage'
						tag='Retention · High impact'
						tagColor='bg-blue-100 text-blue-800'
					>
						Daily: pull last 7 days of email/ad metrics, run them through an LLM
						that compares to baseline, flags anomalies in plain English, and
						posts a morning summary to Slack. &ldquo;Open rate dropped 12 % this
						week — the subject lines with the word &apos;free&apos;
						underperformed by 18 %. Try removing it.&rdquo; No analyst needed
						for the first pass.
					</IdeaCard>

					<IdeaCard
						title='UGC Quality Screener'
						tag='Creative · Medium effort'
						tagColor='bg-green-100 text-green-800'
					>
						Point Task 1&apos;s pipeline at the UGC inbox. Any asset that scores
						&quot;no person detected, blurry, wrong orientation for
						stories&quot; gets auto-rejected with a template reply. Assets above
						the bar get tagged and surfaced for the team to approve. Cuts the
						manual review queue by ~60 % based on typical UGC quality
						distributions.
					</IdeaCard>

					<IdeaCard
						title='Challenge Personalisation Engine'
						tag='Funnel · Medium effort'
						tagColor='bg-purple-100 text-purple-800'
					>
						Use the quiz data (from Task 3&apos;s pipeline) to build a
						lightweight recommendation model: &quot;People who answered X and Y
						bought challenge Z within 14 days at a 34 % rate.&quot; Feed that
						back into the email platform as a dynamic segment — so the email a
						person gets on day 3 of a nurture sequence is about the challenge
						most likely to convert them.
					</IdeaCard>

					<IdeaCard
						title='Ops Assistant in Slack'
						tag='Ops / HR · Quick win'
						tagColor='bg-slate-100 text-slate-800'
					>
						A Slack bot wired to the team&apos;s Notion / Google Workspace that
						answers questions like &quot;what&apos;s the brief for the July
						campaign?&quot; or &quot;who is the point of contact for the
						Instagram influencer deal?&quot; Saves 10–15 minutes per person per
						day of hunting through docs. Low risk, immediate ROI, takes a
						weekend to build.
					</IdeaCard>
				</div>
			</div>
		</div>
	);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function Block({
	label,
	color,
	children,
}: {
	label: string;
	color: string;
	children: React.ReactNode;
}) {
	return (
		<div className={`border rounded-lg p-4 ${color}`}>
			<p className='font-semibold text-sm mb-2'>{label}</p>
			<div className='text-sm'>{children}</div>
		</div>
	);
}

function IdeaCard({
	title,
	tag,
	tagColor,
	children,
}: {
	title: string;
	tag: string;
	tagColor: string;
	children: React.ReactNode;
}) {
	return (
		<div className='border rounded-lg p-4 bg-muted/30'>
			<div className='flex items-start justify-between gap-2 mb-2'>
				<p className='font-semibold text-sm'>{title}</p>
				<span
					className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${tagColor}`}
				>
					{tag}
				</span>
			</div>
			<p className='text-sm text-muted-foreground'>{children}</p>
		</div>
	);
}
