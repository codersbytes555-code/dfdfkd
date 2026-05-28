import { useEffect, useState } from "react"

import TaskFilters from "@/features/task/components/TaskFilters"
import TaskList from "@/features/task/components/TaskList"
import Pagination from "@/features/task/components/Pagination"
import { AppLoader } from "@/shared/AppLoader"
import type { Task } from "@/features/task/task.schema"

import SharedTaskDetailModal from "../components/SharedTaskDetailModal"
import { useShareTask } from "../useShare"

export default function SharedTasksPage() {
  const [selectedTask, setSelectedTask] = useState<
    (Task & { sharedBy?: string; isOverdue?: boolean }) | null
  >(null)

  const shareModule = useShareTask()
  const {
    tasks,
    isLoading,
    error,
    fetchSharedTasks,
    fetchCategories,
    pagination,
    filters,
    setFilters,
    retryFetchSharedTasks,
  } = shareModule

  useEffect(() => {
    fetchSharedTasks(filters)
    fetchCategories()
  }, [])

  function handlePageChange(page: number) {
    const updated = { ...filters, page }
    setFilters({ page })
    fetchSharedTasks(updated)
  }

  function handleLimitChange(limit: number) {
    const updated = { ...filters, limit, page: 1 }
    setFilters(updated)
    fetchSharedTasks(updated)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Shared With Me</h1>
        <p className="text-sm text-slate-600">Tasks shared by other users</p>
      </div>

      <div className="sticky top-[72px] z-30 bg-slate-50/95 py-4 backdrop-blur">
        <TaskFilters
          filters={filters}
          setFilters={setFilters}
          categories={shareModule.categories}
          fetchTasks={fetchSharedTasks}
        />
      </div>

      {tasks.length === 0 && isLoading ? (
        <div className="rounded-3xl border p-10 text-center">
          <AppLoader inline />
        </div>
      ) : tasks.length === 0 && error ? (
        <div className="rounded-3xl border p-10 text-center">
          <p className="text-sm text-red-600">{error}</p>
          <button
            type="button"
            onClick={retryFetchSharedTasks}
            className="mt-4 rounded-lg bg-violet-500 px-4 py-2 text-white"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          <TaskList tasks={tasks} onTaskClick={setSelectedTask} />

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            limit={pagination.limit}
            onPageChange={handlePageChange}
            onLimitChange={handleLimitChange}
          />
        </>
      )}

      <SharedTaskDetailModal
        open={!!selectedTask}
        task={selectedTask}
        onClose={() => setSelectedTask(null)}
      />
    </div>
  )
}
