import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import DivisionTabNav from '../components/DivisionTabNav.jsx';
import Footer from '../components/Footer.jsx';
import FloatingChatbot from '../components/FloatingChatbot.jsx';

function toneFromPath(pathname) {
  if (pathname.startsWith('/cyber')) return 'cyber';
  if (pathname.startsWith('/space')) return 'space';
  if (pathname.startsWith('/ocean')) return 'ocean';
  if (pathname.startsWith('/coverage')) return 'cyber';
  return 'default';
}

export default function PublicLayout() {
  const { pathname } = useLocation();
  const tone = toneFromPath(pathname);

  return (
    <div className="public-shell" data-public-tone={tone}>
      <Navbar />
      <DivisionTabNav />
      <main>
        <Outlet />
      </main>
      <Footer />
      <FloatingChatbot />
    </div>
  );
}
