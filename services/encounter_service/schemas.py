
from datetime import datetime

from pydantic import BaseModel, Field


class EncounterCreate(BaseModel):
    player_id: int = Field(gt=0)
    team_monster_ids: list[int] = Field(min_length=3, max_length=3)
    wild_monster_id: int = Field(gt=0)


class EncounterResponse(BaseModel):
    id: int
    player_id: int
    team_power: int
    difficulty: int
    wild_monster_id: int
    outcome: str
    created_at: datetime
    team_monster_ids: list[int]

    model_config = {"from_attributes": True}

class AvailableEncounter(BaseModel):
    wild_monster_id: int
    monster_name: str
    monster_type: str
    difficulty: int