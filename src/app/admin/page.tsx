'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  verifyAdminPassword,
  getAdminStats,
  createTask,
  deleteTask,
  deleteAllTasks,
  deleteUser,
  deleteAllUsers,
  resetSprint,
  getUserVoteDetails,
  setCurrentSprintNumber,
  startTimedVoting,
  activateSprintByNumber,
  getSprints,
  manualArchiveAndCreateNextSprint,
  endVoting,
  startVoting,
} from '@/lib/actions';

interface User {
  id: string;
  name: string;
  createdAt: Date;
}

interface UserProgress {
  userId: string;
  votedCount: number;
  totalTasks: number;
  isComplete: boolean;
}

interface UserVoteDetails {
  user: { id: string; name: string } | null;
  totalTasks: number;
  votedCount: number;
  votes: { taskId: string; taskTitle: string; taskLink: string | null; storyPoint: number }[];
}

interface Task {
  id: string;
  title: string;
  link?: string | null;
  createdAt: Date;
  _count: { votes: number };
}

interface Sprint {
  id: string;
  number: number;
  isArchived: boolean;
  archivedAt: Date | null;
  createdAt: Date;
}

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [voteCount, setVoteCount] = useState(0);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskLink, setNewTaskLink] = useState('');
  const [loading, setLoading] = useState(false);
  const [isVotingComplete, setIsVotingComplete] = useState(false);
  const [votingUpdatedAt, setVotingUpdatedAt] = useState<string | null>(null);
  const [userProgress, setUserProgress] = useState<UserProgress[]>([]);
  const [activeSprintNumber, setActiveSprintNumber] = useState<number | null>(null);
  const [resultsSprintNumber, setResultsSprintNumber] = useState<number | null>(null);
  const [votingEndsAt, setVotingEndsAt] = useState<string | null>(null);
  const [durationMinutes, setDurationMinutes] = useState('15');
  const [manualSprintNumber, setManualSprintNumber] = useState('');
  const [activateSprintNumber, setActivateSprintNumber] = useState('');
  const [nextSprintNumber, setNextSprintNumber] = useState('');
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedUserDetails, setSelectedUserDetails] = useState<UserVoteDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const router = useRouter();

  const fetchData = async () => {
    try {
      const [stats, sprintList] = await Promise.all([getAdminStats(), getSprints()]);
      setUsers(stats.users);
      setTasks(stats.tasks);
      setVoteCount(stats.voteCount);
      setIsVotingComplete(stats.isVotingComplete);
      setVotingUpdatedAt(stats.votingUpdatedAt ? new Date(stats.votingUpdatedAt).toLocaleString('tr-TR') : null);
      setUserProgress(stats.userProgress ?? []);
      setActiveSprintNumber(stats.activeSprintNumber ?? null);
      setResultsSprintNumber(stats.resultsSprintNumber ?? null);
      setVotingEndsAt(stats.votingEndsAt ? new Date(stats.votingEndsAt).toLocaleString('tr-TR') : null);
      setSprints(sprintList);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleManualArchive = async () => {
    if (!confirm('Aktif sprint arşivlenecek ve yeni sprint oluşturulacak. Devam edilsin mi?')) return;

    const n = nextSprintNumber.trim() ? Number(nextSprintNumber) : undefined;
    if (n !== undefined && (!Number.isFinite(n) || n <= 0)) return;

    setLoading(true);
    try {
      await manualArchiveAndCreateNextSprint(n);
      setNextSprintNumber('');
      await fetchData();
    } catch (error) {
      console.error('Error archiving sprint:', error);
    } finally {
      setLoading(false);
    }
  };

  const progressByUserId = new Map(userProgress.map((p) => [p.userId, p] as const));

  const openUserDetails = async (userId: string) => {
    setSelectedUserId(userId);
    setSelectedUserDetails(null);
    setDetailsLoading(true);

    try {
      const details = await getUserVoteDetails(userId);
      setSelectedUserDetails(details);
    } catch (error) {
      console.error('Error fetching user vote details:', error);
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeUserDetails = () => {
    setSelectedUserId(null);
    setSelectedUserDetails(null);
    setDetailsLoading(false);
  };

  const handleDeleteAllTasks = async () => {
    if (!confirm('Tüm taskları ve oyları silmek istediğinize emin misiniz?')) return;

    setLoading(true);
    try {
      await deleteAllTasks();
      await fetchData();
    } catch (error) {
      console.error('Error deleting all tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSetSprintNumber = async () => {
    const n = Number(manualSprintNumber);
    if (!Number.isFinite(n) || n <= 0) return;

    setLoading(true);
    try {
      const res = await setCurrentSprintNumber(n);
      if ('error' in res) {
        alert(res.error);
      }
      setManualSprintNumber('');
      await fetchData();
    } catch (error) {
      console.error('Error setting sprint number:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartTimedVoting = async () => {
    const minutes = Number(durationMinutes);
    if (!Number.isFinite(minutes) || minutes <= 0) return;

    setLoading(true);
    try {
      await startTimedVoting(minutes);
      await fetchData();
    } catch (error) {
      console.error('Error starting timed voting:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleActivateSprint = async () => {
    const n = Number(activateSprintNumber);
    if (!Number.isFinite(n) || n <= 0) return;

    setLoading(true);
    try {
      const res = await activateSprintByNumber(n);
      if ('error' in res) {
        alert(res.error);
      }
      setActivateSprintNumber('');
      await fetchData();
    } catch (error) {
      console.error('Error activating sprint:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleActivateSprintFromList = async (sprintNumber: number) => {
    setLoading(true);
    try {
      const res = await activateSprintByNumber(sprintNumber);
      if ('error' in res) {
        alert(res.error);
      }
      await fetchData();
    } catch (error) {
      console.error('Error activating sprint:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`"${userName}" kullanıcısını silmek istediğinize emin misiniz? (Oyları da silinecek)`)) return;

    setLoading(true);
    try {
      await deleteUser(userId);
      await fetchData();
    } catch (error) {
      console.error('Error deleting user:', error);
    } finally {
      setLoading(false);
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
      await createTask(newTaskTitle.trim(), newTaskLink.trim() || undefined);
      setNewTaskTitle('');
      setNewTaskLink('');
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
            <div className="flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className={`w-3 h-3 rounded-full ${isVotingComplete ? 'bg-red-500' : 'bg-green-500'}`}></span>
                <span className="text-gray-700 dark:text-gray-300 font-medium">
                  {isVotingComplete ? 'Oylama Bitti' : 'Oylama Devam Ediyor'}
                </span>
                {isVotingComplete && votingUpdatedAt && (
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    ({votingUpdatedAt})
                  </span>
                )}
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

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                  <div className="text-xs text-gray-600 dark:text-gray-300">Aktif Sprint</div>
                  <div className="font-semibold text-gray-900 dark:text-white">{activeSprintNumber ?? '-'}</div>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                  <div className="text-xs text-gray-600 dark:text-gray-300">Sonuç Sprint</div>
                  <div className="font-semibold text-gray-900 dark:text-white">{resultsSprintNumber ?? '-'}</div>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                  <div className="text-xs text-gray-600 dark:text-gray-300">Süre Bitişi</div>
                  <div className="font-semibold text-gray-900 dark:text-white">{votingEndsAt ?? '-'}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700">
                  <div className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Sprint Numarası</div>
                  <div className="flex gap-2">
                    <input
                      value={manualSprintNumber}
                      onChange={(e) => setManualSprintNumber(e.target.value)}
                      placeholder="örn 112"
                      className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                      disabled={loading}
                    />
                    <button
                      onClick={handleSetSprintNumber}
                      disabled={loading || !manualSprintNumber.trim()}
                      className="px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg"
                    >
                      Set
                    </button>
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700">
                  <div className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Süre (dk)</div>
                  <div className="flex gap-2">
                    <input
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                      placeholder="15"
                      className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                      disabled={loading}
                    />
                    <button
                      onClick={handleStartTimedVoting}
                      disabled={loading || !durationMinutes.trim()}
                      className="px-3 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-lg"
                    >
                      Başlat
                    </button>
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700">
                  <div className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Sprint Aktifleştir</div>
                  <div className="flex gap-2">
                    <input
                      value={activateSprintNumber}
                      onChange={(e) => setActivateSprintNumber(e.target.value)}
                      placeholder="örn 112"
                      className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                      disabled={loading}
                    />
                    <button
                      onClick={handleActivateSprint}
                      disabled={loading || !activateSprintNumber.trim()}
                      className="px-3 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white rounded-lg"
                    >
                      Aktif
                    </button>
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700">
                  <div className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Manuel Arşivle</div>
                  <div className="flex gap-2">
                    <input
                      value={nextSprintNumber}
                      onChange={(e) => setNextSprintNumber(e.target.value)}
                      placeholder="Sonraki sprint (opsiyonel)"
                      className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
                      disabled={loading}
                    />
                    <button
                      onClick={handleManualArchive}
                      disabled={loading}
                      className="px-3 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white rounded-lg"
                    >
                      Arşivle
                    </button>
                  </div>
                </div>
              </div>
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
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                📋 Task Yönetimi
              </h2>
              <div className="text-sm text-gray-600 dark:text-gray-300">
                Aktif Sprint: <span className="font-semibold">{activeSprintNumber ?? '-'}</span>
              </div>
            </div>

            {/* Add Task Form */}
            <form onSubmit={handleCreateTask} className="space-y-2 mb-4">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Yeni task başlığı..."
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                disabled={loading}
              />
              <div className="flex gap-2">
                <input
                  type="url"
                  value={newTaskLink}
                  onChange={(e) => setNewTaskLink(e.target.value)}
                  placeholder="Link (opsiyonel)"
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
              </div>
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
                      {task.link && (
                        <a
                          href={task.link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm text-blue-600 dark:text-blue-400 underline break-all"
                        >
                          {task.link}
                        </a>
                      )}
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

            <div className="space-y-2 pt-4 border-t border-gray-200 dark:border-gray-700 mt-4">
              <button
                onClick={handleDeleteAllTasks}
                disabled={loading || tasks.length === 0}
                className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
              >
                🗑️ Tüm Taskları Sil
              </button>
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
                    <div className="min-w-0">
                      <button
                        onClick={() => openUserDetails(user.id)}
                        className="font-medium text-left text-blue-700 dark:text-blue-300 underline"
                      >
                        {user.name}
                      </button>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {(() => {
                          const p = progressByUserId.get(user.id);
                          const votedCount = p?.votedCount ?? 0;
                          const totalTasks = p?.totalTasks ?? tasks.length;
                          return `${votedCount}/${totalTasks}`;
                        })()}
                        {progressByUserId.get(user.id)?.isComplete ? ' (tamamladı)' : ''}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteUser(user.id, user.name)}
                      disabled={loading}
                      className="p-2 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                    >
                      🗑️
                    </button>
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

          {/* Archived Sprints */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 lg:col-span-2">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              🗂️ Arşiv Sprintler
            </h2>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {sprints.filter((s) => s.isArchived).length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-center py-4">
                  Henüz arşiv sprint yok
                </p>
              ) : (
                sprints
                  .filter((s) => s.isArchived)
                  .map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                    >
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white">
                          Sprint {s.number}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {s.archivedAt ? new Date(s.archivedAt).toLocaleString('tr-TR') : ''}
                        </div>
                      </div>
                      <button
                        onClick={() => handleActivateSprintFromList(s.number)}
                        disabled={loading}
                        className="px-3 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
                      >
                        Aktif Et
                      </button>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      </div>

      {selectedUserId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={closeUserDetails}>
          <div className="w-full max-w-2xl bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {selectedUserDetails?.user?.name ?? 'Kullanıcı'}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                  {detailsLoading
                    ? 'Yükleniyor...'
                    : `${selectedUserDetails?.votedCount ?? 0}/${selectedUserDetails?.totalTasks ?? 0} task için oy verdi`}
                </p>
              </div>
              <button
                onClick={closeUserDetails}
                className="px-3 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg transition-colors"
              >
                Kapat
              </button>
            </div>

            <div className="mt-4">
              {detailsLoading ? (
                <div className="text-gray-600 dark:text-gray-300">Yükleniyor...</div>
              ) : (
                <div className="space-y-2 max-h-[60vh] overflow-y-auto">
                  {selectedUserDetails?.votes.length ? (
                    selectedUserDetails.votes.map((v) => (
                      <div
                        key={`${v.taskId}`}
                        className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                      >
                        <div className="min-w-0">
                          {v.taskLink ? (
                            <a
                              href={v.taskLink}
                              target="_blank"
                              rel="noreferrer"
                              className="font-medium text-blue-700 dark:text-blue-300 underline break-words"
                            >
                              {v.taskTitle}
                            </a>
                          ) : (
                            <div className="font-medium text-gray-900 dark:text-white break-words">
                              {v.taskTitle}
                            </div>
                          )}
                        </div>
                        <div className="ml-4 flex-shrink-0 font-bold text-gray-900 dark:text-white">
                          {v.storyPoint}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-gray-600 dark:text-gray-300">
                      Henüz oy yok.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
