import { NavLink } from 'react-router-dom';
import '../styles/topTabBar.css'; 

export default function ManageTopTabBar() {
  return (
    <div className="top-tab-bar">
      <NavLink to="/manage/users"         className={({isActive}) => isActive ? 'tab-link active' : 'tab-link'}>Users</NavLink>
      <NavLink to="/manage/games"         className={({isActive}) => isActive ? 'tab-link active' : 'tab-link'}>Games</NavLink>
      <NavLink to="/manage/achievements"  className={({isActive}) => isActive ? 'tab-link active' : 'tab-link'}>Achievements</NavLink>
      <NavLink to="/manage/reviews"       className={({isActive}) => isActive ? 'tab-link active' : 'tab-link'}>Reviews</NavLink>
      <NavLink to="/manage/notes"         className={({isActive}) => isActive ? 'tab-link active' : 'tab-link'}>Notes</NavLink>
    </div>
  );
}
