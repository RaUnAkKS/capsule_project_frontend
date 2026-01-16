'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { recipientAPI, capsuleAPI, Capsule } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import Link from 'next/link';

function AddRecipientContent() {
  const params = useParams();
  const router = useRouter();
  const capsuleId = parseInt(params.id as string);

  const [capsule, setCapsule] = useState<Capsule | null>(null);
  const [formData, setFormData] = useState({
    user: '',
    role: 'VIEWER' as 'VIEWER' | 'CONTRIBUTOR',
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingCapsule, setLoadingCapsule] = useState(true);

  useEffect(() => {
    fetchCapsule();
  }, [capsuleId]);

  const fetchCapsule = async () => {
    try {
      const data = await capsuleAPI.detail(capsuleId);
      setCapsule(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to fetch capsule');
    } finally {
      setLoadingCapsule(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!formData.user.trim()) {
      setError('Username is required');
      return;
    }

    setLoading(true);

    try {
      await recipientAPI.add(capsuleId, {
        username: formData.user.trim(),
        role: formData.role,
      });
      router.push(`/capsules/${capsuleId}`);
    } catch (err: any) {
      const errorMessage = err.response?.data;
      if (typeof errorMessage === 'object') {
        const errors = Object.values(errorMessage).flat();
        setError(errors.join(', ') || 'Failed to add recipient');
      } else {
        setError(
          err.response?.data?.detail ||
          err.response?.data?.message ||
          err.message ||
          'Failed to add recipient. Please try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  if (loadingCapsule) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!capsule) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400">{error || 'Capsule not found'}</p>
          <Link href="/dashboard" className="mt-4 text-indigo-600 hover:text-indigo-500">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href={`/capsules/${capsuleId}`}
            className="text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
          >
            ← Back to Capsule
          </Link>
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Invite Recipient</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Invite someone to view or contribute to "{capsule.title}"
          </p>
        </div>

        <div className="rounded-lg bg-white shadow dark:bg-gray-800 p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="rounded-md bg-red-50 p-4 dark:bg-red-900/20">
                <div className="flex">
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800 dark:text-red-200">Error</h3>
                    <div className="mt-2 text-sm text-red-700 dark:text-red-300">
                      <p>{error}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="user" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Username <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="user"
                name="user"
                required
                value={formData.user}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
                placeholder="Enter username"
              />
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                The user will receive an invitation to access this capsule.
              </p>
            </div>

            <div>
              <label htmlFor="role" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Role <span className="text-red-500">*</span>
              </label>
              <select
                id="role"
                name="role"
                required
                value={formData.role}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
              >
                <option value="VIEWER">Viewer - Can only view the capsule</option>
                <option value="CONTRIBUTOR">Contributor - Can view and add memories</option>
              </select>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Viewers can only see the capsule content. Contributors can add memories to the capsule.
              </p>
            </div>

            <div className="flex justify-end space-x-4">
              <button
                type="button"
                onClick={() => router.back()}
                className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-indigo-500 dark:hover:bg-indigo-600"
              >
                {loading ? 'Sending Invite...' : 'Send Invitation'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function AddRecipientPage() {
  return (
    <ProtectedRoute>
      <AddRecipientContent />
    </ProtectedRoute>
  );
}
