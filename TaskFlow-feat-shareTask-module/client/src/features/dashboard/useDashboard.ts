import { useCallback, useEffect, useState } from "react"
import { listenSocket } from "@/libs/socket"
import { getSharedTasksRequest } from "@/features/shareTask/api"
import type { Task } from "@/features/task/task.schema"
import { getDashboardRequest } from "./api"
import type { DashboardResponse } from "./schema"

export function useDashboard() {
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [recentSharedTasks, setRecentSharedTasks] = useState<
    (Task & { sharedBy?: string; isOverdue?: boolean })[]
  >([])
  const [loading, setLoading] = useState<boolean>(true)

  const fetchRecentSharedTasks = useCallback(async () => {
    try {
      const res = await getSharedTasksRequest({ page: 1, limit: 5 })
      setRecentSharedTasks(res.tasks)
    } catch (err) {
      console.error("Recent shared tasks error:", err)
      setRecentSharedTasks([])
    }
  }, [])

  const fetchDashboard = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true)
      const res = await getDashboardRequest()
      setData(res)
      await fetchRecentSharedTasks()
    } catch (err) {
      console.error("Dashboard error:", err)
      setData(null)
    } finally {
      if (showLoading) setLoading(false)
    }
  }, [fetchRecentSharedTasks])

  useEffect(() => {
    fetchDashboard()
  }, [fetchDashboard])

  useEffect(() => {
    return listenSocket("task:shared", () => fetchDashboard(false))
  }, [fetchDashboard])

  return { data, loading, recentSharedTasks }
}
