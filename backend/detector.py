from sqlmodel import Session, select
from .database import engine
from .models import LogEntry, Alert
from .summarizer import generate_summary

def analyze_log(log_id: int):
    with Session(engine) as session:
        log = session.get(LogEntry, log_id)
        if not log:
            return

        is_anomaly = False
        
        # Simple heuristic/placeholder for detecting an attack
        # In a real scenario, this would use a loaded ML model "predict" method
        if log.status_code >= 500 or log.bytes_sent > 50000 or "scan" in log.user_agent.lower():
            is_anomaly = True
        
        if is_anomaly:
            log.is_anomaly = True
            session.add(log)
            session.commit() # Commit update to log
            
            # Create Alert
            alert = Alert(
                log_id=log.id,
                type="Anomaly Detection",
                severity="High",
                description=f"Abnormal traffic detected: {log.method} {log.path} size={log.bytes_sent}"
            )
            session.add(alert)
            session.commit()
            session.refresh(alert)
            
            # AI Summary
            generate_summary(alert.id)
