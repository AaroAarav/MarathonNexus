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
names = ["Yvonne", "Xander", "William", "Victoria", "Uma", "Tom", "Sarah", "Rick", "Quinn", "Paul"]
distances = ["5k", "10k", "21k", "42k"]

async def seed():
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(Event).where(Event.id == 1))
        event = res.scalars().first()
        
        count = 0
        for dist in distances:
            for _ in range(3): # adding 3 to be safe and ensure variety
                name = random.choice(names) + f" {random.randint(100, 999)}"
                email = f"finisher{random.randint(10000, 99999)}@example.com"
                user = User(
                    name=name,
                    email=email,
                    phone=f"+1555{random.randint(1000000, 9999999)}",
                    hashed_password=hashed_pwd,
                    role=RoleEnum.participant
                )
                db.add(user)
                await db.flush()

                reg = Registration(
                    user_id=user.id,
                    event_id=event.id,
                    distance=dist,
                    tshirt_size=random.choice(["S", "M", "L", "XL"]),
                    emergency_contact="+15550000000",
                    status=StatusEnum.certified,
                    bib_number=str(random.randint(1000, 9999))
                )

                hours = 0 if dist == "5k" else (1 if dist == "10k" else (2 if dist == "21k" else 3))
                minutes = random.randint(20, 59)
                seconds = random.randint(0, 59)
                reg.finish_time = timedelta(hours=hours, minutes=minutes, seconds=seconds)

                db.add(reg)
                count += 1
                
        await db.commit()
        print(f"Successfully seeded {count} specific finishers.")

if __name__ == "__main__":
    asyncio.run(seed())
