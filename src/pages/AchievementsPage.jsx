import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import MainLayout from '../layout/MainLayout';
import '../styles/achievementPage.css';

export default function AchievementsPage() {
  const { id: gameId } = useParams();
  const [game, setGame] = useState(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!gameId) return;
    fetch(`http://localhost:3001/api/games/${gameId}`)
      .then(res => res.json())
      .then(data => setGame(data))
      .catch(err => console.error('Error fetching game:', err));
  }, [gameId]);

  const achievements = game?.achievements ?? [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return achievements;
    return achievements.filter(a =>
      (a.name || '').toLowerCase().includes(q) ||
      (a.description || '').toLowerCase().includes(q)
    );
  }, [achievements, query]);

  if (!game) return <MainLayout>Loading...</MainLayout>;

  return (
    <MainLayout showTopBar title={`${game.title} Achievements`}>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search achievements..."
        aria-label="Search achievements"
        className="ach-search"
      />

      {!Array.isArray(achievements) || achievements.length === 0 ? (
        <p>No achievements found.</p>
      ) : filtered.length === 0 ? (
        <p>No matches for “{query}”.</p>
      ) : (
        <div className="achievements-list">
          {filtered.map((ach) => {
            const achId =
              ach.id ??
              ach.achievementId ??
              ach._id ??
              ach.apiId ??
              ach.steamId; 

            if (!achId) {
              return (
                <div key={`noid-${ach.name}`} className="achievement-row">
                  <img src={ach.image} alt={ach.name} className="ach-img" />
                  <div className="achievement-info">
                    <h4 className="achievement-title">{ach.name}</h4>
                    <p className="achievement-desc">{ach.description}</p>
                  </div>
                  <div className="achievement-meta">
                    <span className="achievement-percent">
                      {ach.percent ?? 0}% unlocked
                    </span>
                    <input type="checkbox" disabled />
                  </div>
                </div>
              );
            }

            return (
              <Link
                key={`${gameId}-${achId}`}
                to={`/games/${gameId}/achievements/${achId}`}
                state={{ achievement: ach, gameTitle: game.title }}
                className="achievement-row-link"
              >
                <div className="achievement-row">
                  <img src={ach.image} alt={ach.name} className="ach-img" />
                  <div className="achievement-info">
                    <h4 className="achievement-title">{ach.name}</h4>
                    <p className="achievement-desc">{ach.description}</p>
                  </div>
                  <div className="achievement-meta">
                    <span className="achievement-percent">
                      {ach.percent ?? 0}% unlocked
                    </span>
                    <input type="checkbox" disabled />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </MainLayout>
  );
}
