from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from jose import JWTError, jwt
from app.config import settings
from .manager import manager
import logging

router = APIRouter(prefix="/ws", tags=["websockets"])
logger = logging.getLogger(__name__)

@router.websocket("/dashboard")
async def websocket_dashboard(websocket: WebSocket, token: str = Query(None)):
    if not token:
        logger.warning("WebSocket dashboard connection missing token query parameter")
        await websocket.close(code=4003)
        return
        
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
        email = payload.get("sub")
        if not email:
            await websocket.close(code=4003)
            return
    except JWTError:
        logger.warning("Invalid JWT on WebSocket dashboard handshake")
        await websocket.close(code=4003)
        return
        
    await manager.connect_dashboard(websocket)
    try:
        while True:
            await websocket.receive_text() # keep connection alive
    except WebSocketDisconnect:
        manager.disconnect_dashboard(websocket)

@router.websocket("/status/{reg_id}")
async def websocket_status(websocket: WebSocket, reg_id: int, token: str = Query(None)):
    if not token:
        logger.warning(f"WebSocket status connection for reg {reg_id} missing token query parameter")
        await websocket.close(code=4003)
        return
        
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
        email = payload.get("sub")
        if not email:
            await websocket.close(code=4003)
            return
    except JWTError:
        logger.warning(f"Invalid JWT on WebSocket status {reg_id} handshake")
        await websocket.close(code=4003)
        return
        
    await manager.connect_status(websocket, reg_id)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect_status(websocket, reg_id)
