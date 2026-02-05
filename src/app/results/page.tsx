'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getResults, getVotingStatus } from '@/lib/actions';

interface TaskResult {
  id: string;
  title: string;
  voteCount: number;
  average: number | null;
  min: { point: number; users: { id: string; name: string }[] } | null;
  max: { point: number; users: { id: string; name: string }[] } | null;
}

export default function ResultsPage() {
  const [results, setResults] = useState<TaskResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [isComplete, setIsComplete] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const userId = localStorage.getItem('userId');
    if (!userId) {
      router.push('/');
      return;
    }

    const fetchResults = async () => {
      try {
        const [resultsData, statusData] = await Promise.all([
          getResults(),
          getVotingStatus(),
        ]);

        if (!statusData.isComplete) {
          router.push('/vote');
          return;
        }

        setIsComplete(statusData.isComplete);
        setResults(resultsData);
      } catch (error) {
        console.error('Error fetching results:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
        <div className="text-xl text-gray-600 dark:text-gray-300">Yükleniyor...</div>
      </div>
    );
  }

  if (!isComplete) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <header className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                📊 Oylama Sonuçları
              </h1>
              <p className="text-gray-600 dark:text-gray-300 mt-1">
                Tüm oylar tamamlandı!
              </p>
            </div>
            <button
              onClick={() => router.push('/vote')}
              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg transition-colors"
            >
              ← Geri Dön
            </button>
          </div>
        </header>

        <div className="space-y-4">
          {results.map((task) => (
            <div
              key={task.id}
              className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                {task.title}
              </h3>

              {task.voteCount > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="bg-blue-50 dark:bg-blue-900/30 rounded-lg p-4 text-center">
                    <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                      {task.average}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      Ortalama
                    </div>
                  </div>

                  <div className="bg-green-50 dark:bg-green-900/30 rounded-lg p-4 text-center">
                    <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                      {task.min?.point}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      En Düşük
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                      {task.min?.users.map((u) => u.name).join(', ')}
                    </div>
                  </div>

                  <div className="bg-orange-50 dark:bg-orange-900/30 rounded-lg p-4 text-center">
                    <div className="text-3xl font-bold text-orange-600 dark:text-orange-400">
                      {task.max?.point}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      En Yüksek
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                      {task.max?.users.map((u) => u.name).join(', ')}
                    </div>
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 text-center">
                    <div className="text-3xl font-bold text-gray-600 dark:text-gray-300">
                      {task.voteCount}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      Oy Sayısı
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-gray-500 dark:text-gray-400">
                  Bu task için oy verilmemiş.
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
