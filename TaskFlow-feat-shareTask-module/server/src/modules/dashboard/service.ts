import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

export async function getDashboardStatsService(userId: string) {
  const [
    totalTasks,
    completedTasks,
    inProgressTasks,
    todoTasks,
    overdueTasks,
    sharedWithMe,
    sharedByMe,
    unreadNotifications,
    recentTasks,
  ] = await Promise.all([
    prisma.task.count({ where: { ownerId: userId, deletedAt: null } }),

    prisma.task.count({
      where: { ownerId: userId, status: "DONE", deletedAt: null },
    }),

    prisma.task.count({
      where: { ownerId: userId, status: "IN_PROGRESS", deletedAt: null },
    }),

    prisma.task.count({
      where: { ownerId: userId, status: "TODO", deletedAt: null },
    }),

    prisma.task.count({
      where: {
        ownerId: userId,
        dueDate: { lt: new Date() },
        status: { not: "DONE" },
        deletedAt: null,
      },
    }),

    prisma.taskShare.count({
      where: { sharedWithId: userId },
    }),

    prisma.taskShare.count({
      where: { sharedById: userId },
    }),

    prisma.notification.count({
      where: { userId, isRead: false },
    }),

    prisma.task.findMany({
      where: { ownerId: userId, deletedAt: null },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
  ])

  return {
    stats: {
      totalTasks,
      completedTasks,
      inProgressTasks,
      todoTasks,
      overdueTasks,
      sharedWithMe,
      sharedByMe,
      unreadNotifications,
    },
    recentTasks,
  }
}
