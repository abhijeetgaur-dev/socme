'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { HistoricalPost, PLATFORMS } from '@/types';
import { Clock, ExternalLink, CheckCircle2, AlertTriangle, Image as ImageIcon, RefreshCw } from 'lucide-react';

export function HistoryTab() {
  const [posts, setPosts] = useState<HistoricalPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch('/api/posts');
      const data = await res.json();
      if (data.posts) {
        setPosts(data.posts);
      }
    } catch (err) {
      console.error('Failed to fetch post history', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after the fetch resolves
    void loadHistory();
  }, [loadHistory]);

  const fetchHistory = () => {
    setIsLoading(true);
    void loadHistory();
  };

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight flex items-center gap-2">
            History
          </h1>
          <p className="text-sm text-neutral-400 mt-1">
            Your last 100 posts and where they went.
          </p>
        </div>

        <button
          onClick={fetchHistory}
          disabled={isLoading}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-neutral-900 border border-neutral-800 text-neutral-300 hover:text-white flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {isLoading ? (
        <div className="py-16 flex flex-col items-center justify-center space-y-2 text-neutral-400">
          <RefreshCw className="w-6 h-6 animate-spin text-sky-400" />
          <p className="text-sm">Loading post history...</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-800 p-12 text-center">
          <div className="w-12 h-12 rounded-xl bg-neutral-900 mx-auto flex items-center justify-center text-neutral-500 mb-3">
            <Clock className="w-6 h-6" />
          </div>
          <h3 className="text-base font-medium text-white mb-1">No posts yet</h3>
          <p className="text-xs text-neutral-400 max-w-sm mx-auto">
            After you post, links to each network will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <div
              key={post.id}
              className="p-5 rounded-2xl border border-neutral-800 bg-neutral-900/60 hover:bg-neutral-900/90 transition-all space-y-3"
            >
              <div className="flex items-center justify-between text-xs text-neutral-500">
                <span className="font-mono">{formatDate(post.createdAt)}</span>
                {post.mediaCount > 0 && (
                  <span className="flex items-center gap-1 text-sky-400 bg-sky-950/40 px-2 py-0.5 rounded-full border border-sky-800/40">
                    <ImageIcon className="w-3 h-3" />
                    {post.mediaCount} {post.mediaCount === 1 ? 'image' : 'images'}
                  </span>
                )}
              </div>

              <p className="text-sm text-neutral-200 whitespace-pre-wrap leading-relaxed line-clamp-4">
                {post.text || <span className="italic text-neutral-500">[Media only post]</span>}
              </p>

              <div className="pt-2 border-t border-neutral-800/80 flex flex-wrap items-center gap-2">
                {post.results.map((res, idx) => {
                  const cfg = PLATFORMS[res.platform];
                  return (
                    <div
                      key={idx}
                      title={res.error}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border ${
                        res.success
                          ? 'bg-emerald-950/30 border-emerald-800/40 text-emerald-300'
                          : 'bg-rose-950/30 border-rose-800/40 text-rose-300'
                      }`}
                    >
                      {res.success ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <AlertTriangle className="w-3 h-3 text-rose-400" />
                      )}
                      <span>{cfg?.name || res.platform}</span>

                      {res.success && res.postUrl && (
                        <a
                          href={res.postUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="ml-1 hover:text-white"
                          title="Open live post"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

