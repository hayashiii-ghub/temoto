import { LauncherPreview } from "./components/launcher-preview";

const repositoryUrl = "https://github.com/hayashiii-ghub/temoto";
const chromeStoreUrl =
  "https://chromewebstore.google.com/detail/temoto-for-chrome/gcncgknjklghkoeiapcbdghodepnllid";

export default function Home({ brandMarkUrl }: { brandMarkUrl: string }) {
  return (
    <main>
      <h1>temoto</h1>
      <p className="tagline">Less friction. More doing.</p>
      <figure className="product" aria-label="Five tools, close at hand">
        <div className="launcher">
          <LauncherPreview brandMarkUrl={brandMarkUrl} />
        </div>
        <figcaption id="demo-note">Click a tool to try the interactive demo.</figcaption>
      </figure>
      <nav className="links" aria-label="Links">
        <a href={chromeStoreUrl}>Add to Chrome</a>
        <a href={repositoryUrl}>GitHub</a>
        <a href={`${repositoryUrl}/blob/main/browser/temoto-chrome/PRIVACY.md`}>Privacy</a>
      </nav>
    </main>
  );
}
