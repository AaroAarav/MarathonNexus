import asyncio
import random
import sys
import os

# Ensure the app module can be imported
sys.path.insert(0, '/app')

from app.database import AsyncSessionLocal
from app.models import User, RoleEnum

domains_list = ['Logistics', 'Medical', 'Water Station', 'Route Management', 'BIB Distribution']

async def main():
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(User).where(User.role == RoleEnum.volunteer))
        users = res.scalars().all()
        count = 0
        for user in users:
            if not user.domains:
                user.domains = random.sample(domains_list, k=random.randint(1, 3))
                count += 1
        await db.commit()
        print(f"Updated {count} volunteers with random domains")

if __name__ == "__main__":
    from sqlalchemy.future import select
    asyncio.run(main())
