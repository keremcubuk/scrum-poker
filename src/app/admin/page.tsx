'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  verifyAdminPassword,
  getAdminStats,
  createTask,
  deleteTask,
  deleteAllUsers,
  resetSprint,
  endVoting,
  startVoting,
} from '@/lib/actions';

interface User {
  id: string;
  name: string;
  createdAt: Date;
}

interface Task {
  id: string;
  title: string;
  createdAt: Date;
  _count: { votes: number };
}

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [voteCount, setVoteCount] = useState(0);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [isVotingComplete, setIsVotingComplete] = useState(false);
  const router = useRouter();

  const fetchData = async () => {
    try {
      const stats = await getAdminStats();
      setUsers(stats.users);
      setTasks(stats.tasks);
      setVoteCount(stats.voteCount);
      setIsVotingComplete(stats.isVotingComplete);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  useEffect(() => {
    const adminAuth = sessionStorage.getItem('adminAuth');
    if (adminAuth === 'true') {
      setIsAuthenticated(true);
      fetchData();
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const isValid = await verifyAdminPassword(password);
    if (isValid) {
      sessionStorage.setItem('adminAuth', 'true');
      setIsAuthenticated(true);
      fetchData();
    } else {
      setError('Yanlış şifre!');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('adminAuth');
    setIsAuthenticated(false);
    setPassword('');
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    setLoading(true);
    try {
      await createTask(newTaskTitle.trim());
      setNewTaskTitle('');
      await fetchData();
    } catch (error) {
      console.error('Error creating task:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTask = async (taskId: string, taskTitle: string) => {
    if (!confirm(`"${taskTitle}" task'ını silmek istediğinize emin misiniz?`)) return;

    setLoading(true);
    try {
      await deleteTask(taskId);
      await fetchData();
    } catch (error) {
      console.error('Error deleting task:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResetVotes = async () => {
    if (!confirm('Tüm oyları silmek istediğinize emin misiniz?')) return;

    setLoading(true);
    try {
      await resetSprint();
      await fetchData();
    } catch (error) {
      console.error('Error resetting votes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAllUsers = async () => {
    if (!confirm('Tüm kullanıcıları ve oyları silmek istediğinize emin misiniz?')) return;

    setLoading(true);
    try {
      await deleteAllUsers();
      await fetchData();
    } catch (error) {
      console.error('Error deleting users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEndVoting = async () => {
    if (!confirm('Oylamayı bitirmek istediğinize emin misiniz? Sonuçlar görünür olacak.')) return;

    setLoading(true);
    try {
      await endVoting();
      await fetchData();
    } catch (error) {
      console.error('Error ending voting:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartVoting = async () => {
    setLoading(true);
    try {
      await startVoting();
      await fetchData();
    } catch (error) {
      console.error('Error starting voting:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-900 dark:to-gray-800">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 w-full max-w-md mx-4">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              🔐 Admin Paneli
            </h1>
            <p className="text-gray-600 dark:text-gray-300">
              Giriş yapmak için şifreyi girin
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
              >
                Şifre
              </label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Admin şifresi"
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white transition-all"
                autoFocus
              />
              {error && (
                <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>
              )}
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200"
            >
              Giriş Yap
            </button>
          </form>

          <button
            onClick={() => router.push('/')}
            className="w-full mt-4 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white text-sm"
          >
            ← Ana sayfaya dön
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-900 dark:to-gray-800 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                🔐 Admin Paneli
              </h1>
              <p className="text-gray-600 dark:text-gray-300 mt-1">
                Task ve kullanıcı yönetimi
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => router.push('/vote')}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg transition-colors"
              >
                Oylamaya Git
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
              >
                Çıkış
              </button>
            </div>
          </div>

          {/* Voting Control */}
          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className={`w-3 h-3 rounded-full ${isVotingComplete ? 'bg-red-500' : 'bg-green-500'}`}></span>
                <span className="text-gray-700 dark:text-gray-300 font-medium">
                  {isVotingComplete ? 'Oylama Bitti' : 'Oylama Devam Ediyor'}
                </span>
              </div>
              {isVotingComplete ? (
                <div className="flex gap-2">
                  <button
                    onClick={handleStartVoting}
                    disabled={loading}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
                  >
                    🔄 Oylamayı Yeniden Başlat
                  </button>
                  <button
                    onClick={() => router.push('/results')}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                  >
                    📊 Sonuçları Gör
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleEndVoting}
                  disabled={loading || voteCount === 0}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
                >
                  ⏹️ Oylamayı Bitir
                </button>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{tasks.length}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Task</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{users.length}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Kullanıcı</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{voteCount}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Oy</div>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Tasks Section */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              📋 Task Yönetimi
            </h2>

            {/* Add Task Form */}
            <form onSubmit={handleCreateTask} className="flex gap-2 mb-4">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Yeni task başlığı..."
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !newTaskTitle.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
              >
                Ekle
              </button>
            </form>

            {/* Task List */}
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {tasks.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-4">
                  Henüz task yok
                </p>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                  >
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">
                        {task.title}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        {task._count.votes} oy
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteTask(task.id, task.title)}
                      disabled={loading}
                      className="p-2 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                    >
                      🗑️
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Users Section */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              👥 Kullanıcılar
            </h2>

            {/* User List */}
            <div className="space-y-2 max-h-72 overflow-y-auto mb-4">
              {users.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-4">
                  Henüz kullanıcı yok
                </p>
              ) : (
                users.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                  >
                    <span className="font-medium text-gray-900 dark:text-white">
                      {user.name}
                    </span>
                  </div>
                ))
              )}
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={handleResetVotes}
                disabled={loading || voteCount === 0}
                className="w-full px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
              >
                🔄 Oyları Sıfırla
              </button>
              <button
                onClick={handleDeleteAllUsers}
                disabled={loading || users.length === 0}
                className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
              >
                🗑️ Tüm Kullanıcıları Sil
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
