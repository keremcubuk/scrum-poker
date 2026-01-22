'use server';

import { prisma } from './prisma';

export async function createUser(name: string) {
  const user = await prisma.user.create({
    data: { name },
  });
  return user;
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
  return prisma.task.findMany({
    orderBy: { createdAt: 'asc' },
  });
}

export async function getUserVotes(userId: string) {
  return prisma.vote.findMany({
    where: { userId },
  });
}

export async function submitVote(userId: string, taskId: string, storyPoint: number) {
  const existingVote = await prisma.vote.findUnique({
    where: {
      userId_taskId: { userId, taskId },
    },
  });

  if (existingVote) {
    return { error: 'You have already voted for this task' };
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
  const [users, tasks, votes, sprintStatus] = await Promise.all([
    prisma.user.count(),
    prisma.task.count(),
    prisma.vote.count(),
    prisma.sprintStatus.findUnique({ where: { id: 'current' } }),
  ]);

  const expectedVotes = users * tasks;
  const isComplete = sprintStatus?.isVotingComplete ?? false;

  return {
    userCount: users,
    taskCount: tasks,
    voteCount: votes,
    expectedVotes,
    isComplete,
  };
}

export async function getResults() {
  const tasks = await prisma.task.findMany({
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
    
    const minVote = votes.find((v: { storyPoint: number }) => v.storyPoint === minPoint);
    const maxVote = votes.find((v: { storyPoint: number }) => v.storyPoint === maxPoint);

    return {
      id: task.id,
      title: task.title,
      voteCount,
      average,
      min: minVote ? { point: minPoint, userName: minVote.user.name } : null,
      max: maxVote ? { point: maxPoint, userName: maxVote.user.name } : null,
    };
  });
}

export async function resetSprint() {
  await prisma.vote.deleteMany();
  await prisma.sprintStatus.upsert({
    where: { id: 'current' },
    update: { isVotingComplete: false },
    create: { id: 'current', isVotingComplete: false },
  });
  return { success: true };
}

// Admin Actions
const ADMIN_PASSWORD = '12345';

export async function verifyAdminPassword(password: string) {
  return password === ADMIN_PASSWORD;
}

export async function createTask(title: string) {
  const task = await prisma.task.create({
    data: { title },
  });
  return task;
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

export async function deleteAllUsers() {
  await prisma.vote.deleteMany();
  await prisma.user.deleteMany();
  return { success: true };
}

export async function getAdminStats() {
  const [users, tasks, votes, sprintStatus] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.task.findMany({ 
      orderBy: { createdAt: 'asc' },
      include: { _count: { select: { votes: true } } }
    }),
    prisma.vote.count(),
    prisma.sprintStatus.findUnique({ where: { id: 'current' } }),
  ]);

  return { 
    users, 
    tasks, 
    voteCount: votes,
    isVotingComplete: sprintStatus?.isVotingComplete ?? false,
  };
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
