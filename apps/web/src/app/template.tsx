import './readability.css';

/** Re-mounts on every navigation, giving each route an animated entrance. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="tactica-page">{children}</div>;
}
