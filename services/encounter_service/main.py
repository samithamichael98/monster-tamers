
import os
import httpx

from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from services.encounter_service.security import get_current_user_id
from services.encounter_service.database import Base, engine, get_db
from services.encounter_service import models
from services.encounter_service.schemas import (
    EncounterCreate,
    EncounterResponse,
    AvailableEncounter,
)


app = FastAPI(
    title="Myth.exe - Encounter Service",
    description="Handles monster encounters, battle outcomes and encounter history.",
    version="1.0.0",
)

if os.getenv("TESTING") != "1":
    Base.metadata.create_all(bind=engine)

TEAM_SERVICE_URL = os.getenv(
    "TEAM_SERVICE_URL",
    "https://localhost:8003",
)

MONSTER_SERVICE_URL = os.getenv(
    "MONSTER_SERVICE_URL",
    "https://localhost:8002",
)


# Elemental advantages and disadvantages.
ELEMENT_MATCHUPS = {
    "Fire": {"strong": "Earth", "weak": "Water"},
    "Water": {"strong": "Fire", "weak": "Earth"},
    "Earth": {"strong": "Water", "weak": "Fire"},
    "Shadow": {"strong": "Light", "weak": "Nature"},
    "Nature": {"strong": "Shadow", "weak": "Lava"},
    "Electric": {"strong": "Water", "weak": "Wind"},
    "Ice": {"strong": "Wind", "weak": "Light"},
    "Wind": {"strong": "Electric", "weak": "Ice"},
    "Lava": {"strong": "Nature", "weak": "Electric"},
    "Light": {"strong": "Shadow", "weak": "Ice"},
}


def round_stat(value):
    """Round positive stat values to the nearest integer."""
    return int(value + 0.5)


def calculate_team_power(team_monsters, wild_monster):
    """
    Calculate adjusted team power using elemental matchups
    and automatic special abilities.
    """

    wild_type = wild_monster["type"]
    total_team_power = 0
    team_bonus_percent = 0

    for monster in team_monsters:
        monster_type = monster["type"]

        attack = monster["attack"]
        defense = monster["defense"]

        attack_bonus = 0
        defense_bonus = 0

        matchup = ELEMENT_MATCHUPS.get(monster_type, {})

        # Elemental advantage and disadvantage.
        if matchup.get("strong") == wild_type:
            attack_bonus += 20

        elif matchup.get("weak") == wild_type:
            # Shadowling ignores elemental disadvantages.
            if monster_type != "Shadow":
                attack_bonus -= 20

        # Automatic special abilities.
        if monster_type == "Fire" and wild_type == "Earth":
            attack_bonus += 15

        elif monster_type == "Water":
            defense_bonus += 15

        elif monster_type == "Earth":
            defense_bonus += 15

        elif monster_type == "Nature":
            team_bonus_percent += 10

        elif monster_type == "Electric" and wild_type == "Water":
            attack_bonus += 15

        elif monster_type == "Ice" and wild_type == "Fire":
            defense_bonus += 15

        elif monster_type == "Wind" and wild_type == "Lava":
            attack_bonus += 10

        elif monster_type == "Lava" and wild_type == "Nature":
            attack_bonus += 15

        elif monster_type == "Light":
            team_bonus_percent += 10

        # Apply combined individual stat modifiers.
        adjusted_attack = round_stat(
            attack * (1 + attack_bonus / 100)
        )

        adjusted_defense = round_stat(
            defense * (1 + defense_bonus / 100)
        )

        total_team_power += adjusted_attack + adjusted_defense

    # Leafiris and Lumira bonuses stack additively.
    final_team_power = round_stat(
        total_team_power * (1 + team_bonus_percent / 100)
    )

    return final_team_power

