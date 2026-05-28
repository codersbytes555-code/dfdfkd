import { useCallback, useEffect, useState } from "react"

import { toast } from "sonner"

import { listenSocket } from "@/libs/socket"
import { getErrorMessage } from "@/libs/getErrorMessage"
import type { Task } from "../task/task.schema"
import {
  getSharedCategoriesRequest,
  getSharedTasksRequest,
  shareTaskRequest,
} from "./api"
import type { SharedTask, SharedTasksResponse, TaskFiltersInput } from "./schema"

type FetchOptions = {
  silent?: boolean
}

export function useShareTask() {
  const [tasks, setTasks] = useState<(Task & { sharedBy?: string })[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [filters, setFiltersState] = useState<TaskFiltersInput>({
    page: 1,
    limit: 10,
  })

  const [pagination, setPagination] = useState<SharedTasksResponse["pagination"]>(
    {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 1,
    }
  )

  const fetchCategories = useCallback(async () => {
    try {
      const res = await getSharedCategoriesRequest()
      setCategories(res)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }, [])

  const fetchSharedTasks = useCallback(
    async (
      next?: Partial<TaskFiltersInput>,
      options?: FetchOptions
    ): Promise<boolean> => {
      setError(null)
      if (!options?.silent) {
        setIsLoading(true)
      }

      try {
        const merged = { ...filters, ...next }
        const res = await getSharedTasksRequest(merged)

        setTasks(res.tasks)
        setPagination(res.pagination)
        setFiltersState(merged)
        return true
      } catch (error) {
        const message = getErrorMessage(error)
        setError(message)
        toast.error(message)
        return false
      } finally {
        if (!options?.silent) {
          setIsLoading(false)
        }
      }
    },
    [filters]
  )

  const setFilters = useCallback((patch: Partial<TaskFiltersInput>) => {
    setFiltersState((prev) => ({ ...prev, ...patch }))
  }, [])

  const retryFetchSharedTasks = useCallback(() => {
    return fetchSharedTasks(filters)
  }, [fetchSharedTasks, filters])

  const shareTask = useCallback(
    async (taskId: string, email: string): Promise<boolean> => {
      setIsSubmitting(true)

      try {
        await shareTaskRequest(taskId, email)
        toast.success("Task shared successfully")
        return true
      } catch (error) {
        toast.error(getErrorMessage(error))
        return false
      } finally {
        setIsSubmitting(false)
      }
    },
    []
  )

  useEffect(() => {
    return listenSocket<SharedTask>("task:shared", () => {
      fetchSharedTasks({ page: 1 }, { silent: true })
    })
  }, [fetchSharedTasks])

  return {
    tasks,
    categories,
    filters,
    error,
    pagination,
    isLoading,
    isSubmitting,
    fetchSharedTasks,
    fetchCategories,
    setFilters,
    retryFetchSharedTasks,
    shareTask,
  }
}
