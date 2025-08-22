import Sidebar from '../components/Sidebar';
import TopTabBar from '../components/TopTabBar';
import TopNav from '../components/TopNav';
import ManageTopTabBar from '../Components/ManageTopTabBar';
import '../styles/layout.css';

export default function MainLayout({ children, showTopBar = false, title = "" , tabs = 'default'}) {
  return (
    <div className="outer-background">
      <div className="app-box">
        <div className="inner-layout">
          <Sidebar />
          <div className="content-area">
            <TopNav title={title} />
            {}
            {showTopBar && (tabs === 'manage' ? <ManageTopTabBar /> : <TopTabBar />)}
            <div className="main-content">
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