def calculate_wild_monster_power(wild_monster, team_monsters):
    # Calculate wild monster power using elemental matchups and special abilities against the player's team.

    wild_type = wild_monster["type"]

    attack = wild_monster["attack"]
    defense = wild_monster["defense"]

    attack_bonus = 0
    defense_bonus = 0

    team_bonus_percent = 0

    # Check elemental matchups against the player's team.
    for player_monster in team_monsters:
        player_type = player_monster["type"]

        matchup = ELEMENT_MATCHUPS.get(wild_type, {})

        if matchup.get("strong") == player_type:
            attack_bonus += 20

        elif matchup.get("weak") == player_type:
            attack_bonus -= 20

    # Wild monster special abilities.
    # Wild monster special abilities.
    if wild_type == "Fire":
        if any(monster["type"] == "Earth" for monster in team_monsters):
            attack_bonus += 15

    elif wild_type == "Water":
        defense_bonus += 15

    elif wild_type == "Earth":
        defense_bonus += 15

    elif wild_type == "Nature":
        team_bonus_percent += 10

    elif wild_type == "Electric":
        if any(monster["type"] == "Water" for monster in team_monsters):
            attack_bonus += 15

    elif wild_type == "Ice":
        if any(monster["type"] == "Fire" for monster in team_monsters):
            defense_bonus += 15

    elif wild_type == "Wind":
        if any(monster["type"] == "Lava" for monster in team_monsters):
            attack_bonus += 10

    elif wild_type == "Lava":
        if any(monster["type"] == "Nature" for monster in team_monsters):
            attack_bonus += 15

    elif wild_type == "Light":
        team_bonus_percent += 10

    # Apply stat modifiers.
    adjusted_attack = round_stat(
        attack * (1 + attack_bonus / 100)
    )

    adjusted_defense = round_stat(
        defense * (1 + defense_bonus / 100)
    )

    total_power = adjusted_attack + adjusted_defense

    # Apply team-wide special bonus.
    final_wild_power = round_stat(
        total_power * (1 + team_bonus_percent / 100)
    )

    return final_wild_power


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "encounter-service",
    }


