import asyncio
import sys

sys.path.insert(0, '/app')

from app.database import AsyncSessionLocal
from app.models import User, Registration, StatusHistory, Task
from sqlalchemy.future import select
from sqlalchemy import delete

async def delete_users():
    async with AsyncSessionLocal() as db:
        query = select(User).where(
            User.name.ilike('%jannashin%') |
            User.name.ilike('%gourav%') |
            User.name.ilike('%shreya%')
        )
        res = await db.execute(query)
        users = res.scalars().all()
        
        if not users:
            print("No users found matching those names.")
            return

        user_ids = [u.id for u in users]
        print(f"Found {len(user_ids)} users to delete: {[u.name for u in users]}")

        await db.execute(delete(Task).where(Task.assignee_id.in_(user_ids)))
        
        res_regs = await db.execute(select(Registration).where(Registration.user_id.in_(user_ids)))
        registrations = res_regs.scalars().all()
        reg_ids = [r.id for r in registrations]
        
        if reg_ids:
            await db.execute(delete(StatusHistory).where(StatusHistory.registration_id.in_(reg_ids)))
            await db.execute(delete(Registration).where(Registration.id.in_(reg_ids)))

        await db.execute(delete(StatusHistory).where(StatusHistory.actor_id.in_(user_ids)))
        
        await db.execute(delete(User).where(User.id.in_(user_ids)))
        
        await db.commit()
        print("Successfully deleted users and associated data.")

if __name__ == "__main__":
    asyncio.run(delete_users())
