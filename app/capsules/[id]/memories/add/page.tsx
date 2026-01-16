'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { memoryAPI, capsuleAPI, Capsule } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import Link from 'next/link';

function AddMemoryContent() {
  const params = useParams();
  const router = useRouter();
  const capsuleId = parseInt(params.id as string);

  const [capsule, setCapsule] = useState<Capsule | null>(null);
  const [formData, setFormData] = useState({
    memory_type: 'TEXT' as 'TEXT' | 'IMAGE' | 'VIDEO' | 'AUDIO',
    text_content: '',
    caption: '',
  });
  const [file, setFile] = useState<File | null>(null);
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (formData.memory_type === 'TEXT' && !formData.text_content.trim()) {
      setError('Text content is required for TEXT memory type');
      return;
    }

    if (formData.memory_type !== 'TEXT' && formData.text_content.trim()) {
      setError('Text content should be empty for media memory types');
      return;
    }

    setLoading(true);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('memory_type', formData.memory_type);
      if (formData.caption) {
        formDataToSend.append('caption', formData.caption);
      }

      if (formData.memory_type === 'TEXT') {
        formDataToSend.append('text_content', formData.text_content);
      } else if (file) {
        formDataToSend.append('file', file);
      }

      await memoryAPI.create(capsuleId, formDataToSend);
      router.push(`/capsules/${capsuleId}`);
    } catch (err: any) {
      const errorMessage = err.response?.data;
      if (typeof errorMessage === 'object') {
        const errors = Object.values(errorMessage).flat();
        setError(errors.join(', ') || 'Failed to add memory');
      } else {
        setError(
          err.response?.data?.detail ||
          err.response?.data?.message ||
          err.message ||
          'Failed to add memory. Please try again.'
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
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Add Memory</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Add a memory to "{capsule.title}"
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
              <label htmlFor="memory_type" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Memory Type <span className="text-red-500">*</span>
              </label>
              <select
                id="memory_type"
                name="memory_type"
                required
                value={formData.memory_type}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
              >
                <option value="TEXT">Text</option>
                <option value="IMAGE">Image</option>
                <option value="VIDEO">Video</option>
                <option value="AUDIO">Audio</option>
              </select>
            </div>

            {formData.memory_type === 'TEXT' && (
              <div>
                <label htmlFor="text_content" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Text Content <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="text_content"
                  name="text_content"
                  rows={6}
                  required={formData.memory_type === 'TEXT'}
                  value={formData.text_content}
                  onChange={handleChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
                  placeholder="Write your memory here..."
                />
              </div>
            )}

            {formData.memory_type !== 'TEXT' && (
              <div>
                <label htmlFor="file" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Upload File <span className="text-red-500">*</span>
                </label>
                <input
                  type="file"
                  id="file"
                  name="file"
                  required
                  accept={
                    formData.memory_type === 'IMAGE' ? 'image/*' :
                      formData.memory_type === 'VIDEO' ? 'video/*' :
                        formData.memory_type === 'AUDIO' ? 'audio/*' : '*/*'
                  }
                  onChange={handleFileChange}
                  className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 dark:text-gray-400 dark:file:bg-gray-700 dark:file:text-gray-300"
                />
              </div>
            )}

            <div>
              <label htmlFor="caption" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Caption
              </label>
              <input
                type="text"
                id="caption"
                name="caption"
                value={formData.caption}
                onChange={handleChange}
                maxLength={100}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
                placeholder="Add a caption (optional)"
              />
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
                {loading ? 'Adding...' : 'Add Memory'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function AddMemoryPage() {
  return (
    <ProtectedRoute>
      <AddMemoryContent />
    </ProtectedRoute>
  );
}
