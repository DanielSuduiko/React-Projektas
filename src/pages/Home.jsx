import { useEffect, useState } from 'react';
import MainLayout from '../layout/MainLayout';
import '../styles/home.css'; 
import { useNavigate } from 'react-router-dom';


export default function Home() {
  const [query, setQuery] = useState('');
  const [games, setGames] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      const url = query.trim()
        ? `http://localhost:3001/api/games?search=${encodeURIComponent(query)}`
        : `http://localhost:3001/api/games`;

      fetch(url)
        .then(res => res.json())
        .then(data => {
          console.log('Fetched games:', data);
          setGames(data);
        })
        .catch(err => console.error('Error fetching games:', err));
    }, 300); 

    return () => clearTimeout(timeoutId);
  }, [query]);

  return (
    <MainLayout>
      <div className="search-bar">
        <input type="text" placeholder="Search games..." value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      <div className="game-grid">
        {games.map(game => (
          <div key={game.id} className="game-card" onClick={() => navigate(`/games/${game.id}`)}>
            <div className="game-card">
              <img src={game.coverImage} alt={game.title} className="game-cover" />
            </div>
            <h3>{game.title}</h3>
          </div>
        ))}
      </div>
    </MainLayout>
  );
}
