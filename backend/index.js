import express from "express";
import cors from "cors";
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireAdmin } from './middleware/auth.js';

import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
const JWT_SECRET = process.env.JWT_SECRET || 'secret-key';

const app = express();
const prisma = new PrismaClient();
const PORT = 3001;

const RAWG_KEY = process.env.RAWG_API_KEY;
const RAWG_BASE = 'https://api.rawg.io/api';

import 'dotenv/config'; 

function esrbLabelToEnum(label) {
  if (!label) return undefined;
  const m = {
    'Early Childhood': 'EARLY_CHILDHOOD',
    'Everyone': 'EVERYONE',
    'Everyone 10+': 'EVERYONE_10_PLUS',
    'Teen': 'TEEN',
    'Mature': 'MATURE',
    'Adults Only': 'ADULTS_ONLY',
    'Rating Pending': 'RATING_PENDING',
  };
  return m[label] || label.toUpperCase().replace(/\s|\+/g, '_');
}

app.use(cors());
app.use(express.json());

app.get("/api/games", async (req, res) => {
  try {
    const { search } = req.query;

    const games = await prisma.game.findMany({
      where: {
        title: {
          contains: search || '',
          mode: 'insensitive',
        },
      },
      include: {
        genres: true,
      },
    });

    const formattedGames = games.map((game) => ({
      ...game,
      genres: game.genres.map((g) => g.genre),
    }));

    res.json(formattedGames);
  } catch (err) {
    console.error("Error fetching games:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/api/games/:id", async (req, res) => {
  try {
    const gameId = parseInt(req.params.id);
    const game = await prisma.game.findUnique({
      where: { id: gameId },
      include: {
        achievements: true,
        genres: {
          include: {
            genre: true 
          }
        }
      },
    });
    if (!game) return res.status(404).json({ error: "Game not found" });

    res.json(game);
  } catch (err) {
    console.error("Error fetching game by ID:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.listen(PORT, () => {
  console.log(`✅ API server running on http://localhost:${PORT}`);
});


app.post('/api/register', async (req, res) => {
  const { email, password } = req.body;

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({
      data: { email, password: hashedPassword },
    });

    const token = jwt.sign({ id: newUser.id, role: newUser.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

    res.json({ token });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/games/:id/reviews', async (req, res) => {
  const gameId = parseInt(req.params.id);

  try {
    const reviews = await prisma.review.findMany({
      where: { gameId },
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    });

    res.json(reviews);
  } catch (err) {
    console.error('Error fetching reviews:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/games/:id/reviews', authenticateToken, async (req, res) => {
  try {
    const gameId = Number(req.params.id);
    const userId = Number(req.user?.id);
    const { content, comment, rating } = req.body;

    if (!userId) return res.status(401).json({ error: 'Unauthorized' });
    if (!Number.isFinite(gameId)) return res.status(400).json({ error: 'Invalid game id' });

    const text = (comment ?? content ?? '').trim();
    if (!text) return res.status(400).json({ error: 'Content is required' });

    const parsedRating = Number(rating);
    if (!Number.isFinite(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return res.status(400).json({ error: 'Rating must be 1–5' });
    }

    const game = await prisma.game.findUnique({ where: { id: gameId } });
    if (!game) return res.status(404).json({ error: 'Game not found' });

    const review = await prisma.review.create({
      data: {
        comment: text,
        rating: parsedRating,
        game: { connect: { id: gameId } },
        user: { connect: { id: userId } },
      },
      include: {
        user: { select: { id: true, username: true, avatar: true } },
      },
    });

    res.status(201).json(review);
  } catch (err) {
    console.error('Create review error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});


app.post('/api/user-games', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const { gameId } = req.body;

  try {
    const userGame = await prisma.userGame.create({
      data: {
        user: { connect: { id: userId } },
        game: { connect: { id: gameId } },
      },
    });

    res.json(userGame);
  } catch (err) {
    console.error('Error adding game to user:', err);
    res.status(500).json({ error: 'Failed to add game to user' });
  }
});

app.get('/api/user-games', authenticateToken, async (req, res) => {
  const userId = req.user.id;

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        userGames: {
          include: {
            game: true
          }
        }
      }
    });

    if (!user) return res.status(404).json({ error: 'User not found' });

    const games = user.userGames.map((entry) => entry.game);
    res.json(games);
  } catch (err) {
    console.error('Error fetching user games:', err);
    res.status(500).json({ error: 'Failed to fetch user games' });
  }
});


app.get('/api/profile', authenticateToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { reviews: true, userGames: true },
    });

    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
      id: user.id,
      email: user.email,
      username: user.username,
      avatar: user.avatar,
      role: user.role,                         
      createdAt: user.createdAt,
      totalGames: user.userGames.length,
      totalReviews: user.reviews.length,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
});


app.delete('/api/user-games', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const { gameId } = req.body;

  try {
    await prisma.userGame.deleteMany({
      where: {
        userId,
        gameId,
      },
    });

    res.json({ message: 'Game removed from user list' });
  } catch (err) {
    console.error('Error removing game from user:', err);
    res.status(500).json({ error: 'Failed to remove game from user list' });
  }
});

app.get('/api/games/:id/achievements/:achid', async (req, res) => {
  try {
    const gameId = parseInt(req.params.id);
    const achid = parseInt(req.params.achid);

    const achievement = await prisma.achievement.findFirst({
      where: { id: achid, gameId },
    });

    if (!achievement) return res.status(404).json({ error: 'Achievement not found' });
    res.json(achievement);
  } catch (err) {
    console.error('Error fetching achievement:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/achievements/:achid/notes', async (req, res) => {
  try {
    const achid = parseInt(req.params.achid);
    const notes = await prisma.achievementNote.findMany({
      where: { achievementId: achid },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, username: true, avatar: true } },
      },
    });
    res.json(notes);
  } catch (err) {
    console.error('Error fetching notes:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/achievements/:achid/notes', authenticateToken, async (req, res) => {
  try {
    const achid = parseInt(req.params.achid);
    const userId = req.user.id;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Content is required' });
    }

    const note = await prisma.achievementNote.create({
      data: { content: content.trim(), userId, achievementId: achid },
    });

    res.status(201).json(note);
  } catch (err) {
    console.error('Error creating note:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/achievements/:achid/notes/:noteId', authenticateToken, async (req, res) => {
  try {
    const noteId = parseInt(req.params.noteId);
    const userId = req.user.id;
    const { content } = req.body;

    const note = await prisma.achievementNote.findUnique({ where: { id: noteId } });
    if (!note) return res.status(404).json({ error: 'Note not found' });
    if (note.userId !== userId) return res.status(403).json({ error: 'Forbidden' });

    const updated = await prisma.achievementNote.update({
      where: { id: noteId },
      data: { content: content?.trim() ?? note.content },
    });

    res.json(updated);
  } catch (err) {
    console.error('Error updating note:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/achievements/:achid/notes/:noteId', authenticateToken, async (req, res) => {
  try {
    const noteId = parseInt(req.params.noteId);
    const userId = req.user.id;

    const note = await prisma.achievementNote.findUnique({ where: { id: noteId } });
    if (!note) return res.status(404).json({ error: 'Note not found' });
    if (note.userId !== userId) return res.status(403).json({ error: 'Forbidden' });

    await prisma.achievementNote.delete({ where: { id: noteId } });
    res.json({ ok: true });
  } catch (err) {
    console.error('Error deleting note:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/profile/password', authenticateToken, async (req, res) => {
  try {
    const userId = req.user?.id;            
    const { oldPassword, newPassword } = req.body;

    if (!userId) return res.status(401).json({ error: 'Unauthorized' });
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ error: 'oldPassword and newPassword are required' });
    }

    const user = await prisma.user.findUnique({ where: { id: Number(userId) } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const ok = await bcrypt.compare(oldPassword, user.password || '');
    if (!ok) return res.status(400).json({ error: 'Old password is incorrect' });

    const hashed = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: Number(userId) },
      data: { password: hashed },
    });

    res.json({ ok: true });
  } catch (e) {
    console.error('Password change error:', e);
    res.status(400).json({ error: 'Could not change password' });
  }
});


app.put('/api/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const data = {};
    if (typeof req.body.username === 'string') data.username = req.body.username.trim();
    if (typeof req.body.email === 'string') data.email = req.body.email.trim();

    const updated = await prisma.user.update({
      where: { id: Number(userId) },
      data,
    });

    res.json(updated);
  } catch (e) {
    console.error('Profile update error:', e);
    res.status(400).json({ error: 'Could not update profile' });
  }
});


const ADMIN_MODELS = {
  users: 'user',
  games: 'game',
  achievements: 'achievement',
  reviews: 'review',
  notes: 'achievementNote',
};

const getModel = (key) => prisma[ADMIN_MODELS[key]];

app.get('/api/admin/:model', authenticateToken, requireAdmin, async (req, res) => {
  const model = getModel(req.params.model);
  if (!model) return res.status(404).json({ error: 'Unknown model' });

  const take = Math.min(Number(req.query.take ?? 25), 100);
  const skip = Number(req.query.skip ?? 0);
  const q = (req.query.q ?? '').toString().trim();

  const where = q
    ? {
        OR: [
          { id: isNaN(+q) ? undefined : +q },
          { name: { contains: q, mode: 'insensitive' } },
          { title: { contains: q, mode: 'insensitive' } },
          { email: { contains: q, mode: 'insensitive' } },
          { username: { contains: q, mode: 'insensitive' } },
        ].filter(Boolean),
      }
    : {};

  const includeMap = {
    achievements: { game: { select: { id: true, title: true } } },
    reviews:      { 
      game: { select: { id: true, title: true } }, 
      user: { select: { id: true, username: true, email: true } } 
    },
    notes:        { 
      achievement: { select: { id: true, name: true } }, 
      user: { select: { id: true, username: true, email: true } } 
    },
    games:        { 
      genres: { include: { genre: true } },   
    },
  };

  const [items, total] = await Promise.all([
    model.findMany({
      where,
      take,
      skip,
      orderBy: { id: 'desc' },
      include: includeMap[req.params.model] || undefined,
    }),
    model.count({ where }),
  ]);

  res.json({ items, total, take, skip });
});


app.post('/api/admin/:model', authenticateToken, requireAdmin, async (req, res) => {
  const model = getModel(req.params.model);
  if (!model) return res.status(404).json({ error: 'Unknown model' });

  try {
    if (req.params.model === 'users' || req.params.model === 'user') {
      const raw = typeof req.body.password === 'string' ? req.body.password.trim() : '';
      if (!raw) {
        return res.status(400).json({ error: 'Password is required' });
      }
      if (!raw.startsWith('$2a$') && !raw.startsWith('$2b$')) {
        req.body.password = await bcrypt.hash(raw, 10);
      }
    }

    const created = await model.create({ data: req.body });
    res.status(201).json(created);
  } catch (e) {
    res.status(400).json({ error: 'Invalid data' });
  }
});

app.get('/api/admin/:model/:id', authenticateToken, requireAdmin, async (req, res) => {
  const model = getModel(req.params.model);
  if (!model) return res.status(404).json({ error: 'Unknown model' });
  const item = await model.findUnique({ where: { id: Number(req.params.id) } });
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json(item);
});

app.put('/api/admin/:model/:id', authenticateToken, requireAdmin, async (req, res) => {
  const model = getModel(req.params.model);
  if (!model) return res.status(404).json({ error: 'Unknown model' });

  try {
    if (req.params.model === 'users' || req.params.model === 'user') {
      const raw = typeof req.body.password === 'string' ? req.body.password.trim() : '';
      if (!raw) {
        delete req.body.password;
      } else if (!raw.startsWith('$2a$') && !raw.startsWith('$2b$')) {
        req.body.password = await bcrypt.hash(raw, 10);
      }
    }

    const updated = await model.update({
      where: { id: Number(req.params.id) },
      data: req.body,
    });
    res.json(updated);
  } catch (e) {
    res.status(400).json({ error: 'Invalid update' });
  }
});


app.delete('/api/admin/:model/:id', authenticateToken, requireAdmin, async (req, res) => {
  const model = getModel(req.params.model);
  if (!model) return res.status(404).json({ error: 'Unknown model' });

  const id = Number(req.params.id);

  try {
    if (req.params.model === 'users' || req.params.model === 'user') {
      await prisma.$transaction([
        prisma.userAchievement.deleteMany({ where: { userId: id } }),
        prisma.review.deleteMany({ where: { userId: id } }),
        prisma.userGame.deleteMany({ where: { userId: id } }),
        prisma.achievementNote?.deleteMany
          ? prisma.achievementNote.deleteMany({ where: { userId: id } })
          : Promise.resolve(),
        prisma.user.delete({ where: { id } }),
      ]);
      return res.json({ ok: true });
    }

    await model.delete({ where: { id } });
    res.json({ ok: true });
  } catch (e) {
    console.error('Admin delete error:', e);
    res.status(400).json({ error: 'Invalid delete' });
  }
});




app.get('/api/options/games', async (req, res) => {
  const q = (req.query.search || '').trim();
  try {
    const games = await prisma.game.findMany({
      where: q ? { title: { contains: q, mode: 'insensitive' } } : {},
      select: { id: true, title: true },
      take: 50,
      orderBy: { title: 'asc' },
    });
    res.json(games.map(g => ({ id: g.id, label: g.title })));
  } catch (e) {
    console.error('options/games error', e);
    res.status(500).json({ error: 'Failed to load games' });
  }
});

app.get('/api/options/users', async (req, res) => {
  const q = (req.query.search || '').trim();
  try {
    const users = await prisma.user.findMany({
      where: q ? { email: { contains: q, mode: 'insensitive' } } : {},
      select: { id: true, email: true },
      take: 50,
      orderBy: { email: 'asc' },
    });
    res.json(users.map(u => ({ id: u.id, label: u.email })));
  } catch (e) {
    console.error('options/users error', e);
    res.status(500).json({ error: 'Failed to load users' });
  }
});

app.get('/api/options/achievements', async (req, res) => {
  const gameId = Number(req.query.gameId);
  if (!gameId) return res.status(400).json({ error: 'gameId is required' });

  try {
    const items = await prisma.achievement.findMany({
      where: { gameId },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
    res.json(items.map(a => ({ id: a.id, label: a.name })));
  } catch (e) {
    console.error('options/achievements error', e);
    res.status(500).json({ error: 'Failed to load achievements' });
  }
});

app.get('/api/options/achievements-all', async (req, res) => {
  const q = (req.query.search || '').trim();
  try {
    const items = await prisma.achievement.findMany({
      where: q ? { name: { contains: q, mode: 'insensitive' } } : {},
      select: { id: true, name: true },
      take: 100,
      orderBy: { name: 'asc' },
    });
    res.json(items.map(a => ({ id: a.id, label: a.name })));
  } catch (e) {
    console.error('options/achievements-all error', e);
    res.status(500).json({ error: 'Failed to load achievements' });
  }
});

app.get('/api/rawg/search', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const RAWG_KEY = process.env.RAWG_API_KEY;
    if (!RAWG_KEY) return res.status(500).json({ error: 'RAWG_API_KEY is missing on server' });

    const q = String(req.query.q || '').trim();
    const limit = Math.min(Number(req.query.limit || 10), 40);
    if (!q || q.length < 2) return res.json({ items: [] });

    const url = `https://api.rawg.io/api/games?key=${encodeURIComponent(RAWG_KEY)}&search=${encodeURIComponent(q)}&page_size=${limit}`;
    const r = await fetch(url);
    if (!r.ok) {
      const body = await r.text().catch(() => '');
      return res.status(502).json({ error: 'RAWG search failed', detail: body.slice(0, 300) });
    }
    const json = await r.json();

    const items = (json.results || []).map(g => ({
      rawgId: g.id,
      title: g.name,
      released: g.released,                       
      esrbLabel: g.esrb_rating?.name || null,     
      image: g.background_image || null,
      slug: g.slug,
    }));
    res.json({ items });
  } catch (e) {
    console.error('RAWG search error', e);
    res.status(500).json({ error: 'RAWG search error', detail: String(e && e.message || e) });
  }
});


app.post('/api/rawg/import', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const RAWG_KEY = process.env.RAWG_API_KEY;
    if (!RAWG_KEY) {
      return res.status(500).json({ error: 'RAWG_API_KEY is missing on server' });
    }

    const id = Number(req.body.id);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: 'Invalid RAWG id' });
    }

    const detailUrl = `https://api.rawg.io/api/games/${id}?key=${encodeURIComponent(RAWG_KEY)}`;
    const dr = await fetch(detailUrl);
    if (!dr.ok) {
      const body = await dr.text().catch(() => '');
      return res.status(502).json({ error: 'RAWG detail failed', detail: body.slice(0, 300) });
    }
    const g = await dr.json();

    const title        = (g.name || '').trim();
    if (!title) return res.status(400).json({ error: 'RAWG game has no name' });

    const released     = g.released ? `${g.released}T00:00:00.000Z` : null;  
    const description  = (g.description_raw || '').trim() || null;
    const coverImage   = g.background_image || null;
    const background   = g.background_image_additional || null;
    const website      = g.website || null;
    const metacritic   = Number.isFinite(g.metacritic) ? g.metacritic : null;
    const rating       = typeof g.rating === 'number' ? g.rating : null;
    const ratingsCount = typeof g.ratings_count === 'number' ? g.ratings_count : null;
    const slug         = g.slug || null;
    const platforms    = (g.platforms || []).map(p => p?.platform?.name).filter(Boolean); 
    const developers   = (g.developers || []).map(d => d?.name).filter(Boolean);         
    const publishers   = (g.publishers || []).map(p => p?.name).filter(Boolean);         
    const esrbRating   = g.esrb_rating?.name || null;                                    
    const genreNames   = (g.genres || []).map(gg => gg?.name).filter(Boolean);           


    if (slug) {
      const exists = await prisma.game.findUnique({ where: { slug } });
      if (exists) {
        return res.status(200).json({ game: exists, achievementsImported: 0, note: 'Game already existed by slug' });
      }
    }

    const created = await prisma.game.create({
      data: {
        title,
        description,
        coverImage,
        released,      
        website,
        metacritic,
        rating,
        ratingsCount,
        background,
        slug,
        platforms,     
        developers,    
        publishers,    
        esrbRating,    
        genres: {
          create: genreNames.map(name => ({
            genre: {
              connectOrCreate: {
                where:  { name },   
                create: { name },
              },
            },
          })),
        },
      },
    });

    let achievementsImported = 0;
    try {
      let pageUrl = `https://api.rawg.io/api/games/${id}/achievements?key=${encodeURIComponent(RAWG_KEY)}&page_size=40`;
      const all = [];
      while (pageUrl) {
        const ar = await fetch(pageUrl);
        if (!ar.ok) break;
        const aj = await ar.json();
        all.push(...(aj.results || []));
        pageUrl = aj.next || null;
      }

      if (all.length) {
        const rows = all
          .filter(a => a && a.name)
          .map(a => ({
            name: String(a.name || '').trim() || 'Untitled achievement',
            description: String(a.description || '').trim(),
            image: a.image || null,
            percent: Number.isFinite(a.percent) ? a.percent : null,
            gameId: created.id,
          }));

        if (rows.length) {
          const result = await prisma.achievement.createMany({
            data: rows,
          });
          achievementsImported = result?.count ?? rows.length;
        }
      }
    } catch (e) {
      console.warn('Achievement import skipped:', e?.message || e);
    }

    return res.status(201).json({ game: created, achievementsImported });
  } catch (e) {
    console.error('RAWG import error', e);
    return res
      .status(500)
      .json({ error: 'RAWG import error', detail: String((e && e.message) || e).slice(0, 1200) });
  }
});



