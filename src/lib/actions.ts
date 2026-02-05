'use server';

import { prisma } from './prisma';

async function ensureSprintStatus() {
  const sprintStatus = await prisma.sprintStatus.upsert({
    where: { id: 'current' },
    update: {},
    create: { id: 'current' },
  });

  let activeSprintId = sprintStatus.activeSprintId;

  if (!activeSprintId) {
    const latestSprint = await prisma.sprint.findFirst({
      orderBy: { number: 'desc' },
    });

    const sprint = latestSprint
      ? latestSprint
      : await prisma.sprint.create({
          data: { number: 1 },
        });

    await prisma.sprintStatus.update({
      where: { id: 'current' },
      data: { activeSprintId: sprint.id },
    });
    activeSprintId = sprint.id;

    await prisma.task.updateMany({
      where: { sprintId: null },
      data: { sprintId: activeSprintId },
    });
  }

  return prisma.sprintStatus.findUnique({ where: { id: 'current' } });
}

async function getActiveSprintId() {
  const status = await ensureSprintStatus();
  return status?.activeSprintId ?? null;
}

async function autoArchiveIfExpired() {
  const status = await ensureSprintStatus();
  if (!status?.votingEndsAt || status.isVotingComplete) return;

  if (new Date() < status.votingEndsAt) return;

  await archiveCurrentSprint();
}

async function createNextSprintNumber(manualNextSprintNumber?: number) {
  if (manualNextSprintNumber !== undefined) {
    const existing = await prisma.sprint.findUnique({
      where: { number: manualNextSprintNumber },
    });
    if (existing) {
      throw new Error(`Sprint ${manualNextSprintNumber} zaten var.`);
    }
    return manualNextSprintNumber;
  }

  const latest = await prisma.sprint.findFirst({ orderBy: { number: 'desc' } });
  return (latest?.number ?? 0) + 1;
}

async function archiveCurrentSprint(manualNextSprintNumber?: number) {
  const status = await ensureSprintStatus();
  const activeSprintId = status?.activeSprintId;
  if (!activeSprintId) return;

  await prisma.sprint.update({
    where: { id: activeSprintId },
    data: { isArchived: true, archivedAt: new Date() },
  });

  const nextNumber = await createNextSprintNumber(manualNextSprintNumber);
  const nextSprint = await prisma.sprint.create({
    data: { number: nextNumber },
  });

  await prisma.sprintStatus.update({
    where: { id: 'current' },
    data: {
      isVotingComplete: true,
      votingEndsAt: null,
      resultsSprintId: activeSprintId,
      activeSprintId: nextSprint.id,
    },
  });
}

export async function setCurrentSprintNumber(sprintNumber: number) {
  const status = await ensureSprintStatus();
  if (!status?.activeSprintId) return { success: false };

  const existing = await prisma.sprint.findUnique({ where: { number: sprintNumber } });
  if (existing && existing.id !== status.activeSprintId) {
    return { success: false, error: `Sprint ${sprintNumber} zaten var.` };
  }

  await prisma.sprint.update({
    where: { id: status.activeSprintId },
    data: { number: sprintNumber },
  });

  return { success: true };
}

export async function createUser(name: string) {
  const normalized = name.trim().toLocaleUpperCase('tr-TR');

  const existingUsers = await prisma.user.findMany({
    select: { id: true, name: true, nameNormalized: true, createdAt: true },
  });

  const existing = existingUsers.find((u) => {
    const uNorm = (u.nameNormalized ?? u.name.trim()).toLocaleUpperCase('tr-TR');
    return uNorm === normalized;
  });

  if (existing) {
    if (!existing.nameNormalized) {
      await prisma.user.update({
        where: { id: existing.id },
        data: { nameNormalized: normalized },
      });
    }

    return existing;
  }

  return prisma.user.create({
    data: { name: name.trim(), nameNormalized: normalized },
  });
}

