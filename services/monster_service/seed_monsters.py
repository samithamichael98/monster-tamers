
import json
from pathlib import Path

from sqlalchemy import func, text
from sqlalchemy.orm import Session

from services.monster_service import models


PROJECT_ROOT = Path(__file__).resolve().parents[2]
MONSTER_DATA_FILE = PROJECT_ROOT / "data" / "monsters.json"


def seed_monsters(db: Session):
    with open(MONSTER_DATA_FILE, "r", encoding="utf-8") as file:
        monster_data = json.load(file)

    inserted_count = 0

    for monster_data_item in monster_data:
        existing_by_id = db.get(
            models.MonsterDB,
            monster_data_item["id"],
        )

        existing_by_name = (
            db.query(models.MonsterDB)
            .filter(
                models.MonsterDB.name
                == monster_data_item["name"]
            )
            .first()
        )

        # Avoid duplicate monsters.
        if existing_by_id or existing_by_name:
            continue

        monster = models.MonsterDB(**monster_data_item)
        db.add(monster)
        inserted_count += 1

    db.commit()

    # Update PostgreSQL's ID sequence after inserting explicit IDs.
    max_id = db.query(func.max(models.MonsterDB.id)).scalar()

    if max_id is not None:
        db.execute(
            text(
                "SELECT setval("
                "pg_get_serial_sequence('monsters', 'id'), "
                ":max_id, true"
                ")"
            ),
            {"max_id": max_id},
        )
        db.commit()

    print(
        f"Monster seeding complete. "
        f"{inserted_count} monster(s) inserted."
    )
