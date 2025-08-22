import { NavLink, useParams } from 'react-router-dom';
import '../styles/topTabBar.css';

export default function TopTabBar() {
  const { id } = useParams(); 

  return (
    <div className="top-tab-bar">
      <NavLink 
        to={`/games/${id}`} 
        className={({ isActive }) => isActive ? 'tab-link active' : 'tab-link'}>
        About game
      </NavLink>
      <NavLink 
        to={`/games/${id}/achievements`} 
        className={({ isActive }) => isActive ? 'tab-link active' : 'tab-link'}>
        Achievements
      </NavLink>
      <NavLink 
        to={`/games/${id}/reviews`} 
        className={({ isActive }) => isActive ? 'tab-link active' : 'tab-link'}>
        Reviews
      </NavLink>
    </div>
  );
}
