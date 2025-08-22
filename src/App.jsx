import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import SearchGames from './pages/SearchGames';
import MyGames from './pages/MyGames';
import GameDetail from './pages/GameDetail';
import AchievementsPage from './pages/AchievementsPage';
import AchievementDetail from './pages/AchievementDetail';
import ReviewsPage from './pages/ReviewsPage';
import Login from './pages/Login';
import Register from './pages/Register';
import MyProfile from './pages/MyProfile';
import { ManagePage } from './pages/ManagePage.jsx';


function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/search" element={<SearchGames />} />
      <Route path="/my-games" element={<MyGames />} />
      <Route path="/games/:id" element={<GameDetail />} />
      <Route path="/games/:id/achievements" element={<AchievementsPage />} />
      <Route path="/games/:id/achievements/:achid" element={<AchievementDetail />} />
      <Route path="/games/:id/reviews" element={<ReviewsPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/my-profile" element={<MyProfile />} />
      <Route path="/manage" element={<ManagePage />} />
      <Route path="/manage/:model?" element={<ManagePage />} />
    </Routes>
  );
}

export default App;