export async function getUser(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
  });
}

export async function getAllUsers() {
  return prisma.user.findMany({
    orderBy: { createdAt: 'asc' },
  });
}

export async function getAllTasks() {
  await autoArchiveIfExpired();
  const activeSprintId = await getActiveSprintId();
  return prisma.task.findMany({
    where: { sprintId: activeSprintId },
    orderBy: { createdAt: 'asc' },
  });
}

export async function getUserVotes(userId: string) {
  await autoArchiveIfExpired();
  const activeSprintId = await getActiveSprintId();
  return prisma.vote.findMany({
    where: { userId, task: { sprintId: activeSprintId } },
  });
}

export async function submitVote(userId: string, taskId: string, storyPoint: number) {
  await autoArchiveIfExpired();

  const status = await ensureSprintStatus();
  if (status?.isVotingComplete) {
    return { error: 'Oylama kapalı.' };
  }
  if (status?.votingEndsAt && new Date() >= status.votingEndsAt) {
    return { error: 'Süre doldu, oylama kapandı.' };
  }

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { id: true, sprintId: true },
  });
  if (!task || !status?.activeSprintId || task.sprintId !== status.activeSprintId) {
    return { error: 'Bu task aktif sprintte değil.' };
  }

  const existingVote = await prisma.vote.findUnique({
    where: {
      userId_taskId: { userId, taskId },
    },
  });

  if (existingVote) {
    const updatedVote = await prisma.vote.update({
      where: {
        id: existingVote.id,
      },
      data: {
        storyPoint,
      },
    });
    return { success: true, vote: updatedVote };
  }

  const vote = await prisma.vote.create({
    data: {
      userId,
      taskId,
      storyPoint,
    },
  });

  return { success: true, vote };
}

export async function getVotingStatus() {
  await autoArchiveIfExpired();
  const activeSprintId = await getActiveSprintId();

  const [users, tasks, votes, sprintStatus, activeSprint] = await Promise.all([
    prisma.user.count(),
    prisma.task.count({ where: { sprintId: activeSprintId } }),
    prisma.vote.count({ where: { task: { sprintId: activeSprintId } } }),
    prisma.sprintStatus.findUnique({ where: { id: 'current' } }),
    activeSprintId ? prisma.sprint.findUnique({ where: { id: activeSprintId } }) : Promise.resolve(null),
  ]);

  const expectedVotes = users * tasks;
  const isComplete = sprintStatus?.isVotingComplete ?? false;

  return {
    userCount: users,
    taskCount: tasks,
    voteCount: votes,
    expectedVotes,
    isComplete,
    votingEndsAt: sprintStatus?.votingEndsAt ?? null,
    activeSprintNumber: activeSprint?.number ?? null,
  };
}

