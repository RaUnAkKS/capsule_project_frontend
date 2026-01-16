'use client';

import { useEffect, useState } from 'react';
import { capsuleAPI } from '@/lib/api';

interface CountdownTimerProps {
  capsuleId: number;
  unlockDate: string | null;
  unlockType: 'DATE' | 'EVENT';
  isUnlocked: boolean;
}

interface CountdownData {
  countdown_applicable: boolean;
  seconds_remaining: number;
  is_unlocked: boolean;
}

export function CountdownTimer({ capsuleId, unlockDate, unlockType, isUnlocked }: CountdownTimerProps) {
  const [countdown, setCountdown] = useState<CountdownData | null>(null);
  const [timeLeft, setTimeLeft] = useState<string>('');

  useEffect(() => {
    if (isUnlocked || unlockType === 'EVENT' || !unlockDate) {
      return;
    }

    const fetchCountdown = async () => {
      try {
        const data = await capsuleAPI.countdown(capsuleId);
        setCountdown(data);
      } catch (error) {
        console.error('Error fetching countdown:', error);
      }
    };

    fetchCountdown();
    const interval = setInterval(fetchCountdown, 60000); // Update every minute to reduce API calls

    return () => clearInterval(interval);
  }, [capsuleId, unlockDate, unlockType, isUnlocked]);

  useEffect(() => {
    if (!countdown || !countdown.countdown_applicable) {
      setTimeLeft('');
      return;
    }

    const updateTimer = () => {
      const seconds = countdown.seconds_remaining;
      if (seconds <= 0) {
        setTimeLeft('Unlocked!');
        return;
      }

      const days = Math.floor(seconds / 86400);
      const hours = Math.floor((seconds % 86400) / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;

      if (days > 0) {
        setTimeLeft(`${days}d ${hours}h ${minutes}m`);
      } else if (hours > 0) {
        setTimeLeft(`${hours}h ${minutes}m ${secs}s`);
      } else if (minutes > 0) {
        setTimeLeft(`${minutes}m ${secs}s`);
      } else {
        setTimeLeft(`${secs}s`);
      }
    };

    updateTimer();
    const interval = setInterval(() => {
      if (countdown.seconds_remaining > 0) {
        setCountdown((prev) => prev ? { ...prev, seconds_remaining: prev.seconds_remaining - 1 } : null);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [countdown]);

  if (isUnlocked) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
        Unlocked
      </span>
    );
  }

  if (unlockType === 'EVENT') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
        Event-based
      </span>
    );
  }

  if (!countdown || !countdown.countdown_applicable) {
    return (
      <span className="text-xs text-gray-500 dark:text-gray-400">
        No countdown
      </span>
    );
  }

  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
      {timeLeft || 'Calculating...'}
    </span>
  );
}
