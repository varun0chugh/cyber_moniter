from fastapi import APIRouter, Depends, BackgroundTasks, Query
from sqlmodel import Session, select, func
from .database import engine
from .models import LogEntry, Alert
from .detector import analyze_log
from .sockets import manager
import datetime
import json

router = APIRouter()

def get_session():
    with Session(engine) as session:
        yield session

@router.post("/logs")
async def ingest_log(log: LogEntry, background_tasks: BackgroundTasks, session: Session = Depends(get_session)):
    session.add(log)
    session.commit()
    session.refresh(log)
    
    # Broadcast to WebSocket clients
    await manager.broadcast(json.dumps({
        "type": "log",
        "data": log.dict()
    }, default=str))
    
    # Trigger analysis in background
    background_tasks.add_task(analyze_log, log.id)
    
    return {"status": "received", "id": log.id}


@router.get("/logs/poll")
def poll_logs(last_id: int = 0, session: Session = Depends(get_session)):
    statement = select(LogEntry).where(LogEntry.id > last_id).order_by(LogEntry.id.desc()).limit(50)
    results = session.exec(statement).all()
    return {"logs": results}

@router.get("/alerts/poll")
def poll_alerts(last_id: int = 0, session: Session = Depends(get_session)):
    statement = select(Alert).where(Alert.id > last_id).order_by(Alert.id.desc()).limit(20)
    results = session.exec(statement).all()
    return {"alerts": results}

@router.get("/stats")
def get_stats(session: Session = Depends(get_session)):
    # RPM (Requests per minute) - last 60 seconds
    one_min_ago = datetime.datetime.utcnow() - datetime.timedelta(seconds=60)
    rpm_query = select(func.count(LogEntry.id)).where(LogEntry.timestamp >= one_min_ago)
    rpm = session.exec(rpm_query).one()
    
    # Bandwidth - last 60 seconds
    bw_query = select(func.sum(LogEntry.bytes_sent)).where(LogEntry.timestamp >= one_min_ago)
    bandwidth = session.exec(bw_query).one() or 0
    
    return {"rpm": rpm, "bandwidth_bytes": bandwidth}

