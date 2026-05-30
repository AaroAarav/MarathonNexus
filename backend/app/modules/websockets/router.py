from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from .manager import manager

router = APIRouter(prefix="/ws", tags=["websockets"])

@router.websocket("/dashboard")
async def websocket_dashboard(websocket: WebSocket):
    await manager.connect_dashboard(websocket)
    try:
        while True:
            await websocket.receive_text() # keep connection alive
    except WebSocketDisconnect:
        manager.disconnect_dashboard(websocket)

@router.websocket("/status/{reg_id}")
async def websocket_status(websocket: WebSocket, reg_id: int):
    await manager.connect_status(websocket, reg_id)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect_status(websocket, reg_id)
