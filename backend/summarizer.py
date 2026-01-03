from sqlmodel import Session
from .database import engine
from .models import Alert

def generate_summary(alert_id: int):
    with Session(engine) as session:
        alert = session.get(Alert, alert_id)
        if not alert:
            return
            
        # Mock LLM Summary
        summary = f"AI Insight: Detected potential security threat at {alert.timestamp}. The request involves unusually large data transfer or error codes, often indicative of exfiltration or probing."
        
        alert.description = f"{alert.description}\n\n{summary}"
        session.add(alert)
        session.commit()
