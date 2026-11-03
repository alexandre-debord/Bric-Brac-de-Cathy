import { Outlet } from 'react-router-dom';
import TopBar from './TopBar';
import Footer from './Footer';

export default function SiteLayout() {
  return (
    <>
      <TopBar />
      <main className="flex-grow-1">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}