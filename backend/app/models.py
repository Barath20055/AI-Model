from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


class ReadingIn(BaseModel):
    machine_id: str = Field(min_length=1, max_length=80)
    temperature: float = Field(ge=-50, le=300)
    vibration: float = Field(ge=0, le=100)
    humidity: float = Field(ge=0, le=100)
    status: Literal["running", "idle", "maintenance", "offline"] = "running"
    timestamp: datetime | None = None


class ReadingOut(ReadingIn):
    id: int
    is_anomaly: bool
    anomaly_score: float | None = None

    model_config = {"from_attributes": True}
