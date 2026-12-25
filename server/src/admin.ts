import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';
import { PrismaClient } from '../generated/prisma/client';

/**
 * Makes somebody an administrator, or an ordinary member again with "off".
 * Only whoever has the server can do it; the site has no way to.
 */
async function main([email, off]: string[]) {
  if (!email || (off && off !== 'off')) {
    throw new Error('Usage: npm run admin -- anna@example.com [off]');
  }
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    const { count } = await prisma.user.updateMany({
      where: { email: email.toLowerCase() },
      // An administrator who is blocked could not log in
      data: off ? { isAdmin: false } : { isAdmin: true, blockedAt: null },
    });
    if (!count) throw new Error(`${email} has no account. Register first.`);
    console.log(
      `${email} is ${off ? 'an ordinary member' : 'an administrator'} now.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main(process.argv.slice(2)).catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
