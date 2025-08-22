import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import MainLayout from '../layout/MainLayout';
import '../styles/reviewsPage.css'

export default function ReviewsPage() {
  const { id } = useParams();
  const [game, setGame] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [content, setContent] = useState('');
  const [rating, setRating] = useState(5);
  const [hovered, setHovered] = useState(0);
  const [error, setError] = useState('');

  const token = localStorage.getItem('token');
  

  useEffect(() => {
    fetch(`http://localhost:3001/api/games/${id}`)
      .then(res => res.json())
      .then(data => setGame(data))
      .catch(err => console.error("Game fetch error:", err));

    fetch(`http://localhost:3001/api/games/${id}/reviews`)
      .then(res => res.json())
      .then(data => setReviews(data))
      .catch(err => console.error("Reviews fetch error:", err));
  }, [id]);

  
  const handleSubmit = async (e) => {
    e.preventDefault();

    const res = await fetch(`http://localhost:3001/api/games/${id}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ comment: content, rating }),
    });

    const data = await res.json();
    if (res.ok) {
      setReviews([data, ...reviews]);
      setContent('');
      setRating(5);
      setError('');
    } else {
      setError(data.error || 'Review submission failed.');
    }
  };

  if (!game) return <MainLayout>Loading...</MainLayout>;

  return (
    <MainLayout showTopBar title={`${game.title} Reviews`}>
        
        <div className="all-reviews-container">
          <h3>All Reviews</h3>
          {reviews.length === 0 ? (
          <p>No reviews yet.</p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className='user-comment'>
                <p><strong>{r.user?.username || 'Anonymous'}</strong></p>
                <p>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</p>

                <p>{r.comment}</p>
              </div>
            ))
          )}
        </div>
        
        {token ? (
          <form onSubmit={handleSubmit} className='leave-a-review'>
            <h3>Leave a Review</h3>
            {error && <p>{error}</p>}

            <div className="review-form-row">
              <textarea
                rows="4"
                placeholder="Your thoughts..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />

              <div className="rating-submit">
                <div
                  className="star-rating"
                  role="radiogroup"
                  aria-label="Rating"
                  onMouseLeave={() => setHovered(0)} 
                >
                  {[5, 4, 3, 2, 1].map((num) => {
                    const filled = (hovered || Number(rating)) >= num; 
                    return (
                      <label
                        key={num}
                        className={`star ${filled ? 'filled' : ''}`}
                        onMouseEnter={() => setHovered(num)}         
                      >
                        <input
                          type="radio"
                          name="rating"
                          value={num}
                          checked={Number(rating) === num}
                          onChange={() => setRating(num)}            
                          aria-label={`${num} star${num > 1 ? 's' : ''}`}
                        />
                        ★
                      </label>
                    );
                  })}
                </div>

                <button type="submit" className='submit-review'>Submit Review</button>
              </div>
            </div>
          </form>
        ) : (
          <p><em>You must be logged in to leave a review.</em></p>
        )}
    </MainLayout>
  );
}
