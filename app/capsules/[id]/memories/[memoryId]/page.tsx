'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Capsule, Memory, capsuleAPI, memoryAPI } from '@/lib/api';

function MemoryDetailContent() {
  const params = useParams();
  const router = useRouter();

  const capsuleId = parseInt(params.id as string);
  const memoryId = parseInt(params.memoryId as string);

  const [capsule, setCapsule] = useState<Capsule | null>(null);
  const [memory, setMemory] = useState<Memory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, [capsuleId, memoryId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [capsuleData, memoryData] = await Promise.all([
        capsuleAPI.detail(capsuleId),
        memoryAPI.detail(capsuleId, memoryId),
      ]);

      setCapsule(capsuleData);
      setMemory(memoryData);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to fetch memory details');
      console.error('Error fetching memory detail:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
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
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading memory...</p>
        </div>
      </div>
    );
  }

  if (error && !memory) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="rounded-md bg-red-50 p-4 dark:bg-red-900/20">
            <h3 className="text-sm font-medium text-red-800 dark:text-red-200">Error</h3>
            <p className="mt-2 text-sm text-red-700 dark:text-red-300">{error}</p>
            <button
              onClick={() => router.push(`/capsules/${capsuleId}`)}
              className="mt-4 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Back to Capsule
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!memory) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <Link
              href={`/capsules/${capsuleId}`}
              className="text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              ← Back to Capsule
            </Link>
          </div>
          {capsule && (
            <Link
              href={`/capsules/${capsuleId}`}
              className="text-sm text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
            >
              View Capsule
            </Link>
          )}
        </div>

        <div className="rounded-lg bg-white shadow dark:bg-gray-800 p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center space-x-3">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200">
                {memory.memory_type}
              </span>
              {memory.created_by && (
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  by {memory.created_by.username}
                </span>
              )}
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-500">
              {formatDate(memory.created_at)}
            </span>
          </div>

          {memory.caption && (
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              {memory.caption}
            </h1>
          )}

          {memory.text_content && (
            <div className="prose dark:prose-invert max-w-none">
              <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                {memory.text_content}
              </p>
            </div>
          )}

          {memory.file && (
            <div className="mt-6">
              {memory.memory_type === 'IMAGE' && (
                <div className="relative h-auto w-full overflow-hidden rounded-lg">
                  <img
                    src={memory.file}
                    alt={memory.caption || 'Memory image'}
                    className="w-full object-contain max-h-[600px]"
                  />
                </div>
              )}
              {memory.memory_type === 'VIDEO' && (
                <div className="aspect-video w-full rounded-lg bg-black">
                  <video
                    src={memory.file}
                    controls
                    className="h-full w-full rounded-lg"
                  />
                </div>
              )}
              {memory.memory_type === 'AUDIO' && (
                <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-700">
                  <audio
                    src={memory.file}
                    controls
                    className="w-full"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MemoryDetailPage() {
  return (
    <ProtectedRoute>
      <MemoryDetailContent />
    </ProtectedRoute>
  );
}

