import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import MainLayout from '../layout/MainLayout';
import { useTitle } from '../Components/TitleContext';
import '../styles/gameDetail.css';

export default function GameDetail() {
  const { id } = useParams();
  const [game, setGame] = useState(null);
  const { setTitle } = useTitle();
  const [isInMyGames, setIsInMyGames] = useState(false);
  const token = localStorage.getItem('token');

useEffect(() => {
  if (!id) return;

  fetch(`http://localhost:3001/api/games/${id}`)
    .then(res => res.json())
    .then(data => {
      setGame(data);
      setTitle(data.title);
    });

  if (token) {
    fetch('http://localhost:3001/api/user-games', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(res => res.json())
      .then(data => {
        const userHasGame = data.some(game => game.id === parseInt(id));
        setIsInMyGames(userHasGame);
      })
      .catch(err => console.error("Error checking user's games:", err));
  }
}, [id]);

  if (!game) return <MainLayout><p>Loading...</p></MainLayout>;


const handleToggleGame = async () => {
  const url = 'http://localhost:3001/api/user-games';
  const options = {
    method: isInMyGames ? 'DELETE' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ gameId: parseInt(id) }),
  };

  try {
    const res = await fetch(url, options);
    if (!res.ok) throw new Error('Failed to update game list');

    setIsInMyGames(!isInMyGames);
  } catch (err) {
    console.error(err);
  }
};

  return (
  <MainLayout showTopBar title={game.title}>

    <div className="game-detail-container">
      <div className="game-detail-content">
        <div className="game-detail-content-left-side">
          <img
            src={game.coverImage}
            alt={game.title}
            className="game-detail-image"
          />
          {token && (
            <button
            onClick={handleToggleGame}
            className={isInMyGames ? 'remove-btn' : 'add-btn'}
            >
            {isInMyGames ? 'Remove from My Games' : 'Add to My Games'}
            </button>
          )}
        </div>

        <div className="game-detail-info">
          <p><strong>Released:</strong> {game.released?.slice(0, 10)}</p>
          <p><strong>Rating:</strong> {game.rating} ({game.ratingsCount} votes)</p>
          <p><strong>Genres:</strong> {
            Array.isArray(game.genres)
              ? game.genres
                  .filter(g => g.genre?.name)
                  .map(g => g.genre.name)
                  .join(', ')
              : 'N/A'
          }</p>
          <p><strong>Developers:</strong> {game.developers?.join(', ')}</p>
          <p><strong>Publishers:</strong> {game.publishers?.join(', ')}</p>
          <p><strong>Website:</strong> <a href={game.website} target="_blank" rel="noreferrer">{game.website}</a></p>
        </div>
      </div>
          
      <div className="game-detail-description">
        <h2>About the Game</h2>
        <p>{game.description}</p>
      </div>
    </div>
  </MainLayout>
  );
}
