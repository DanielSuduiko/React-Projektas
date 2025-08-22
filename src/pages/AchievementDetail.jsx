import React, { useEffect, useState } from 'react';
import { useLocation, useParams, Link } from 'react-router-dom';
import MainLayout from '../layout/MainLayout';
import '../styles/achievementDetail.css';

export default function AchievementDetail() {

  const { id: gameId, achid } = useParams();
  const location = useLocation();


  const achievementFromState = location.state?.achievement || null;
  const gameTitle = location.state?.gameTitle || '';
  const achievementId = achid ?? achievementFromState?.id;

  const [achievement, setAchievement] = useState(achievementFromState);
  const [notes, setNotes] = useState([]);     
  const [noteContent, setNoteContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');


  useEffect(() => {
    if (achievement || !achievementId || !gameId) return;
    fetch(`http://localhost:3001/api/games/${gameId}/achievements/${achievementId}`)
      .then(r => (r.ok ? r.json() : Promise.reject(r)))
      .then(setAchievement)
      .catch(err => console.error('Error fetching achievement:', err));
  }, [achievement, gameId, achievementId]);

  useEffect(() => {
    if (!achievementId) return;
    fetch(`http://localhost:3001/api/achievements/${achievementId}/notes`)
      .then(async r => (r.ok ? r.json() : []))
      .then(data => setNotes(Array.isArray(data) ? data : []))
      .catch(err => {
        console.error('Error fetching notes:', err);
        setNotes([]);
      });
  }, [achievementId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const content = noteContent.trim();
    if (!content) {
      setError('Note cannot be empty.');
      return;
    }
    setIsSaving(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:3001/api/achievements/${achievementId}/notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) throw new Error('Failed to save note');
      const saved = await res.json();
      setNotes(prev => (Array.isArray(prev) ? [saved, ...prev] : [saved]));
      setNoteContent('');
    } catch (err) {
      console.error(err);
      setError('Could not save note. Are you logged in?');
    } finally {
      setIsSaving(false);
    }
  };

  if (!achievement) return <MainLayout>Loading...</MainLayout>;

  return (
    <MainLayout showTopBar title={`${gameTitle || 'Game'} — ${achievement.name}`}>
      <div className='achievement-row'>
        <img src={achievement.image} alt={achievement.name} className="ach-img" />
        <div className="achievement-info">
          <h4 className="achievement-title">{achievement.name}</h4>
          <p className="achievement-desc">{achievement.description}</p>
        </div>
        <div className="achievement-meta">
          <span className="achievement-percent">
            {achievement.percent ?? 0}% unlocked
          </span>
          <input type="checkbox" disabled />
        </div>
      </div>
      <section className="notes-list">
        <h3>Notes</h3>
        {!Array.isArray(notes) || notes.length === 0 ? (
          <p>No notes yet.</p>
        ) : (
          notes.map(note => (
            <div key={note.id} className="note-item">
              <div className="note-header">
                {note.user?.avatar && (
                  <img
                    src={note.user.avatar}
                    alt={note.user?.username || 'user'}
                    className="note-avatar"
                  />
                )}
                <strong>{note.user?.username || 'Unknown'}</strong>
                <span className="note-date">
                  {new Date(note.createdAt).toLocaleString()}
                </span>
              </div>
              <p>{note.content}</p>
            </div>
          ))
        )}
      </section>

      <form onSubmit={handleSubmit} className="notes-section">
        <h3>Add a Note</h3>
        <textarea
          className="note-textarea"
          value={noteContent}
          onChange={(e) => setNoteContent(e.target.value)}
          placeholder="Write your thoughts or tips about this achievement..."
          rows={8}
        />
        {error && <p className="error-text">{error}</p>}
        <button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save Note'}
        </button>
      </form>
    </MainLayout>
  );
}
