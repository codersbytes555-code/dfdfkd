import { io, Socket } from "socket.io-client"

import { getServerUrl } from "@/shared/apiConfig"

let socket: Socket | null = null

export function connectSocket(token: string) {
  if (!token) return null

  if (socket) {
    socket.auth = { token }
    if (!socket.connected) socket.connect()
    return socket
  }

  socket = io(getServerUrl(), {
    autoConnect: true,
    auth: { token },
    transports: ["websocket"],
    withCredentials: true,
  })

  return socket
}

export function reconnectSocket(token: string) {
  disconnectSocket()
  return connectSocket(token)
}

export function getSocket() {
  return socket
}

export function disconnectSocket() {
  socket?.disconnect()
  socket = null
}

export function listenSocket<T>(event: string, handler: (payload: T) => void) {
  const attach = () => {
    const s = getSocket()
    if (!s) return
    s.off(event, handler)
    s.on(event, handler)
  }

  attach()

  const s = getSocket()
  s?.on("connect", attach)

  return () => {
    s?.off("connect", attach)
    getSocket()?.off(event, handler)
  }
}
