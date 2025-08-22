import { PrismaClient } from '@prisma/client';
import fetch from 'node-fetch';

const prisma = new PrismaClient();
const RAWG_API_KEY = process.env.RAWG_API_KEY;

async function fetchGames() {
  const response = await fetch(`https://api.rawg.io/api/games?key=${RAWG_API_KEY}&page_size=10`);
  const data = await response.json();

  for (const rawgGame of data.results) {
    const detailsRes = await fetch(`https://api.rawg.io/api/games/${rawgGame.id}?key=${RAWG_API_KEY}`);
    const gameDetails = await detailsRes.json();

    const achievementRes = await fetch(`https://api.rawg.io/api/games/${rawgGame.id}/achievements?key=${RAWG_API_KEY}`);
    const achievementData = await achievementRes.json();

    await prisma.game.create({
      data: {
        title: gameDetails.name,
        slug: gameDetails.slug,
        description: gameDetails.description_raw,
        coverImage: gameDetails.background_image,
        background: gameDetails.background_image_additional,
        released: gameDetails.released ? new Date(gameDetails.released) : null,
        website: gameDetails.website,
        metacritic: gameDetails.metacritic,
        rating: gameDetails.rating,
        ratingsCount: gameDetails.ratings_count,
        platforms: gameDetails.platforms.map(p => p.platform.name),
        developers: gameDetails.developers.map(d => d.name),
        publishers: gameDetails.publishers.map(p => p.name),
        esrbRating: gameDetails.esrb_rating?.name ?? null,
        genres: {
        create: gameDetails.genres.map(g => ({
            genre: {
            connectOrCreate: {
                where: { name: g.name },
                create: { name: g.name }
            }
            }
        }))
        },
        achievements: {
        create: achievementData.results.map((a) => ({
            name: a.name || "Unknown",
            description: a.description || "",
            image: a.image,
            percent: parseFloat(a.percent) || null,
        })),
        },
    },
});

    console.log(`✅ Added ${gameDetails.name}`);
  }

  await prisma.$disconnect();
}

fetchGames();
