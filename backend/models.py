from typing import Optional
from sqlmodel import Field, SQLModel
from datetime import datetime

class LogEntry(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    source_ip: str
    method: str
    path: str
    status_code: int
    bytes_sent: int
    user_agent: str
    is_anomaly: bool = Field(default=False)

class Alert(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    log_id: int = Field(foreign_key="logentry.id")
    type: str  # e.g., "Anomaly", "Intrusion"
    severity: str # "Low", "Medium", "High"
    description: str

class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    username: str = Field(index=True, unique=True)
    hashed_password: str

