import { lazy, Suspense, useEffect } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useMine } from './lib/store.js';
import { useApi } from './lib/api.js';
import Loader from './components/Loader.jsx';
import Nav from './components/Nav.jsx';
import Hero from './components/Hero.jsx';
import About from './components/About.jsx';
import Story from './components/Story.jsx';
import MineWindow from './components/MineWindow.jsx';
import Explorer from './components/Explorer.jsx';
import Machinery from './components/Machinery.jsx';
import SiteMap from './components/SiteMap.jsx';
import Energy from './components/Energy.jsx';
import Land from './components/Land.jsx';
import Dashboard from './components/Dashboard.jsx';
import Gallery from './components/Gallery.jsx';
import Footer from './components/Footer.jsx';
import { Backdrop } from './components/Media.jsx';

const MineCanvas = lazy(() => import('./world/MineCanvas.jsx'));

export default function App() {
  const webgl = useMine(s => s.webgl), exploring = useMine(s => s.view === 'explore');
  const mines = useApi('mines'), machinery = useApi('machinery'), process = useApi('mining-process'), statistics = useApi('statistics'), gallery = useApi('gallery');
  const photos = gallery.data || [];
  useEffect(() => { document.body.classList.toggle('locked', exploring); }, [exploring]);
  useEffect(() => {                         // sections grow when their data arrives, so re-measure
    let t; const ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 150); }); ro.observe(document.querySelector('main')); return () => { ro.disconnect(); clearTimeout(t); };
  }, []);
  return <>
    <a className="skip" href="#about">Skip to content</a>
    <Backdrop photos={photos} />
    {webgl && <Suspense fallback={null}><MineCanvas /></Suspense>}
    <Loader photos={photos} />
    <div className="page" inert={exploring}>
      <Nav />
      <main>
        <Hero photos={photos} />
        <About api={mines} photos={photos} />
        <Story api={process} />
        <MineWindow />
        <Machinery api={machinery} photos={photos} />
        <SiteMap api={mines} photos={photos} />
        <Energy api={mines} photos={photos} />
        <Land api={statistics} />
        <Dashboard api={statistics} />
        <Gallery api={gallery} />
      </main>
      <Footer apis={[mines, machinery, process, statistics]} />
    </div>
    {exploring && <Explorer machinery={machinery} />}
  </>;
}
