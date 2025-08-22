import { useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useTitle } from '../Components/TitleContext';
import '../styles/topNav.css';

export default function TopNav() {
  const location = useLocation();
  const { title, setTitle } = useTitle();

  const getDefaultTitle = () => {
    if (location.pathname === '/') return 'Home';
    if (location.pathname.startsWith('/search')) return 'Search Games';
    if (location.pathname.startsWith('/my-games')) return 'My Games';
    if (location.pathname.includes('/achievements')) return 'Achievements';
    if (location.pathname.includes('/reviews')) return 'Reviews';
    if (location.pathname.includes('/login')) return 'Login';
    if (location.pathname.includes('/register')) return 'Sign up';
    if (location.pathname.includes('/my-profile')) return 'Profile';
    if (location.pathname.startsWith('/manage')) return 'Admin panel';
    return 'Page';
  };

  useEffect(() => {
    const isOnGameDetail =
      location.pathname.startsWith('/games/') &&
      !location.pathname.includes('/achievements') &&
      !location.pathname.includes('/reviews');

    if (!isOnGameDetail && title) {
      setTitle('');
    }
  }, [location, title, setTitle]);

  return (
    <div className="top-nav">
      <h1>{title || getDefaultTitle()}</h1>
    </div>
  );
}
