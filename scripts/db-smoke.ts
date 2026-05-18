import { prisma } from '../src/lib/db/prisma';

async function main() {
  const nba = await prisma.league.upsert({
    where: { code: 'NBA' },
    update: {},
    create: {
      code: 'NBA',
      name: 'National Basketball Association',
      colors: { primary: '#C8102E', secondary: '#1D428A' },
    },
  });
  console.log('NBA league row:', nba);

  const tableCheck = await prisma.$queryRawUnsafe<{ count: bigint }[]>(
    `SELECT count(*)::bigint AS count FROM pg_extension WHERE extname = 'pg_trgm'`,
  );
  console.log('pg_trgm installed:', Number(tableCheck[0]?.count ?? 0) === 1);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
