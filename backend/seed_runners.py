import asyncio
import random
import sys
from datetime import timedelta, datetime, timezone

sys.path.insert(0, '/app')

from app.database import AsyncSessionLocal
from app.models import User, RoleEnum, StatusEnum, Event, Registration
from app.modules.auth.utils import get_password_hash
from sqlalchemy.future import select

hashed_pwd = get_password_hash("password123")

names = ["Alice", "Bob", "Charlie", "David", "Eve", "Frank", "Grace", "Heidi", "Ivan", "Judy", "Mallory", "Nina", "Oscar", "Peggy", "Trent", "Victor", "Walter", "Zoe"]
distances = ["5k", "10k", "21k", "42k"]
statuses = [StatusEnum.registered, StatusEnum.approved, StatusEnum.confirmed, StatusEnum.bib_collected, StatusEnum.certified]

async def seed():
    async with AsyncSessionLocal() as db:
        # Get or create event
        res = await db.execute(select(Event).where(Event.id == 1))
        event = res.scalars().first()
        if not event:
            event = Event(
                id=1,
                name="Nexus City Marathon 2026",
                date=datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=30),
                location="Nexus City Park",
                distances=["5k", "10k", "21k", "42k"],
            )
            db.add(event)
            await db.commit()
            await db.refresh(event)

        # Create 20 random runners
        for i in range(25):
            name = random.choice(names) + f" {random.randint(100, 999)}"
            email = f"runner{random.randint(10000, 99999)}@example.com"
            user = User(
                name=name,
                email=email,
                phone=f"+1555{random.randint(1000000, 9999999)}",
                hashed_password=hashed_pwd,
                role=RoleEnum.participant
            )
            db.add(user)
            await db.flush()

            status = random.choice(statuses)
            distance = random.choice(distances)
            
            reg = Registration(
                user_id=user.id,
                event_id=event.id,
                distance=distance,
                tshirt_size=random.choice(["S", "M", "L", "XL"]),
                emergency_contact="+15550000000",
                status=status
            )

            if status in [StatusEnum.bib_collected, StatusEnum.certified]:
                reg.bib_number = str(random.randint(1000, 9999))
            
            if status == StatusEnum.certified:
                hours = 0 if distance == "5k" else (1 if distance == "10k" else (2 if distance == "21k" else 3))
                minutes = random.randint(20, 59)
                seconds = random.randint(0, 59)
                reg.finish_time = timedelta(hours=hours, minutes=minutes, seconds=seconds)

            db.add(reg)
            
        await db.commit()
        print("Successfully seeded 25 participants at various stages.")

if __name__ == "__main__":
    asyncio.run(seed())