export async function getResults() {
  await autoArchiveIfExpired();
  const status = await ensureSprintStatus();
  const sprintId = status?.resultsSprintId ?? status?.activeSprintId ?? null;

  const tasks = await prisma.task.findMany({
    where: { sprintId },
    include: {
      votes: {
        include: {
          user: true,
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  return tasks.map((task: typeof tasks[number]) => {
    const votes = task.votes;
    const voteCount = votes.length;

    if (voteCount === 0) {
      return {
        id: task.id,
        title: task.title,
        voteCount: 0,
        average: null,
        min: null,
        max: null,
      };
    }

    const points = votes.map((v: { storyPoint: number }) => v.storyPoint);
    const average = Math.round((points.reduce((a: number, b: number) => a + b, 0) / voteCount) * 10) / 10;
    
    const minPoint = Math.min(...points);
    const maxPoint = Math.max(...points);

    const minVotes = votes.filter((v: { storyPoint: number }) => v.storyPoint === minPoint);
    const maxVotes = votes.filter((v: { storyPoint: number }) => v.storyPoint === maxPoint);

    return {
      id: task.id,
      title: task.title,
      voteCount,
      average,
      min: {
        point: minPoint,
        users: minVotes.map((v) => ({ id: v.user.id, name: v.user.name })),
      },
      max: {
        point: maxPoint,
        users: maxVotes.map((v) => ({ id: v.user.id, name: v.user.name })),
      },
    };
  });
}

export async function getVotersSummary() {
  await autoArchiveIfExpired();
  const activeSprintId = await getActiveSprintId();

  const [users, totalTasks, votes] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.task.count({ where: { sprintId: activeSprintId } }),
    prisma.vote.findMany({
      where: { task: { sprintId: activeSprintId } },
      select: { userId: true },
    }),
  ]);

  const voteCountByUserId = new Map<string, number>();
  votes.forEach((v) => voteCountByUserId.set(v.userId, (voteCountByUserId.get(v.userId) ?? 0) + 1));

  const voters = users.map((u) => {
    const votedCount = voteCountByUserId.get(u.id) ?? 0;
    const isComplete = totalTasks > 0 && votedCount >= totalTasks;
    return { id: u.id, name: u.name, votedCount, totalTasks, isComplete };
  });

  return { totalTasks, voters };
}

export async function getUserVoteDetails(userId: string) {
  const [user, totalTasks, votes] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.task.count({ where: { sprintId: await getActiveSprintId() } }),
    prisma.vote.findMany({
      where: { userId, task: { sprintId: await getActiveSprintId() } },
      include: {
        task: {
          select: { id: true, title: true, link: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  if (!user) {
    return { user: null, totalTasks, votedCount: 0, votes: [] };
  }

  return {
    user: { id: user.id, name: user.name },
    totalTasks,
    votedCount: votes.length,
    votes: votes.map((v) => ({
      taskId: v.taskId,
      taskTitle: v.task.title,
      taskLink: v.task.link,
      storyPoint: v.storyPoint,
    })),
  };
}

export async function resetSprint() {
  await autoArchiveIfExpired();
  const activeSprintId = await getActiveSprintId();
  if (activeSprintId) {
    await prisma.vote.deleteMany({ where: { task: { sprintId: activeSprintId } } });
  }
  await prisma.sprintStatus.upsert({
    where: { id: 'current' },
    update: { isVotingComplete: false, votingEndsAt: null },
    create: { id: 'current', isVotingComplete: false },
  });
  return { success: true };
}

// Admin Actions
const ADMIN_PASSWORD = '12345';

export async function verifyAdminPassword(password: string) {
  return password === ADMIN_PASSWORD;
}

export async function createTask(title: string, link?: string) {
  await autoArchiveIfExpired();
  const activeSprintId = await getActiveSprintId();
  return prisma.task.create({
    data: {
      title,
      link: link?.trim() ? link.trim() : null,
      sprintId: activeSprintId,
    },
  });
}

export async function deleteTask(taskId: string) {
  await prisma.vote.deleteMany({
    where: { taskId },
  });
  await prisma.task.delete({
    where: { id: taskId },
  });
  return { success: true };
}

export async function deleteAllTasks() {
  await autoArchiveIfExpired();
  const activeSprintId = await getActiveSprintId();
  if (activeSprintId) {
    await prisma.vote.deleteMany({ where: { task: { sprintId: activeSprintId } } });
    await prisma.task.deleteMany({ where: { sprintId: activeSprintId } });
  }
  return { success: true };
}

export async function deleteAllUsers() {
  await prisma.vote.deleteMany();
  await prisma.user.deleteMany();
  return { success: true };
}

export async function deleteUser(userId: string) {
  await prisma.vote.deleteMany({
    where: { userId },
  });

  await prisma.user.delete({
    where: { id: userId },
  });

  return { success: true };
}

export async function getAdminStats() {
  await autoArchiveIfExpired();
  const activeSprintId = await getActiveSprintId();

  const sprintStatus = await prisma.sprintStatus.findUnique({ where: { id: 'current' } });

  const [users, tasks, votes, activeSprint, resultsSprint, sprintVotes] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.task.findMany({
      orderBy: { createdAt: 'asc' },
      include: { _count: { select: { votes: true } } },
      where: { sprintId: activeSprintId },
    }),
    prisma.vote.count({ where: { task: { sprintId: activeSprintId } } }),
    activeSprintId ? prisma.sprint.findUnique({ where: { id: activeSprintId } }) : Promise.resolve(null),
    sprintStatus?.resultsSprintId
      ? prisma.sprint.findUnique({ where: { id: sprintStatus.resultsSprintId } })
      : Promise.resolve(null),
    prisma.vote.findMany({
      where: { task: { sprintId: activeSprintId } },
      select: { userId: true },
    }),
  ]);

  const totalTasks = tasks.length;
  const voteCountByUserId = new Map<string, number>();
  sprintVotes.forEach((v) => voteCountByUserId.set(v.userId, (voteCountByUserId.get(v.userId) ?? 0) + 1));

  const userProgress = users.map((u) => {
    const votedCount = voteCountByUserId.get(u.id) ?? 0;
    const isComplete = totalTasks > 0 && votedCount >= totalTasks;
    return { userId: u.id, votedCount, totalTasks, isComplete };
  });

  return { 
    users, 
    tasks, 
    voteCount: votes,
    isVotingComplete: sprintStatus?.isVotingComplete ?? false,
    votingUpdatedAt: sprintStatus?.updatedAt ?? null,
    userProgress,
    votingEndsAt: sprintStatus?.votingEndsAt ?? null,
    activeSprintId: sprintStatus?.activeSprintId ?? null,
    resultsSprintId: sprintStatus?.resultsSprintId ?? null,
    activeSprintNumber: activeSprint?.number ?? null,
    resultsSprintNumber: resultsSprint?.number ?? null,
  };
}

export async function startTimedVoting(durationMinutes: number) {
  const status = await ensureSprintStatus();
  if (!status?.activeSprintId) return { success: false };

  const endsAt = new Date(Date.now() + durationMinutes * 60_000);

  await prisma.sprint.update({
    where: { id: status.activeSprintId },
    data: { isArchived: false, archivedAt: null },
  });

  await prisma.sprintStatus.update({
    where: { id: 'current' },
    data: {
      isVotingComplete: false,
      votingEndsAt: endsAt,
      resultsSprintId: status.resultsSprintId,
    },
  });

  return { success: true, votingEndsAt: endsAt };
}

export async function manualArchiveAndCreateNextSprint(nextSprintNumber?: number) {
  await archiveCurrentSprint(nextSprintNumber);
  return { success: true };
}

export async function activateSprintByNumber(sprintNumber: number) {
  const sprint = await prisma.sprint.findUnique({ where: { number: sprintNumber } });
  if (!sprint) return { success: false, error: 'Sprint bulunamadı.' };

  await prisma.sprint.update({
    where: { id: sprint.id },
    data: { isArchived: false, archivedAt: null },
  });

  await prisma.sprintStatus.update({
    where: { id: 'current' },
    data: {
      activeSprintId: sprint.id,
      resultsSprintId: sprint.id,
      isVotingComplete: false,
      votingEndsAt: null,
    },
  });

  return { success: true };
}

export async function getSprints() {
  return prisma.sprint.findMany({ orderBy: { number: 'desc' } });
}

export async function endVoting() {
  await prisma.sprintStatus.upsert({
    where: { id: 'current' },
    update: { isVotingComplete: true },
    create: { id: 'current', isVotingComplete: true },
  });
  return { success: true };
}

export async function startVoting() {
  await prisma.sprintStatus.upsert({
    where: { id: 'current' },
    update: { isVotingComplete: false },
    create: { id: 'current', isVotingComplete: false },
  });
  return { success: true };
}
