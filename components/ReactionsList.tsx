import { Reaction } from '@/lib/api';

interface ReactionsListProps {
    reactions: Reaction[];
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
}

export function ReactionsList({ reactions, currentPage, totalPages, onPageChange }: ReactionsListProps) {
    const formatDate = (dateString?: string) => {
        if (!dateString) return 'Just now';
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    if (reactions.length === 0) {
        return <p className="text-gray-500 dark:text-gray-400">No reactions yet. Be the first to react!</p>;
    }

    return (
        <div className="space-y-4">
            {reactions.map((reaction) => (
                <div key={reaction.id} className="border-b border-gray-100 dark:border-gray-700 pb-4 last:border-0 last:pb-0">
                    <div className="flex justify-between items-start">
                        <div className="flex items-center space-x-2">
                            <span className="font-medium text-gray-900 dark:text-white">
                                {reaction.user?.username || 'Unknown User'}
                            </span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                                • {formatDate(reaction.created_at)}
                            </span>
                        </div>
                    </div>
                    <p className="mt-1 text-gray-700 dark:text-gray-300 text-sm whitespace-pre-wrap">
                        {reaction.commented_text}
                    </p>
                </div>
            ))}

            {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4">
                    <button
                        onClick={() => onPageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="rounded-md bg-white px-3 py-1 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-600 dark:hover:bg-gray-700"
                    >
                        Previous
                    </button>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                        Page {currentPage} of {totalPages}
                    </span>
                    <button
                        onClick={() => onPageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="rounded-md bg-white px-3 py-1 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-600 dark:hover:bg-gray-700"
                    >
                        Next
                    </button>
                </div>
            )}
        </div>
    );
}
