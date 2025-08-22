import { useEffect, useState } from 'react';
import MainLayout from '../layout/MainLayout';
import '../styles/home.css'; 
import { Link, useNavigate } from 'react-router-dom';

export default function MyGames() {
  const [games, setGames] = useState([]);
  const token = localStorage.getItem('token');
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) return;

    fetch('http://localhost:3001/api/user-games', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch user games');
        return res.json();
      })
      .then(data => setGames(data))
      .catch(err => console.error('Error fetching user games:', err));
  }, [token]);

  if (!token) {
    return (
      <MainLayout>
        <p>Please log in to see your games.</p>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="game-grid">
        {Array.isArray(games) && games.length === 0 && (
          <p>You haven't added any games yet.</p>
        )}

        {Array.isArray(games) &&
          games.map(game => (
            <div
              key={game.id}
              className="game-card"
              onClick={() => navigate(`/games/${game.id}`)}
            >
              <div className="game-card">
                <img
                  src={game.coverImage}
                  alt={game.title}
                  className="game-cover"
                />
              </div>
              <h3>{game.title}</h3>
            </div>
          ))}
      </div>
    </MainLayout>
  );
}
