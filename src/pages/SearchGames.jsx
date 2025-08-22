import React, { useState, useEffect } from 'react';
import MainLayout from '../layout/MainLayout';

export default function SearchGames() {
  const [query, setQuery] = useState('');
  const [games, setGames] = useState([]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (query.trim() === '') {
        setGames([]);
        return;
      }

      fetch(`http://localhost:3001/api/games?search=${encodeURIComponent(query)}`)
        .then(res => res.json())
        .then(data => setGames(data))
        .catch(err => console.error('Error fetching games:', err));
    }, 300); 

    return () => clearTimeout(timeoutId);
  }, [query]);

  return (
    <MainLayout showTopBar={true}>
      <div className="search-container">
        <input
          type="text"
          placeholder="Search games..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          className="search-input"
        />
        <div className="search-results">
          {games.length === 0 && query.trim() !== '' && <p>No games found.</p>}
          {games.map(game => (
            <div className="game-card" key={game.id}>
              <img src={game.coverImage} alt={game.title} className="game-cover" />
              <p>{game.title}</p>
            </div>
          ))}
        </div>
      </div>
    </MainLayout>
  );
}
