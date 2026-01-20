'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { inviteAPI, Notification } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';

function InvitesContent() {
    const [invites, setInvites] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [actionLoading, setActionLoading] = useState<number | null>(null);
    const [nextCursor, setNextCursor] = useState<string | null>(null);
    const [loadingMore, setLoadingMore] = useState(false);

    const router = useRouter();
    const observer = useRef<IntersectionObserver | null>(null);

    useEffect(() => {
        fetchInitialInvites();
    }, []);

    const fetchInitialInvites = async () => {
        try {
            setLoading(true);
            setNextCursor(null);
            const data = await inviteAPI.list(null);
            setInvites(data.results);
            setNextCursor(data.next);
        } catch (err: any) {
            setError(err.response?.data?.detail || err.message || 'Failed to fetch invites');
        } finally {
            setLoading(false);
        }
    };

    const loadMore = async () => {
        if (!nextCursor || loadingMore) return;

        try {
            setLoadingMore(true);
            const url = new URL(nextCursor);
            const cursorParam = url.searchParams.get('cursor');

            if (cursorParam) {
                const data = await inviteAPI.list(cursorParam);
                setInvites((prev) => [...prev, ...data.results]);
                setNextCursor(data.next);
            }
        } catch (err) {
            console.error('Error loading more invites:', err);
        } finally {
            setLoadingMore(false);
        }
    };

    // Intersection Observer Effect
    useEffect(() => {
        if (loading || !nextCursor) return;

        const options = {
            root: null,
            rootMargin: '20px',
            threshold: 1.0
        };

        if (observer.current) observer.current.disconnect();

        observer.current = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting && !loadingMore && nextCursor) {
                loadMore();
            }
        }, options);

        const sentinel = document.getElementById('invites-sentinel');
        if (sentinel) {
            observer.current.observe(sentinel);
        }

        return () => {
            if (observer.current) observer.current.disconnect();
        };
    }, [loading, loadingMore, nextCursor, invites]);


    const handleAccept = async (capsuleId: number, inviteId: number) => {
        try {
            setActionLoading(inviteId);
            await inviteAPI.accept(capsuleId);
            // Remove from list or refresh
            setInvites((prev) => prev.filter((inv) => inv.id !== inviteId));
            // Optionally redirect to the capsule
            // router.push(`/capsules/${capsuleId}`);
        } catch (err: any) {
            console.error('Error accepting invite:', err);
            alert('Failed to accept invite');
        } finally {
            setActionLoading(null);
        }
    };

    const handleDecline = async (capsuleId: number, inviteId: number) => {
        if (!window.confirm('Are you sure you want to decline this invitation?')) return;

        try {
            setActionLoading(inviteId);
            await inviteAPI.decline(capsuleId);
            // Remove from list
            setInvites((prev) => prev.filter((inv) => inv.id !== inviteId));
        } catch (err: any) {
            console.error('Error declining invite:', err);
            alert('Failed to decline invite');
        } finally {
            setActionLoading(null);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <div className="text-center">
                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
                    <p className="mt-4 text-gray-600 dark:text-gray-400">Loading invites...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                <div className="mb-6">
                    <Link href="/dashboard" className="text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
                        ← Back to Dashboard
                    </Link>
                </div>

                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Capsule Invitations</h1>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                        Manage your pending invitations to join capsules.
                    </p>
                </div>

                {error && (
                    <div className="rounded-md bg-red-50 p-4 dark:bg-red-900/20 mb-6">
                        <p className="text-sm text-red-700 dark:text-red-200">{error}</p>
                    </div>
                )}

                {invites.length === 0 ? (
                    <div className="rounded-lg bg-white p-12 text-center shadow dark:bg-gray-800">
                        <svg
                            className="mx-auto h-12 w-12 text-gray-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                            />
                        </svg>
                        <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No pending invites</h3>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                            You're all caught up! New invitations will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {invites.map((invite) => (
                            <div
                                key={invite.id}
                                className="flex items-center justify-between rounded-lg bg-white p-6 shadow dark:bg-gray-800"
                            >
                                <div className="flex-1">
                                    <div className="flex items-center space-x-3">
                                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-900 dark:text-indigo-300">
                                            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                            </svg>
                                        </span>
                                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                                            {invite.message || `Invitation to capsule #${invite.capsule}`}
                                        </p>
                                    </div>
                                    <p className="mt-1 ml-11 text-xs text-gray-500 dark:text-gray-400">
                                        Received on {new Date(invite.created_at).toLocaleDateString()}
                                    </p>
                                </div>
                                <div className="ml-4 flex items-center space-x-3">
                                    <button
                                        onClick={() => handleAccept(invite.capsule, invite.id)}
                                        disabled={actionLoading === invite.id}
                                        className="inline-flex items-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-600"
                                    >
                                        {actionLoading === invite.id ? 'Accepting...' : 'Accept'}
                                    </button>
                                    <button
                                        onClick={() => handleDecline(invite.capsule, invite.id)}
                                        disabled={actionLoading === invite.id}
                                        className="inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600"
                                    >
                                        {actionLoading === invite.id ? 'Declining...' : 'Decline'}
                                    </button>
                                </div>
                            </div>
                        ))}

                        {/* Sentinel element for infinite scroll */}
                        {nextCursor && (
                            <div id="invites-sentinel" className="flex justify-center py-6">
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

export default function InvitesPage() {
    return (
        <ProtectedRoute>
            <InvitesContent />
        </ProtectedRoute>
    );
}
