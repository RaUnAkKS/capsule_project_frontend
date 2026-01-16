'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { capsuleAPI, CapsuleCreate } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';

function CreateCapsuleContent() {
  const router = useRouter();
  const [formData, setFormData] = useState<CapsuleCreate>({
    title: '',
    description: '',
    theme: '',
    unlock_type: 'DATE',
    unlock_date: '',
    privacy_level: 'PRIVATE',
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'unlock_date' && value ? value : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!formData.title.trim()) {
      setError('Title is required');
      return;
    }

    if (!formData.theme.trim()) {
      setError('Theme is required');
      return;
    }

    if (formData.unlock_type === 'DATE' && !formData.unlock_date) {
      setError('Unlock date is required for DATE unlock type');
      return;
    }

    setLoading(true);

    try {
      const payload: CapsuleCreate = {
        title: formData.title,
        description: formData.description || '',
        theme: formData.theme,
        unlock_type: formData.unlock_type,
        privacy_level: formData.privacy_level,
        unlock_date: formData.unlock_type === 'DATE' ? formData.unlock_date : null,
      };

      await capsuleAPI.create(payload);
      router.push('/dashboard');
    } catch (err: any) {
      const errorMessage = err.response?.data;
      if (typeof errorMessage === 'object') {
        const errors = Object.values(errorMessage).flat();
        setError(errors.join(', ') || 'Failed to create capsule');
      } else {
        setError(
          err.response?.data?.detail ||
          err.response?.data?.message ||
          err.message ||
          'Failed to create capsule. Please try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Create New Capsule</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Create a new time capsule to preserve your memories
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
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="title"
                name="title"
                required
                value={formData.title}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
                placeholder="Enter capsule title"
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows={4}
                value={formData.description}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
                placeholder="Describe your capsule..."
              />
            </div>

            <div>
              <label htmlFor="theme" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Theme <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="theme"
                name="theme"
                required
                value={formData.theme}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
                placeholder="e.g., Graduation, Wedding, Birthday"
              />
            </div>

            <div>
              <label htmlFor="unlock_type" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Unlock Type <span className="text-red-500">*</span>
              </label>
              <select
                id="unlock_type"
                name="unlock_type"
                required
                value={formData.unlock_type}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
              >
                <option value="DATE">Date-based (Unlocks on a specific date)</option>
                <option value="EVENT">Event-based (Unlocks manually when event occurs)</option>
              </select>
            </div>

            {formData.unlock_type === 'DATE' && (
              <div>
                <label htmlFor="unlock_date" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Unlock Date & Time <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  id="unlock_date"
                  name="unlock_date"
                  required={formData.unlock_type === 'DATE'}
                  value={formData.unlock_date || ''}
                  onChange={handleChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
                />
              </div>
            )}

            <div>
              <label htmlFor="privacy_level" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Privacy Level <span className="text-red-500">*</span>
              </label>
              <select
                id="privacy_level"
                name="privacy_level"
                required
                value={formData.privacy_level}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
              >
                <option value="PRIVATE">Private</option>
                <option value="SHARED">Shared</option>
                <option value="PUBLIC">Public</option>
              </select>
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
                {loading ? 'Creating...' : 'Create Capsule'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function CreateCapsulePage() {
  return (
    <ProtectedRoute>
      <CreateCapsuleContent />
    </ProtectedRoute>
  );
}
