import SiteNav, { NAV } from './SiteNav';
import SiteHome from './SiteHome';
import SitePage from './SitePage';
import { usePath } from './router';
import './site.css';

export default function Site() {
  const path = usePath();
  const page = NAV.find(([, to]) => to === path);
  return (
    <div className="site">
      <SiteNav path={path} />
      <main>{path === '/' ? <SiteHome /> : <SitePage title={page ? page[0] : 'Page not found'} />}</main>
    </div>
  );
}
