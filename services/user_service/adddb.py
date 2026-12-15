from sqlalchemy import text
from database import engine


def update_database():
    with engine.begin() as connection:
        connection.execute(text("""
            ALTER TABLE users
            ADD COLUMN IF NOT EXISTS profile_image BYTEA;
        """))

        connection.execute(text("""
            ALTER TABLE users
            ADD COLUMN IF NOT EXISTS profile_image_type VARCHAR(50);
        """))

    print("✅ Profile image columns added successfully!")


if __name__ == "__main__":
    update_database()