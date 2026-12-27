import { Demo } from "./components/demo";

const repositoryUrl = "https://github.com/hayashiii-ghub/temoto";
const chromeStoreUrl =
  "https://chromewebstore.google.com/detail/temoto-for-chrome/gcncgknjklghkoeiapcbdghodepnllid";

export default function Home() {
  return (
    <main>
      <h1>temoto</h1>
      <p className="tagline">Less friction. More doing.</p>
      <figure className="product" aria-label="Three tools, close at hand">
        <Demo />
        <figcaption id="demo-note">
          Color Picker, Screenshot and Video Speed. A name opens its tool, an icon works at once.
        </figcaption>
      </figure>
      <nav className="links" aria-label="Links">
        <a href={chromeStoreUrl}>Add to Chrome</a>
        <a href={repositoryUrl}>GitHub</a>
        <a href={`${repositoryUrl}/blob/main/browser/temoto-chrome/PRIVACY.md`}>Privacy</a>
      </nav>
    </main>
  );
}
