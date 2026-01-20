'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { capsuleAPI, Capsule, Memory, Reaction, reactionAPI } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { CountdownTimer } from '@/components/CountdownTimer';
import { ReactionsList } from '@/components/ReactionsList';
import { AddReactionForm } from '@/components/AddReactionForm';
import Link from 'next/link';

function CapsuleDetailContent() {
  const params = useParams();
  const router = useRouter();
  const capsuleId = parseInt(params.id as string);

  const [capsule, setCapsule] = useState<Capsule | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [memoryPage, setMemoryPage] = useState(1);
  const [memoryTotalPages, setMemoryTotalPages] = useState(1);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [reactionPage, setReactionPage] = useState(1);
  const [reactionTotalPages, setReactionTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [unlocking, setUnlocking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCapsuleDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await capsuleAPI.detail(capsuleId);
      setCapsule(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to fetch capsule details');
      console.error('Error fetching capsule:', err);
    } finally {
      setLoading(false);
    }
  }, [capsuleId]);

  const fetchMemories = useCallback(async () => {
    try {
      const { memoryAPI } = await import('@/lib/api');
      const memoryData = await memoryAPI.list(capsuleId, memoryPage);
      setMemories(memoryData.results);
      setMemoryTotalPages(Math.ceil(memoryData.count / 5));
    } catch (err: any) {
      console.error('Error fetching memories:', err);
    }
  }, [capsuleId, memoryPage]);

  const fetchReactions = useCallback(async () => {
    try {
      const reactionData = await reactionAPI.list(capsuleId, reactionPage);
      setReactions(reactionData.results);
      setReactionTotalPages(Math.ceil(reactionData.count / 5)); // Assuming default page size of 5
    } catch (err: any) {
      console.error('Error fetching reactions:', err);
    }
  }, [capsuleId, reactionPage]);

  useEffect(() => {
    fetchCapsuleDetails();
  }, [fetchCapsuleDetails]);

  useEffect(() => {
    fetchMemories();
  }, [fetchMemories]);

  useEffect(() => {
    if (capsule?.is_unlocked) {
      fetchReactions();
    }
  }, [capsule?.is_unlocked, fetchReactions]);

  const handleUnlock = async () => {
    if (!capsule || capsule.unlock_type !== 'EVENT') {
      return;
    }

    if (!confirm('Are you sure you want to unlock this capsule? This action cannot be undone.')) {
      return;
    }

    try {
      setUnlocking(true);
      await capsuleAPI.unlock(capsuleId);
      // Refresh capsule data
      await fetchCapsuleDetails();
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to unlock capsule');
    } finally {
      setUnlocking(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading capsule details...</p>
        </div>
      </div>
    );
  }

  if (error && !capsule) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="rounded-md bg-red-50 p-4 dark:bg-red-900/20">
            <h3 className="text-sm font-medium text-red-800 dark:text-red-200">Error</h3>
            <p className="mt-2 text-sm text-red-700 dark:text-red-300">{error}</p>
            <button
              onClick={() => router.push('/dashboard')}
              className="mt-4 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!capsule) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href="/dashboard"
            className="text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
          >
            ← Back to Dashboard
          </Link>
        </div>

        {error && (
          <div className="mb-6 rounded-md bg-red-50 p-4 dark:bg-red-900/20">
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        <div className="rounded-lg bg-white shadow dark:bg-gray-800 p-6 mb-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{capsule.title}</h1>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                Created on {formatDate(capsule.created_at)}
              </p>
            </div>
            <div className="flex items-center space-x-2">
              {capsule.unlock_type === 'EVENT' && !capsule.is_unlocked && capsule.user_role === 'OWNER' && (
                <button
                  onClick={handleUnlock}
                  disabled={unlocking}
                  className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-indigo-500 dark:hover:bg-indigo-600"
                >
                  {unlocking ? 'Unlocking...' : 'Unlock Capsule'}
                </button>
              )}
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${capsule.is_unlocked
                  ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                  : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                  }`}
              >
                {capsule.is_unlocked ? 'Unlocked' : 'Locked'}
              </span>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700 flex flex-wrap gap-3">
            {capsule.user_role !== 'VIEWER' && (
              <>
                <Link
                  href={`/capsules/${capsuleId}/memories/add`}
                  className="inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
                >
                  + Add Memory
                </Link>

                <Link
                  href={`/capsules/${capsuleId}/recipients/add`}
                  className="inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600"
                >
                  + Invite Recipient
                </Link>
              </>
            )}
            <Link
              href={`/capsules/${capsuleId}/collaborators`}
              className="inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600"
            >
              View Collaborators
            </Link>
          </div>

          {capsule.description && (
            <div className="mb-4">
              <p className="text-gray-700 dark:text-gray-300">{capsule.description}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
            <div>
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Theme</h3>
              <p className="mt-1 text-sm text-gray-900 dark:text-white">{capsule.theme}</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Unlock Type</h3>
              <p className="mt-1 text-sm text-gray-900 dark:text-white">
                {capsule.unlock_type === 'DATE' ? 'Date-based' : 'Event-based'}
              </p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Privacy Level</h3>
              <p className="mt-1 text-sm text-gray-900 dark:text-white capitalize">{capsule.privacy_level?.toLowerCase()}</p>
            </div>
            {capsule.unlock_date && (
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Unlock Date</h3>
                <p className="mt-1 text-sm text-gray-900 dark:text-white">{formatDate(capsule.unlock_date)}</p>
              </div>
            )}
            {capsule.unlock_type === 'DATE' && !capsule.is_unlocked && (
              <div className="md:col-span-2">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Time Remaining</h3>
                <CountdownTimer
                  capsuleId={capsule.id}
                  unlockDate={capsule.unlock_date}
                  unlockType={capsule.unlock_type}
                  isUnlocked={capsule.is_unlocked}
                />
              </div>
            )}
            {capsule.creator && (
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Creator</h3>
                <p className="mt-1 text-sm text-gray-900 dark:text-white">{capsule.creator.username}</p>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-lg bg-white shadow dark:bg-gray-800 p-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Memories</h2>
            <div className="flex items-center space-x-2 w-full sm:w-auto">
              <Link
                href={`/capsules/${capsuleId}/memories`}
                className="inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600"
              >
                View All Memories
              </Link>
            </div>
          </div>
          {!capsule.is_unlocked && capsule.user_role === 'VIEWER' ? (
            <div className="rounded-lg bg-yellow-50 p-4 border border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-900">
              <div className="flex">
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-yellow-800 dark:text-yellow-200">Capsule Locked</h3>
                  <p className="mt-2 text-sm text-yellow-700 dark:text-yellow-300">
                    You can only view memories when the capsule is unlocked.
                  </p>
                </div>
              </div>
            </div>
          ) : memories.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400">No memories added yet.</p>
          ) : (
            <div className="space-y-4">
              {memories.map((memory) => (
                <Link
                  key={memory.id}
                  href={`/capsules/${capsuleId}/memories/${memory.id}`}
                  className="block border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200">
                        {memory.memory_type}
                      </span>
                      {memory.caption && (
                        <p className="mt-2 text-sm text-gray-900 dark:text-white font-medium">{memory.caption}</p>
                      )}

                      {memory.file && (
                        <div className="mt-2">
                          {memory.memory_type === 'IMAGE' && (
                            <img
                              src={memory.file}
                              alt={memory.caption || 'Memory image'}
                              className="rounded-lg max-h-64 object-cover"
                            />
                          )}
                          {memory.memory_type === 'VIDEO' && (
                            <video
                              src={memory.file}
                              controls
                              className="rounded-lg max-h-64 w-full"
                            />
                          )}
                          {memory.memory_type === 'AUDIO' && (
                            <audio
                              src={memory.file}
                              controls
                              className="w-full mt-1"
                            />
                          )}
                        </div>
                      )}

                      {memory.text_content && (
                        <p className="mt-2 text-sm text-gray-700 dark:text-gray-300 line-clamp-2">{memory.text_content}</p>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDate(memory.created_at)}
                    </p>
                  </div>
                  {memory.created_by && (
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      by {memory.created_by.username}
                    </p>
                  )}
                </Link>
              ))}

              {memoryTotalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-700">
                  <button
                    onClick={() => setMemoryPage((p) => Math.max(1, p - 1))}
                    disabled={memoryPage === 1}
                    className="rounded-md bg-white px-3 py-1 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-600 dark:hover:bg-gray-700"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Page {memoryPage} of {memoryTotalPages}
                  </span>
                  <button
                    onClick={() => setMemoryPage((p) => Math.min(memoryTotalPages, p + 1))}
                    disabled={memoryPage === memoryTotalPages}
                    className="rounded-md bg-white px-3 py-1 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-600 dark:hover:bg-gray-700"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {capsule.is_unlocked && (
          <div className="rounded-lg bg-white shadow dark:bg-gray-800 p-6 mt-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Reactions</h2>
            <ReactionsList
              reactions={reactions}
              currentPage={reactionPage}
              totalPages={reactionTotalPages}
              onPageChange={setReactionPage}
            />
            <AddReactionForm capsuleId={capsuleId} onReactionAdded={() => fetchReactions()} />
          </div>
        )}
      </div>
    </div>
  );
}

export default function CapsuleDetailPage() {
  return (
    <ProtectedRoute>
      <CapsuleDetailContent />
    </ProtectedRoute>
  );
}