@app.post(
    "/encounters",
    response_model=EncounterResponse,
    status_code=201,
)
def create_encounter(
    request: EncounterCreate,
    authenticated_user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    try:
        # Validate that the selected team contains 3 unique monsters.
        if len(set(request.team_monster_ids)) != 3:
            raise HTTPException(
                status_code=400,
                detail="Team must contain exactly 3 different monsters",
            )

        # Retrieve the player's owned monster collection.
        collection_response = httpx.get(
            f"{MONSTER_SERVICE_URL}/players/{authenticated_user_id}/collection",
            timeout=5.0,
        )
        collection_response.raise_for_status()

        collection = collection_response.json()

        owned_monster_ids = {
            monster["id"]
            for monster in collection
        }

        # Verify that the player owns all selected monsters.
        for monster_id in request.team_monster_ids:
            if monster_id not in owned_monster_ids:
                raise HTTPException(
                    status_code=403,
                    detail=f"Player does not own monster {monster_id}",
                )

        # Retrieve the monster catalogue.
        monster_response = httpx.get(
            f"{MONSTER_SERVICE_URL}/monsters",
            timeout=5.0,
        )
        monster_response.raise_for_status()

        monsters = monster_response.json()

        monster_catalogue = {
            monster["id"]: monster
            for monster in monsters
        }

        # Validate the wild monster.
        wild_monster = monster_catalogue.get(
            request.wild_monster_id
        )

        if wild_monster is None:
            raise HTTPException(
                status_code=404,
                detail="Wild monster not found",
            )

        # Load the selected team's monsters using their real catalogue stats.
        team_monsters = []

        for monster_id in request.team_monster_ids:
            monster = monster_catalogue.get(monster_id)

            if monster is None:
                raise HTTPException(
                    status_code=404,
                    detail=f"Team monster {monster_id} not found",
                )

            team_monsters.append(monster)

        # Calculate difficulty based on the wild monster's stats
        # and the size of the selected team.
        difficulty = calculate_wild_monster_power(wild_monster,team_monsters) * len(team_monsters)

        # Calculate the actual adjusted team power.
        team_power = calculate_team_power(
            team_monsters,
            wild_monster,
        )

        # Determine the battle result.
        outcome = (
            "SUCCESS"
            if team_power >= difficulty
            else "FAILURE"
        )

        # Save the encounter.

        encounter = models.EncounterDB(
            player_id=authenticated_user_id,
            team_power=team_power,
            difficulty=difficulty,
            wild_monster_id=request.wild_monster_id,
            outcome=outcome,
            team_monster_ids=request.team_monster_ids,
            reward_status=(
                "PENDING"
                if outcome == "SUCCESS"
                else "NOT_APPLICABLE"
            ),
        )

        db.add(encounter)
        db.commit()
        db.refresh(encounter)

         # Award the wild monster after a successful encounter.
        if outcome == "SUCCESS":
            try:
                award_response = httpx.post(
                        f"{MONSTER_SERVICE_URL}/players/{authenticated_user_id}/collection",
                        json={
                            "monster_id": request.wild_monster_id
                        },
                        headers={
                            "X-Internal-Service-Token": os.getenv("INTERNAL_SERVICE_TOKEN", "")
                        },
                        timeout=5.0,
                    )

                # 201 = newly awarded
                # 409 = player already owns the monster
                if award_response.status_code in (201, 409):
                    encounter.reward_status = "DELIVERED"
                    db.commit()
                    db.refresh(encounter)
                else:
                    award_response.raise_for_status()

            except httpx.HTTPError:
                # The encounter is saved, but the reward remains PENDING.
                db.rollback()

                raise HTTPException(
                    status_code=503,
                    detail="Encounter saved, but monster reward could not be processed",
                )

        return encounter

    except HTTPException:
        raise

    except httpx.HTTPError:
        raise HTTPException(
            status_code=503,
            detail="Another service is currently unavailable",
        )

@app.get(
    "/players/{player_id}/encounters",
    response_model=list[EncounterResponse],
)
def get_encounter_history(
    player_id: int,
    authenticated_user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    if player_id <= 0:
        raise HTTPException(
            status_code=400,
            detail="Invalid player ID",
        )

    # Users can only access their own encounter history.
    if player_id != authenticated_user_id:
        raise HTTPException(
            status_code=403,
            detail="You can only access your own encounter history",
        )

    statement = (
        select(models.EncounterDB)
        .where(models.EncounterDB.player_id == authenticated_user_id)
        .order_by(models.EncounterDB.id)
    )

    return db.scalars(statement).all()


@app.get(
    "/encounters/available",
    response_model=list[AvailableEncounter],
)
def get_available_encounters():
    try:
        response = httpx.get(
            f"{MONSTER_SERVICE_URL}/monsters",
            timeout=5.0,
        )
        response.raise_for_status()

        monsters = response.json()

        return [
            AvailableEncounter(
                wild_monster_id=monster["id"],
                monster_name=monster["name"],
                monster_type=monster["type"],
                difficulty=monster["attack"] + monster["defense"],
            )
            for monster in monsters
        ]

    except httpx.HTTPError:
        raise HTTPException(
            status_code=503,
            detail="Monster Service is currently unavailable",
        )


@app.get(
    "/encounters/{encounter_id}",
    response_model=EncounterResponse,
)
def get_encounter_details(
    encounter_id: int,
    authenticated_user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    encounter = db.get(models.EncounterDB, encounter_id)

    if encounter is None:
        raise HTTPException(
            status_code=404,
            detail="Encounter not found",
        )

    # Users can only access encounters they own.
    if encounter.player_id != authenticated_user_id:
        raise HTTPException(
            status_code=403,
            detail="You can only access your own encounters",
        )

    return encounter


@app.post(
    "/encounters/{encounter_id}/retry-reward",
    response_model=EncounterResponse,
)
def retry_encounter_reward(
    encounter_id: int,
    authenticated_user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    # Find the original encounter.
    encounter = db.get(models.EncounterDB, encounter_id)

    if encounter is None:
        raise HTTPException(
            status_code=404,
            detail="Encounter not found",
        )

    # Only the encounter owner can retry the reward.
    if encounter.player_id != authenticated_user_id:
        raise HTTPException(
            status_code=403,
            detail="You can only retry rewards for your own encounters",
        )

    # Only successful encounters can receive rewards.
    if encounter.outcome != "SUCCESS":
        raise HTTPException(
            status_code=400,
            detail="Failed encounters cannot receive rewards",
        )

    # If already delivered, return the existing encounter.
    # This makes the retry endpoint safe to call again.
    if encounter.reward_status == "DELIVERED":
        return encounter

    # Only pending rewards can be retried.
    if encounter.reward_status != "PENDING":
        raise HTTPException(
            status_code=400,
            detail="This encounter does not have a pending reward",
        )

    try:
        award_response = httpx.post(
            f"{MONSTER_SERVICE_URL}/players/{authenticated_user_id}/collection",
            json={
                "monster_id": encounter.wild_monster_id
            },
            headers={
                "X-Internal-Service-Token": os.getenv(
                    "INTERNAL_SERVICE_TOKEN",
                    ""
                )
            },
            timeout=5.0,
        )

        # A new reward or an already-owned monster
        # both mean the reward is fulfilled.
        if award_response.status_code in (201, 409):
            encounter.reward_status = "DELIVERED"
            db.commit()
            db.refresh(encounter)
            return encounter

        award_response.raise_for_status()

    except httpx.HTTPError:
        # Keep the original encounter pending for another retry.
        raise HTTPException(
            status_code=503,
            detail="Reward delivery failed. The reward remains pending and can be retried.",
        )
