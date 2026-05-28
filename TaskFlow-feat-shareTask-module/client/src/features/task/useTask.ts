import { useCallback, useState } from "react"
import { toast } from "sonner"

import type {
  Task,
  TaskFiltersInput,
  CreateTaskInput,
  UpdateTaskInput,
  TasksResponse,
} from "./task.schema"

import {
  getTasksRequest,
  getTaskByIdRequest,
  createTaskRequest,
  updateTaskRequest,
  deleteTaskRequest,
  getCategoriesRequest,
} from "./task.api"
import { getErrorMessage } from "@/libs/getErrorMessage"

type FetchOptions = {
  silent?: boolean
}

export function useTask() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [categories, setCategories] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)

  const [filters, setFiltersState] = useState<TaskFiltersInput>({
    page: 1,
    limit: 10,
  })

  const [pagination, setPagination] = useState<TasksResponse["pagination"]>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  })

  const [isLoading, setIsLoading] = useState(false)
  const [isDetailLoading, setIsDetailLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchCategories = useCallback(async () => {
    try {
      const res = await getCategoriesRequest()
      setCategories(res)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }, [])

  const fetchTasks = useCallback(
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

        const res: TasksResponse = await getTasksRequest(merged)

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

  const getTaskById = useCallback(async (id: string) => {
    setError(null)
    setIsDetailLoading(true)

    try {
      const task = await getTaskByIdRequest(id)
      setSelectedTask(task)
    } catch (error) {
      toast.error(getErrorMessage(error))
      setSelectedTask(null)
    } finally {
      setIsDetailLoading(false)
    }
  }, [])

  const createTask = useCallback(
    async (payload: CreateTaskInput): Promise<boolean> => {
      setError(null)
      setIsSubmitting(true)

      try {
        await createTaskRequest(payload)
        toast.success("Task Created Successfully")
        await Promise.all([
          fetchTasks(undefined, { silent: true }),
          fetchCategories(),
        ])
        return true
      } catch (error) {
        toast.error(getErrorMessage(error))
        return false
      } finally {
        setIsSubmitting(false)
      }
    },
    [fetchTasks, fetchCategories]
  )

  const updateTask = useCallback(
    async (id: string, payload: UpdateTaskInput): Promise<boolean> => {
      setError(null)
      setIsSubmitting(true)

      try {
        const updated = await updateTaskRequest(id, payload)
        setSelectedTask(updated)
        toast.success("Task Updated Successfully")
        await fetchTasks(undefined, { silent: true })
        return true
      } catch (error) {
        toast.error(getErrorMessage(error))
        return false
      } finally {
        setIsSubmitting(false)
      }
    },
    [fetchTasks]
  )

  const deleteTask = useCallback(
    async (id: string): Promise<boolean> => {
      setError(null)
      setIsSubmitting(true)

      try {
        await deleteTaskRequest(id)
        toast.success("Task Deleted Successfully")
        await fetchTasks(undefined, { silent: true })
        return true
      } catch (error) {
        toast.error(getErrorMessage(error))
        return false
      } finally {
        setIsSubmitting(false)
      }
    },
    [fetchTasks]
  )

  const setFilters = useCallback((patch: Partial<TaskFiltersInput>) => {
    setFiltersState((prev) => ({
      ...prev,
      ...patch,
    }))
  }, [])

  const retryFetchTasks = useCallback(() => {
    return fetchTasks(filters)
  }, [fetchTasks, filters])

  return {
    tasks,
    selectedTask,
    categories,
    filters,
    error,
    pagination,
    isLoading,
    isDetailLoading,
    isSubmitting,
    fetchTasks,
    getTaskById,
    createTask,
    updateTask,
    deleteTask,
    fetchCategories,
    setFilters,
    retryFetchTasks,
  }
}
