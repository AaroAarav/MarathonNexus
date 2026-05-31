import json
import asyncio
import logging
import redis.asyncio as aioredis
from fastapi import WebSocket
from typing import List, Dict

logger = logging.getLogger(__name__)

class ConnectionManager:
    def __init__(self):
        self.dashboard_connections: List[WebSocket] = []
        self.status_connections: Dict[int, List[WebSocket]] = {}
        self.redis_url = "redis://redis:6379/0"
        self.redis = None
        self.pubsub_task = None

    def start_pubsub(self):
        logger.info("Initializing Redis Pub/Sub WebSocket background listener...")
        self.pubsub_task = asyncio.create_task(self._listen_redis())

    async def _listen_redis(self):
        try:
            self.redis = aioredis.from_url(self.redis_url)
            pubsub = self.redis.pubsub()
            await pubsub.subscribe("dashboard_channel", "status_channel")
            async for message in pubsub.listen():
                if message["type"] == "message":
                    channel = message["channel"].decode("utf-8")
                    data = json.loads(message["data"].decode("utf-8"))
                    
                    if channel == "dashboard_channel":
                        await self._local_broadcast_dashboard(data)
                    elif channel == "status_channel":
                        reg_id = data.get("reg_id")
                        msg = data.get("message")
                        if reg_id is not None:
                            await self._local_broadcast_status(int(reg_id), msg)
        except asyncio.CancelledError:
            logger.info("Redis Pub/Sub WebSocket listener cancelled.")
        except Exception as e:
            logger.error(f"Error in Redis pubsub listener: {e}")
            await asyncio.sleep(2)
            # Reconnect
            self.start_pubsub()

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

    async def _local_broadcast_dashboard(self, message: dict):
        for connection in list(self.dashboard_connections):
            try:
                await connection.send_json(message)
            except Exception:
                self.disconnect_dashboard(connection)

    async def _local_broadcast_status(self, reg_id: int, message: dict):
        if reg_id in self.status_connections:
            for connection in list(self.status_connections[reg_id]):
                try:
                    await connection.send_json(message)
                except Exception:
                    self.disconnect_status(connection, reg_id)

    async def broadcast_dashboard(self, message: dict):
        try:
            if not self.redis:
                self.redis = aioredis.from_url(self.redis_url)
            await self.redis.publish("dashboard_channel", json.dumps(message))
        except Exception as e:
            logger.error(f"Failed to publish dashboard broadcast: {e}. Falling back to local.")
            await self._local_broadcast_dashboard(message)

    async def broadcast_status(self, reg_id: int, message: dict):
        try:
            if not self.redis:
                self.redis = aioredis.from_url(self.redis_url)
            payload = {"reg_id": reg_id, "message": message}
            await self.redis.publish("status_channel", json.dumps(payload))
        except Exception as e:
            logger.error(f"Failed to publish status broadcast: {e}. Falling back to local.")
            await self._local_broadcast_status(reg_id, message)

manager = ConnectionManager()
