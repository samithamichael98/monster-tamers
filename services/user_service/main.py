from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
    status,
    Response,
    UploadFile,
    File,
    Header,
)
from sqlalchemy.orm import Session
from io import BytesIO
from PIL import Image

import os
import httpx

from services.user_service.database import Base, engine, get_db
from services.user_service import models
from services.user_service.schemas import (
    UserCreate,
    UserResponse,
    UserLogin,
    TokenResponse,
)
from services.user_service.security import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user_id,
)


# =========================================================
# SERVICE URLS
# =========================================================

MONSTER_SERVICE_URL = os.getenv(
    "MONSTER_SERVICE_URL",
    "https://localhost:8002",
)

TEAM_SERVICE_URL = os.getenv(
    "TEAM_SERVICE_URL",
    "https://localhost:8003",
)

ENCOUNTER_SERVICE_URL = os.getenv(
    "ENCOUNTER_SERVICE_URL",
    "https://localhost:8004",
)

STARTER_MONSTERS_ENDPOINT = f"{MONSTER_SERVICE_URL}/players"


# =========================================================
# FASTAPI APPLICATION
# =========================================================

app = FastAPI(
    title="Myth.exe - User Service",
    description="Handles player registration, login and authentication.",
    version="1.0.0",
)

if os.getenv("TESTING") != "1":
    Base.metadata.create_all(bind=engine)


# =========================================================
# HEALTH CHECK
# =========================================================

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "user-service",
    }


@app.get("/static/monsters/{image_filename}")
async def monster_image_proxy(image_filename: str):
    target_url = f"{SERVICE_URLS['monsters']}/static/monsters/{image_filename}"

    try:
        async with httpx.AsyncClient(
            timeout=30.0,
            verify="/app/gateway/certs/services-ca-bundle.crt",
        ) as client:
            upstream_response = await client.get(target_url)

        return Response(
            content=upstream_response.content,
            status_code=upstream_response.status_code,
            media_type=upstream_response.headers.get("content-type"),
        )

    except httpx.RequestError:
        return Response(
            content='{"detail":"Monster image service unavailable"}',
            status_code=502,
            media_type="application/json",
        )


# =========================================================
# REGISTER
# =========================================================

@app.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_user(
    user: UserCreate,
    db: Session = Depends(get_db),
):
    existing_user = (
        db.query(models.UserDB)
        .filter(
            (models.UserDB.username == user.username)
            | (models.UserDB.email == user.email)
        )
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Username or email already registered",
        )

    new_user = models.UserDB(
        username=user.username,
        email=user.email,
        password_hash=hash_password(user.password),
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    try:
        response = httpx.post(
            f"{STARTER_MONSTERS_ENDPOINT}/{new_user.id}/starter-collection",
            timeout=5.0,
        )

        response.raise_for_status()

    except httpx.HTTPError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Account created, but starter monsters could not "
                "be assigned. Please contact support."
            ),
        )

    return new_user


# =========================================================
# RETRY STARTER COLLECTION
# =========================================================

@app.post("/me/starter-collection")
def retry_starter_collection(
    user_id: int = Depends(get_current_user_id),
):
    try:
        response = httpx.post(
            f"{STARTER_MONSTERS_ENDPOINT}/{user_id}/starter-collection",
            timeout=5.0,
        )

        response.raise_for_status()

        return {
            "message": "Starter collection assigned successfully",
            "player_id": user_id,
            "collection": response.json(),
        }

    except httpx.HTTPError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Monster Service is currently unavailable. "
                "Please try again."
            ),
        )


# =========================================================
# UPLOAD PROFILE IMAGE
# =========================================================

