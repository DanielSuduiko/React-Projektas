import { useEffect, useRef, useState } from 'react';
import MainLayout from '../layout/MainLayout';
import '../styles/myProfile.css';

export default function MyProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formEmail, setFormEmail] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const fileInputRef = useRef(null);
  const token = localStorage.getItem('token');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('http://localhost:3001/api/profile', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        setProfile(data);
        setFormEmail(data.email || '');
        setFormUsername(data.username || '');
      } catch (e) {
        console.error('Failed to fetch profile:', e);
        setError('Failed to load profile.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const openFilePicker = () => fileInputRef.current?.click();

  const onAvatarSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result; 
      setProfile((p) => ({ ...p, avatar: dataUrl }));

      try {
        setSaving(true);
        setError('');
        const res = await fetch('http://localhost:3001/api/profile', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ avatar: dataUrl }),
        });
        if (!res.ok) throw new Error('Failed to update avatar');
        const updated = await res.json();
        setProfile((p) => ({ ...p, ...updated }));
        setSuccess('Avatar updated.');
        setTimeout(() => setSuccess(''), 1500);
      } catch (err) {
        console.error(err);
        setError('Could not update avatar.');
      } finally {
        setSaving(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const openEdit = () => {
    setFormEmail(profile?.email || '');
    setFormUsername(profile?.username || '');
    setOldPassword('');
    setNewPassword('');
    setIsModalOpen(true);
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const res1 = await fetch('http://localhost:3001/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ email: formEmail, username: formUsername }),
      });
      if (!res1.ok) {
        const msg = await res1.text();
        throw new Error(msg || 'Failed to update profile');
      }
      const updated = await res1.json();

      if (oldPassword && newPassword) {
        const res2 = await fetch('http://localhost:3001/api/profile/password', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ oldPassword, newPassword }),
        });
        if (!res2.ok) {
          const msg = await res2.text();
          throw new Error(msg || 'Failed to update password');
        }
      }

      setProfile((p) => ({ ...p, ...updated }));
      setSuccess('Profile updated.');
      setIsModalOpen(false);
      setTimeout(() => setSuccess(''), 1500);
    } catch (err) {
      console.error(err);
      setError('Could not save changes.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <MainLayout>Loading profile...</MainLayout>;
  if (!profile) return <MainLayout><p className="error-text">No profile.</p></MainLayout>;

  return (
    <MainLayout>
        <div className="profile-wrap">
            <div className="profile-card">
            {/* LEFT: avatar (moved inside profile-card) */}
                <div className="avatar-block" onClick={openFilePicker} role="button" tabIndex={0}>
                    <img
                    src={profile.avatar || '../public/user.jpg'}
                    alt="Avatar"
                    className="avatar-img"
                    />
                    <div className="avatar-hint">{saving ? 'Saving...' : 'Change avatar'}</div>
                    <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={onAvatarSelected}
                    className="hidden-input"
                    />
                </div>

                {/* RIGHT: info box */}
                <div className="info-block">
                    <button className="edit-btn" onClick={openEdit}>Edit Profile</button>

                    <h2 className="username">{profile.username || 'Unnamed'}</h2>
                    <div className="kv">
                    <span className="k">Email</span>
                    <span className="v">{profile.email}</span>
                    </div>
                    <div className="kv">
                    <span className="k">Account created</span>
                    <span className="v">
                        {profile.createdAt ? new Date(profile.createdAt).toLocaleDateString() : '—'}
                    </span>
                    </div>
                    <div className="kv">
                    <span className="k">Games in list</span>
                    <span className="v">{profile.totalGames ?? 0}</span>
                    </div>
                    <div className="kv">
                    <span className="k">Reviews written</span>
                    <span className="v">{profile.totalReviews ?? 0}</span>
                    </div>

                    {error && <p className="error-text">{error}</p>}
                    {success && <p className="success-text">{success}</p>}
                </div>
            </div>
        </div>

      {/* Modal */}
    {isModalOpen && (
    <div className="modal-backdrop" onClick={() => setIsModalOpen(false)}>
        <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Edit Profile</h3>
        <form onSubmit={saveProfile} className="modal-form">
            <label>
            Username
            <input
                type="text"
                value={formUsername}
                onChange={(e) => setFormUsername(e.target.value)}
                required
            />
            </label>
            <label>
            Email
            <input
                type="email"
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                required
            />
            </label>

            <div className="hr" />

            <label>
            Old password
            <input
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="••••••••"
            />
            </label>
            <label>
            New password
            <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
            />
            </label>

            <div className="modal-actions">
            <button type="button" className="modal-buttons" onClick={() => setIsModalOpen(false)}>
                Cancel
            </button>
            <button type="submit" disabled={saving} className="modal-buttons">
                {saving ? 'Saving...' : 'Save Changes'}
            </button>
            </div>
        </form>
        </div>
    </div>
      )}
    </MainLayout>
  );
}
