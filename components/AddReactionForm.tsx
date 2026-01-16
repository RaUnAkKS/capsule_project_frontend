'use client';

import { useState } from 'react';
import { reactionAPI } from '@/lib/api';

interface AddReactionFormProps {
    capsuleId: number;
    onReactionAdded: () => void;
}

export function AddReactionForm({ capsuleId, onReactionAdded }: AddReactionFormProps) {
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!comment.trim()) return;

        try {
            setSubmitting(true);
            setError(null);
            await reactionAPI.add(capsuleId, { commented_text: comment });
            setComment('');
            onReactionAdded();
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Failed to post reaction');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="mt-4">
            {error && (
                <div className="mb-2 text-sm text-red-600 dark:text-red-400">
                    {error}
                </div>
            )}
            <div>
                <label htmlFor="reaction" className="sr-only">
                    Add a reaction
                </label>
                <textarea
                    id="reaction"
                    name="reaction"
                    rows={3}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                    placeholder="Write your reaction..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    required
                />
            </div>
            <div className="mt-2 flex justify-end">
                <button
                    type="submit"
                    disabled={submitting || !comment.trim()}
                    className="inline-flex items-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-indigo-500 dark:hover:bg-indigo-600"
                >
                    {submitting ? 'Posting...' : 'Post Reaction'}
                </button>
            </div>
        </form>
    );
}
