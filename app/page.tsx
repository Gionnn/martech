'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { cn } from '@/lib/utils';
import type { MediaAnalysisResult } from '@/lib/types';

// Load all task components client-only so browser APIs (TF.js, canvas) never run on the server
const MediaTagger = dynamic(() => import('@/components/task1/MediaTagger'), { ssr: false });
const MediaBrowser = dynamic(() => import('@/components/task2/MediaBrowser'), { ssr: false });
const PipelineDoc = dynamic(() => import('@/components/task3/PipelineDoc'), { ssr: false });
const AIReflection = dynamic(() => import('@/components/task4/AIReflection'), { ssr: false });

const TABS = [
  { id: 'task1', label: 'Task 1', subtitle: 'Auto-Tag Media' },
  { id: 'task2', label: 'Task 2', subtitle: 'Media Browser' },
  { id: 'task3', label: 'Task 3', subtitle: 'Pipeline Design' },
  { id: 'task4', label: 'Task 4', subtitle: 'AI Usage' },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabId>('task1');
  const [taggedAssets, setTaggedAssets] = useState<MediaAnalysisResult[]>([]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight">MarTech Assessment</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              AI media management · Next.js · React · Tailwind · shadcn/ui · TensorFlow.js
            </p>
          </div>

        </div>
      </header>

      {/* Tab bar — sticky so it stays visible while scrolling the content */}
      <nav className="border-b bg-card/95 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex overflow-x-auto gap-1 py-2 scrollbar-none">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex-shrink-0 flex flex-col items-start px-4 py-2 rounded-lg text-sm transition-colors',
                  activeTab === tab.id
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'hover:bg-muted text-muted-foreground hover:text-foreground'
                )}
              >
                <span className="font-bold text-xs">{tab.label}</span>
                <span className="text-xs opacity-80">{tab.subtitle}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">
        {activeTab === 'task1' && (
          <MediaTagger onTagsGenerated={setTaggedAssets} />
        )}
        {activeTab === 'task2' && (
          <MediaBrowser taggedAssets={taggedAssets} />
        )}
        {activeTab === 'task3' && <PipelineDoc />}
        {activeTab === 'task4' && <AIReflection />}
      </main>


    </div>
  );
}
