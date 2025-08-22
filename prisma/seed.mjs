import pkg from '@prisma/client';
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

async function main() {
  const action = await prisma.genre.upsert({
    where: { name: 'Action' },
    update: {},
    create: { name: 'Action' }
  });

  const rpg = await prisma.genre.upsert({
    where: { name: 'RPG' },
    update: {},
    create: { name: 'RPG' }
  });

const game = await prisma.game.create({
  data: {
    title: "The Witcher 3: Wild Hunt",
    releaseDate: new Date("2015-05-19T00:00:00.000Z"),
    achievements: {
      create: [
        {
          title: "Lilac and Gooseberries",
          description: "Find Yennefer of Vengerberg."
        },
        {
          title: "Kaer Morhen Trained",
          description: "Complete the tutorial."
        }
      ]
    }
  }
});

  await prisma.gameGenre.createMany({
    data: [
      { gameId: game.id, genreId: action.id },
      { gameId: game.id, genreId: rpg.id }
    ]
  });

  console.log(`✅ Seeded game: ${game.title}`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
