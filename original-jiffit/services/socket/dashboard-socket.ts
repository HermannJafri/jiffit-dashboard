import { io, Socket } from "socket.io-client";
import { useAuthStore } from "@/stores/auth-store";

let _socket: Socket | null = null;
let _socketToken: string | null = null;

export function getDashboardSocket(): Socket {
  const accessToken = useAuthStore.getState().accessToken;
  if (!accessToken) {
    throw new Error("Dashboard socket requires an authenticated session");
  }

  if (!_socket || _socketToken !== accessToken) {
    disconnectDashboardSocket();
    const backendOrigin =
      process.env.NEXT_PUBLIC_SOCKET_URL ??
      (typeof window !== "undefined"
        ? `${window.location.protocol}//${window.location.hostname}:3044`
        : "http://localhost:3044");

    _socket = io(backendOrigin, {
      transports: ["websocket", "polling"],
      auth: { token: accessToken },
      autoConnect: true,
    });
    _socketToken = accessToken;

    _socket.on("connect", () => {
      _socket?.emit("join:dashboard");
    });
    _socket.on("connect_error", (error) => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("jiffit:socket-auth-error", {
            detail: { message: error.message },
          }),
        );
      }
    });
  }

  return _socket;
}

export function disconnectDashboardSocket(): void {
  _socket?.disconnect();
  _socket = null;
  _socketToken = null;
}
