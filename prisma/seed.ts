import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Clear existing tasks
  await prisma.vote.deleteMany();
  await prisma.task.deleteMany();

  const existingSprint1 = await prisma.sprint.findUnique({ where: { number: 1 } });
  const sprint1 = existingSprint1 ?? (await prisma.sprint.create({ data: { number: 1 } }));

  // Create sample tasks
  const tasks = [
    { title: 'User Authentication Flow', link: 'https://example.com/auth' },
    { title: 'Dashboard UI Implementation', link: 'https://example.com/dashboard' },
    { title: 'API Integration for Payment', link: 'https://example.com/payment' },
    { title: 'Database Schema Refactoring' },
    { title: 'Unit Tests for Core Services' },
    { title: 'Mobile Responsive Design' },
  ];

  for (const task of tasks) {
    await prisma.task.create({
      data: { ...task, sprintId: sprint1.id },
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
