import { Link } from 'react-router-dom';
import { HudShell } from '../components/hud/HudShell';

export default function NotFound() {
  return (
    <HudShell breadcrumb="SYSTEM // 404" backTo="/">
      <div className="flex-1 flex flex-col items-center justify-center text-center gap-gutter-md p-gutter-xl">
        <span className="font-display text-display-lg text-character uppercase">404</span>
        <h1 className="font-headline text-headline-md text-on-surface uppercase">
          SECTOR NOT FOUND
        </h1>
        <p className="font-body text-body-lg text-on-surface-variant max-w-md">
          The requested HUD coordinate does not exist in Awaaz Studio.
        </p>
        <Link
          to="/"
          className="hud-chamfer px-gutter-xl py-gutter-sm bg-primary text-on-primary font-label text-label-lg uppercase"
        >
          RETURN TO HUD
        </Link>
      </div>
    </HudShell>
  );
}