@app.post("/me/profile-image")
async def upload_profile_image(
    file: UploadFile = File(...),
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB

    allowed_types = {
        "image/jpeg",
        "image/png",
        "image/webp",
    }

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Only JPEG, PNG, and WebP images are allowed.",
        )

    image_bytes = await file.read(MAX_FILE_SIZE + 1)

    if len(image_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Image must be smaller than 5 MB.",
        )

    # Validate the actual image content
    try:
        image = Image.open(BytesIO(image_bytes))

        allowed_formats = {
            "JPEG": "image/jpeg",
            "PNG": "image/png",
            "WEBP": "image/webp",
        }

        actual_format = image.format

        if actual_format not in allowed_formats:
            raise HTTPException(
                status_code=400,
                detail="Unsupported image format.",
            )

        if allowed_formats[actual_format] != file.content_type:
            raise HTTPException(
                status_code=400,
                detail="Image format does not match uploaded file type.",
            )

        image.verify()

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a valid image.",
        )

    current_user = (
        db.query(models.UserDB)
        .filter(models.UserDB.id == user_id)
        .first()
    )

    if current_user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    # Store the image directly in PostgreSQL
    current_user.profile_image = image_bytes
    current_user.profile_image_type = file.content_type

    db.commit()

    return {
        "message": "Profile image uploaded successfully.",
    }


# =========================================================
# GET PROFILE IMAGE
# =========================================================

@app.get("/me/profile-image")
def get_profile_image(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    current_user = (
        db.query(models.UserDB)
        .filter(models.UserDB.id == user_id)
        .first()
    )

    if current_user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    if current_user.profile_image is None:
        raise HTTPException(
            status_code=404,
            detail="No profile image uploaded.",
        )

    return Response(
        content=current_user.profile_image,
        media_type=current_user.profile_image_type or "image/jpeg",
    )


# =========================================================
# DELETE PROFILE IMAGE
# =========================================================

@app.delete("/me/profile-image")
def delete_profile_image(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    current_user = (
        db.query(models.UserDB)
        .filter(models.UserDB.id == user_id)
        .first()
    )

    if current_user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    current_user.profile_image = None
    current_user.profile_image_type = None

    db.commit()

    return {
        "message": "Profile image removed successfully.",
    }


# =========================================================
# LOGIN
# =========================================================

@app.post("/login", response_model=TokenResponse)
def login_user(
    user: UserLogin,
    db: Session = Depends(get_db),
):
    existing_user = (
        db.query(models.UserDB)
        .filter(models.UserDB.username == user.username)
        .first()
    )

    if not existing_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )

    if not verify_password(
        user.password,
        existing_user.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )

    access_token = create_access_token(existing_user.id)

    return {
        "access_token": access_token,
        "token_type": "bearer",
    }


# =========================================================
# GET USER PROFILE
# =========================================================

@app.get("/me", response_model=UserResponse)
def get_my_profile(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    current_user = (
        db.query(models.UserDB)
        .filter(models.UserDB.id == user_id)
        .first()
    )

    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    return current_user


# =========================================================
# GET PLAYER PROGRESS
# =========================================================

@app.get("/me/progress")
def get_my_progress(
    user_id: int = Depends(get_current_user_id),
    authorization: str = Header(...),
    db: Session = Depends(get_db),
):
    current_user = (
        db.query(models.UserDB)
        .filter(models.UserDB.id == user_id)
        .first()
    )

    if current_user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found",
        )

    try:
        collection_response = httpx.get(
            f"{MONSTER_SERVICE_URL}/players/{user_id}/collection",
            timeout=5.0,
        )

        collection_response.raise_for_status()

        teams_response = httpx.get(
            f"{TEAM_SERVICE_URL}/players/{user_id}/teams",
            timeout=5.0,
        )

        teams_response.raise_for_status()

        encounters_response = httpx.get(
            f"{ENCOUNTER_SERVICE_URL}/players/{user_id}/encounters",
             headers={"Authorization": authorization},
            timeout=5.0,
        )

        encounters_response.raise_for_status()

        monsters_response = httpx.get(
            f"{MONSTER_SERVICE_URL}/monsters",
            timeout=5.0,
        )

        monsters_response.raise_for_status()

    except httpx.HTTPError:
        raise HTTPException(
            status_code=503,
            detail="A required service is currently unavailable",
        )

    monsters = monsters_response.json()
    encounters = encounters_response.json()

    defeated_monsters = {
        encounter["wild_monster_id"]
        for encounter in encounters
        if encounter["outcome"] == "SUCCESS"
    }

    completed = len(
        defeated_monsters.intersection(
            {monster["id"] for monster in monsters}
        )
    )

    return {
        "player": {
            "id": current_user.id,
            "username": current_user.username,
            "email": current_user.email,
        },
        "collection": collection_response.json(),
        "teams": teams_response.json(),
        "encounters": encounters,
        "progress": f"{completed}/{len(monsters)}",
    }