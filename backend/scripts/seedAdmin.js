import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import 'dotenv/config';

const prisma = new PrismaClient();

const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

if (!email || !password) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD env vars.');
  process.exit(1);
}

const run = async () => {
  const hash = await bcrypt.hash(password, 10);
  const user = await prisma.user.upsert({
    where: { email },
    update: { role: 'ADMIN', password: hash },
    create: { email, password: hash, role: 'ADMIN' },
  });
  console.log('Admin ready:', user.email);
  process.exit(0);
};

run().catch(e => { console.error(e); process.exit(1); });
