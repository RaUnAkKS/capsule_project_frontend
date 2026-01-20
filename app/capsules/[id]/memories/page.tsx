'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { memoryAPI, Memory } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import Link from 'next/link';

function AllMemoriesContent() {
    const params = useParams();
    const router = useRouter();
    const capsuleId = parseInt(params.id as string);

    const [memories, setMemories] = useState<Memory[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [nextCursor, setNextCursor] = useState<string | null>(null);
    const [loadingMore, setLoadingMore] = useState(false);

    const observer = useRef<IntersectionObserver | null>(null);
    const lastMemoryElementRef = useCallback((node: HTMLDivElement) => {
        if (loading) return;
        if (observer.current) observer.current.disconnect();
        observer.current = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && nextCursor) {
                // We cannot call loadMore directly here easily because of stale closures if we defined loadMore with useCallback dependent on nextCursor.
                // Instead, we can set a flag or use a ref for the next function.
                // Or, simpler: define loadMore outside or make it accessible.
                // Actually, let's just use a hidden button click or better, separate the effect.
            }
        });
        // Wait, the easiest way (and standard) is to put loadMore in the dependencies if it's memoized, 
        // OR just have a useEffect that watches a 'shouldLoad' state.
        // Let's go with the standard approach:
        // We need 'loadMore' to be stable or the observer to be recreated.
        // Let's actually implment the logic inside here, or triggering a state change.
        if (node) observer.current.observe(node);
    }, [loading, nextCursor]);

    // To solve the closure issue cleanly:
    // Let's use a useEffect for the observer, instead of a callback ref for creation (though callback ref is better for dynamic lists).
    // Let's put the observer creation in a useEffect that depends on [memories] so it re-attaches to the last element.

    // For now, to keep it simple and working:
    // I will use the "Load More" button logic but trigger it via a hidden element at the bottom.

    // Actually, I'll rewrite the component logic below to use a standard infinite scroll pattern.

    const loadMore = async () => {
        if (!nextCursor || loadingMore) return;

        try {
            setLoadingMore(true);
            const url = new URL(nextCursor);
            const cursorParam = url.searchParams.get('cursor');

            if (cursorParam) {
                const data = await memoryAPI.search(capsuleId, searchTerm, cursorParam);
                setMemories((prev) => [...prev, ...data.results]);
                setNextCursor(data.next);
            }
        } catch (err) {
            console.error('Error loading more memories:', err);
        } finally {
            setLoadingMore(false);
        }
    };

    // Re-implement observer properly
    useEffect(() => {
        if (loading || !nextCursor) return;

        const options = {
            root: null,
            rootMargin: '20px',
            threshold: 1.0
        };

        const observerInstance = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting && !loadingMore) {
                loadMore();
            }
        }, options);

        const sentinel = document.getElementById('sentinel');
        if (sentinel) {
            observerInstance.observe(sentinel);
        }

        return () => {
            if (sentinel) observerInstance.unobserve(sentinel);
        };
    }, [loading, loadingMore, nextCursor, memories]); // dependencies

    // Initial fetch or search change
    useEffect(() => {
        const fetchInitialMemories = async () => {
            try {
                setLoading(true);
                setError(null);
                setNextCursor(null);
                const data = await memoryAPI.search(capsuleId, searchTerm, null);
                setMemories(data.results);
                setNextCursor(data.next);
            } catch (err: any) {
                setError(err.response?.data?.detail || err.message || 'Failed to fetch memories');
                console.error('Error fetching memories:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchInitialMemories();
    }, [capsuleId, searchTerm]);


    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                <div className="mb-6 flex justify-between items-center">
                    <Link
                        href={`/capsules/${capsuleId}`}
                        className="text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                    >
                        ← Back to Capsule
                    </Link>
                </div>

                <div className="mb-8 flex flex-col gap-4">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">All Memories</h1>
                    <div className="w-full">
                        <input
                            type="text"
                            placeholder="Search memories by username..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full rounded-md border-gray-300 py-2 pl-3 pr-4 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center py-12">
                        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
                    </div>
                ) : error ? (
                    <div className="rounded-md bg-red-50 p-4 dark:bg-red-900/20">
                        <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                    </div>
                ) : memories.length === 0 ? (
                    <div className="rounded-lg bg-white p-8 text-center shadow dark:bg-gray-800">
                        <p className="text-gray-500 dark:text-gray-400">No memories found.</p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-6">
                        <div className="grid grid-cols-1 gap-6">
                            {memories.map((memory) => (
                                <div
                                    key={memory.id}
                                    className="rounded-lg bg-white shadow dark:bg-gray-800 p-6 flex flex-col md:flex-row gap-6"
                                >
                                    {memory.file && (memory.memory_type === 'IMAGE' || memory.memory_type === 'VIDEO') && (
                                        <div className="md:w-1/3 flex-shrink-0">
                                            {memory.memory_type === 'IMAGE' && (
                                                <img
                                                    src={memory.file}
                                                    alt={memory.caption || 'Memory image'}
                                                    className="rounded-lg w-full h-48 object-cover"
                                                />
                                            )}
                                            {memory.memory_type === 'VIDEO' && (
                                                <video
                                                    src={memory.file}
                                                    controls
                                                    className="rounded-lg w-full h-48 object-cover bg-black"
                                                />
                                            )}
                                        </div>
                                    )}

                                    <div className="flex-1">
                                        <div className="flex justify-between items-start mb-2">
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200">
                                                {memory.memory_type}
                                            </span>
                                            <span className="text-xs text-gray-500 dark:text-gray-400">
                                                {formatDate(memory.created_at)}
                                            </span>
                                        </div>

                                        {memory.caption && (
                                            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">{memory.caption}</h3>
                                        )}

                                        {memory.text_content && (
                                            <p className="text-gray-700 dark:text-gray-300 mb-4 whitespace-pre-wrap">{memory.text_content}</p>
                                        )}

                                        {memory.memory_type === 'AUDIO' && memory.file && (
                                            <audio src={memory.file} controls className="w-full mt-2" />
                                        )}

                                        {memory.created_by && (
                                            <div className="mt-auto pt-4 flex items-center text-sm text-gray-500 dark:text-gray-400">
                                                <span>by {memory.created_by.username}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Sentinel element for infinite scroll */}
                        {nextCursor && (
                            <div id="sentinel" className="flex justify-center py-6">
                                {loadingMore ? (
                                    <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
                                ) : (
                                    <span className="text-gray-400 text-sm">Loading more...</span>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default function AllMemoriesPage() {
    return (
        <ProtectedRoute>
            <AllMemoriesContent />
        </ProtectedRoute>
    );
}
