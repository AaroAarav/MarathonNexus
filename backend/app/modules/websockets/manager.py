from fastapi import WebSocket
from typing import List, Dict

class ConnectionManager:
    def __init__(self):
        # We store connections grouped by client type/ID
        self.dashboard_connections: List[WebSocket] = []
        self.status_connections: Dict[int, List[WebSocket]] = {}

    async def connect_dashboard(self, websocket: WebSocket):
        await websocket.accept()
        self.dashboard_connections.append(websocket)

    def disconnect_dashboard(self, websocket: WebSocket):
        if websocket in self.dashboard_connections:
            self.dashboard_connections.remove(websocket)

    async def connect_status(self, websocket: WebSocket, reg_id: int):
        await websocket.accept()
        if reg_id not in self.status_connections:
            self.status_connections[reg_id] = []
        self.status_connections[reg_id].append(websocket)

    def disconnect_status(self, websocket: WebSocket, reg_id: int):
        if reg_id in self.status_connections and websocket in self.status_connections[reg_id]:
            self.status_connections[reg_id].remove(websocket)

    async def broadcast_dashboard(self, message: dict):
        for connection in self.dashboard_connections:
            try:
                await connection.send_json(message)
            except Exception:
                pass

    async def broadcast_status(self, reg_id: int, message: dict):
        if reg_id in self.status_connections:
            for connection in self.status_connections[reg_id]:
                try:
                    await connection.send_json(message)
                except Exception:
                    pass

manager = ConnectionManager()
