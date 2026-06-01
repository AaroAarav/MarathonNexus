import asyncio
from sqlalchemy.future import select
from datetime import datetime, timezone

from app.database import AsyncSessionLocal
from app.models import Event, User, RoleEnum, Registration, StatusEnum, Task
from app.modules.auth.utils import get_password_hash
from app.config import settings

async def seed():
    async with AsyncSessionLocal() as session:
        # Seed Event
        result = await session.execute(select(Event).where(Event.id == 1))
        event = result.scalars().first()
        if not event:
            print("Seeding default event...")
            event = Event(
                name="Annual City Marathon",
                date=datetime.now(timezone.utc).replace(tzinfo=None),
                location="City Center",
                distances=["5k", "10k", "21k", "42k"],
                faq=[{"q": "What time?", "a": "6 AM"}],
                sponsor_tiers={"gold": 5000}
            )
            session.add(event)
        
        # Seed Organizer Admin
        result = await session.execute(select(User).where(User.email == settings.organizer_email))
        admin = result.scalars().first()
        if not admin:
            admin = User(
                name="Admin", email=settings.organizer_email, phone="0000000000",
                hashed_password=get_password_hash(settings.organizer_password), role=RoleEnum.organizer
            )
            session.add(admin)

        # Seed Volunteers
        volunteers_data = [
            ("Volunteer 1", "volunteer@marathon.local", "volunteer123"),
            ("Volunteer 2", "volunteer2@marathon.local", "volunteer123"),
            ("Volunteer 3", "volunteer3@marathon.local", "volunteer123"),
        ]
        
        # Add 10 more volunteers dynamically
        for i in range(4, 14):
            volunteers_data.append((f"Extra Vol {i}", f"vol{i}@marathon.local", "volunteer123"))
        
        volunteer_ids = {}
        for name, email, pwd in volunteers_data:
            result = await session.execute(select(User).where(User.email == email))
            vol = result.scalars().first()
            if not vol:
                vol = User(name=name, email=email, phone="1111111111", hashed_password=get_password_hash(pwd), role=RoleEnum.volunteer)
                session.add(vol)
                await session.flush()
            volunteer_ids[email] = vol.id

        # Seed Participants
        runners_data = [
            ("Speedy Runner", "runner@marathon.local", "runner123"),
            ("Marathon John", "john@marathon.local", "runner123"),
            ("Fast Jane", "jane@marathon.local", "runner123"),
        ]
        
        participant_ids = []
        for name, email, pwd in runners_data:
            result = await session.execute(select(User).where(User.email == email))
            part = result.scalars().first()
            if not part:
                part = User(name=name, email=email, phone="2222222222", hashed_password=get_password_hash(pwd), role=RoleEnum.participant)
                session.add(part)
                await session.flush()
            participant_ids.append(part.id)
        
        await session.commit()

        # Seed Dummy Registrations for all runners
        for pid in participant_ids:
            if pid:
                result = await session.execute(select(Registration).where(Registration.user_id == pid))
                reg = result.scalars().first()
                if not reg:
                    reg = Registration(
                        user_id=pid, event_id=1, distance="21k", tshirt_size="M", emergency_contact="1234567890", status=StatusEnum.registered
                    )
                    session.add(reg)

        # Seed Dummy Tasks
        import random
        task_titles = ["Distribute T-Shirts at Booth A", "Set up finish line barriers", "Guide runners to start line", "Hand out water cups at 5k", "Manage VIP lounge", "Check-in participants", "Distribute medals"]
        categories = ["Logistics", "T-Shirt", "BIB", "Sponsors", "Volunteers"]
        
        for email, vid in volunteer_ids.items():
            result = await session.execute(select(Task).where(Task.assignee_id == vid))
            tasks = result.scalars().all()
            if not tasks:
                # Assign 1 to 3 random tasks to each volunteer
                num_tasks = random.randint(1, 3)
                for _ in range(num_tasks):
                    session.add(Task(title=random.choice(task_titles), category=random.choice(categories), assignee_id=vid, status="To Do"))

        await session.commit()
        print("Seeding complete.")

if __name__ == "__main__":
    asyncio.run(seed())
