'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getAllTasks, getUserVotes, submitVote, getVotingStatus } from '@/lib/actions';

const STORY_POINTS = [1, 2, 3, 5, 8, 13];

interface Task {
  id: string;
  title: string;
}

interface Vote {
  taskId: string;
  storyPoint: number;
}

interface VotingStatus {
  userCount: number;
  taskCount: number;
  voteCount: number;
  expectedVotes: number;
  isComplete: boolean;
}

export default function VotePage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [userVotes, setUserVotes] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [votingStatus, setVotingStatus] = useState<VotingStatus | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>('');
  const router = useRouter();

  const fetchData = useCallback(async (uid: string) => {
    try {
      const [tasksData, votesData, statusData] = await Promise.all([
        getAllTasks(),
        getUserVotes(uid),
        getVotingStatus(),
      ]);

      setTasks(tasksData);
      setVotingStatus(statusData);

      const votesMap: Record<string, number> = {};
      votesData.forEach((vote: Vote) => {
        votesMap[vote.taskId] = vote.storyPoint;
      });
      setUserVotes(votesMap);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const storedUserId = localStorage.getItem('userId');
    const storedUserName = localStorage.getItem('userName');

    if (!storedUserId) {
      router.push('/');
      return;
    }

    setUserId(storedUserId);
    setUserName(storedUserName || '');
    fetchData(storedUserId);
  }, [router, fetchData]);

  const handleVote = async (taskId: string, point: number) => {
    if (!userId) return;

    try {
      const result = await submitVote(userId, taskId, point);
      
      if ('error' in result) {
        alert(result.error);
        return;
      }

      setUserVotes(prev => ({ ...prev, [taskId]: point }));
      
      const statusData = await getVotingStatus();
      setVotingStatus(statusData);
    } catch (error) {
      console.error('Error submitting vote:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('userId');
    localStorage.removeItem('userName');
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
        <div className="text-xl text-gray-600 dark:text-gray-300">Yükleniyor...</div>
      </div>
    );
  }

  const votedCount = Object.keys(userVotes).length;
  const totalTasks = tasks.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <header className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                🎯 Sprint Poker
              </h1>
              <p className="text-gray-600 dark:text-gray-300 mt-1">
                Hoş geldin, <span className="font-semibold">{userName}</span>
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => router.push('/results')}
                disabled={!votingStatus?.isComplete}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
              >
                {votingStatus?.isComplete ? '📊 Sonuçları Gör' : '⏳ Admin Oylamayı Bitirene Kadar Bekleyin'}
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg transition-colors"
              >
                Çıkış
              </button>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
              <span>📋 Senin oyların: <strong>{votedCount}/{totalTasks}</strong></span>
              <span>👥 Toplam oylar: <strong>{votingStatus?.voteCount}/{votingStatus?.expectedVotes}</strong></span>
            </div>
          </div>
        </header>

        <div className="space-y-4">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                {task.title}
              </h3>
              
              <div className="flex flex-wrap gap-2">
                {STORY_POINTS.map((point) => {
                  const isSelected = userVotes[task.id] === point;
                  const hasVoted = task.id in userVotes;
                  
                  return (
                    <button
                      key={point}
                      onClick={() => handleVote(task.id, point)}
                      disabled={hasVoted}
                      className={`
                        w-12 h-12 rounded-lg font-bold text-lg transition-all
                        ${isSelected
                          ? 'bg-blue-600 text-white ring-2 ring-blue-400'
                          : hasVoted
                            ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-not-allowed'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-blue-900 hover:text-blue-600'
                        }
                      `}
                    >
                      {point}
                    </button>
                  );
                })}
              </div>

              {userVotes[task.id] && (
                <p className="mt-3 text-sm text-green-600 dark:text-green-400">
                  ✓ Oyun kaydedildi: {userVotes[task.id]} puan
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
