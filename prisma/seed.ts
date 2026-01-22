import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Clear existing tasks
  await prisma.vote.deleteMany();
  await prisma.task.deleteMany();

  // Create sample tasks
  const tasks = [
    { title: 'User Authentication Flow' },
    { title: 'Dashboard UI Implementation' },
    { title: 'API Integration for Payment' },
    { title: 'Database Schema Refactoring' },
    { title: 'Unit Tests for Core Services' },
    { title: 'Mobile Responsive Design' },
  ];

  for (const task of tasks) {
    await prisma.task.create({
      data: task,
    });
  }

  console.log('Seed data created successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
