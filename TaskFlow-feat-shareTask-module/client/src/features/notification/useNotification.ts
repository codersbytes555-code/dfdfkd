import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import {
  getNotificationsRequest,
  toggleNotificationRequest,
} from "./notification.api"

import type { Notification } from "./notification.schema"
import { getSocket } from "@/libs/socket"

export function useNotification() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await getNotificationsRequest()

      setNotifications(res.notifications)
      setUnreadCount(res.unreadCount)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const toggleRead = useCallback(async (notificationId: string) => {
    const updated = await toggleNotificationRequest(notificationId)

    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? updated : n))
    )

    setUnreadCount((prev) =>
      updated.isRead ? Math.max(prev - 1, 0) : prev + 1
    )
  }, [])

  const markAllAsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.isRead)
    if (unread.length === 0) return

    try {
      const updatedList = await Promise.all(
        unread.map((n) => toggleNotificationRequest(n.id))
      )

      const updatedById = new Map(updatedList.map((n) => [n.id, n]))

      setNotifications((prev) =>
        prev.map((n) => updatedById.get(n.id) ?? n)
      )
      setUnreadCount(0)
      toast.success("All notifications marked as read")
    } catch {
      toast.error("Could not mark all as read")
      fetchNotifications()
    }
  }, [notifications, fetchNotifications])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  useEffect(() => {
    const handleNew = (notification: Notification) => {
      setNotifications((prev) => [notification, ...prev])
      setUnreadCount((prev) => prev + 1)
      toast.success(notification.message)
    }

    const subscribe = () => {
      const socket = getSocket()
      if (!socket) return

      socket.off("notification:new", handleNew)
      socket.on("notification:new", handleNew)
    }

    subscribe()

    const socket = getSocket()
    socket?.on("connect", subscribe)

    return () => {
      socket?.off("connect", subscribe)
      getSocket()?.off("notification:new", handleNew)
    }
  }, [])

  return {
    notifications,
    unreadCount,
    readCount: notifications.filter((n) => n.isRead).length,
    isLoading,
    fetchNotifications,
    toggleRead,
    markAllAsRead,
  }
}
