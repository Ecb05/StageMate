import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowUpRight, AudioLines, Headphones, Library, ListMusic, Music2, Plus, Search, Settings2, Sparkles, Upload } from "lucide-react";
import { SignInButton, SignUpButton, SignedIn, SignedOut, UserButton, useAuth } from "@clerk/clerk-react";
import { createApiClient, type Song } from "./lib/api";

function Dashboard() {
  const { getToken } = useAuth();
  const api = useMemo(() => createApiClient(getToken), [getToken]);
  const [status, setStatus] = useState("checking");
  const [songs, setSongs] = useState<Song[]>([]);
  const [loadingSongs, setLoadingSongs] = useState(true);
  const [showSongForm, setShowSongForm] = useState(false);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/v1/health")
      .then((response) => { if (!response.ok) throw new Error(); return response.json(); })
      .then(() => setStatus("online"))
      .catch(() => setStatus("offline"));
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingSongs(true);
    api.songs()
      .then(({ songs: items }) => { if (active) setSongs(items); })
      .catch((err: Error) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoadingSongs(false); });
    return () => { active = false; };
  }, [api]);

  async function handleCreateSong(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    try {
      const result = await api.createSong({
        title: title.trim(),
        ...(artist.trim() ? { artist: artist.trim() } : {}),
        language_code: "te",
      });
      setSongs((current) => [result.song, ...current]);
      setTitle("");
      setArtist("");
      setShowSongForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the song.");
    } finally {
      setSaving(false);
    }
  }

  const openSongForm = () => { setError(""); setShowSongForm(true); };
  const later = (name: string) => window.alert(name + " is coming in the next implementation slice.");

  return <main className="page-shell">
    <section className="welcome-block">
      <div className="eyebrow"><Sparkles size={14}/> THE LIVE PERFORMANCE COMPANION</div>
      <h1>Make the stage<br/><span>feel like yours.</span></h1>
      <p className="hero-copy">Your songs, your chords, your setlist. Everything you need to perform, together in one calm space.</p>
      <button className="button button-primary button-large" onClick={openSongForm}>Add your first song <ArrowUpRight size={17}/></button>
    </section>

    <section className="quick-grid" id="quick-actions">
      {[[Plus, "Add a song", "Start with lyrics and chords", "purple"], [ListMusic, "Create a setlist", "Organize your next performance", "amber"], [Search, "Find a song", "Search or import your own", "blue"], [Upload, "Upload music", "Bring in your files", "green"]].map(([Icon, cardTitle, desc, tone]) =>
        <button className="quick-card" key={String(cardTitle)} onClick={() => String(cardTitle) === "Add a song" ? openSongForm() : later(String(cardTitle))}>
          <span className={"quick-icon " + String(tone)}><Icon size={20}/></span>
          <span className="quick-text"><strong>{String(cardTitle)}</strong><small>{String(desc)}</small></span>
          <ArrowUpRight className="quick-arrow" size={17}/>
        </button>
      )}
    </section>

    {showSongForm && <form className="song-form" onSubmit={handleCreateSong}>
      <div className="panel-heading"><div><span className="section-kicker">NEW LIBRARY ITEM</span><h2>Add a song</h2></div><button type="button" className="text-button" onClick={() => setShowSongForm(false)}>Cancel</button></div>
      <label>Song title<input autoFocus required maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Inkem Inkem Inkem Kaavaale"/></label>
      <label>Artist (optional)<input maxLength={200} value={artist} onChange={(event) => setArtist(event.target.value)} placeholder="Artist name"/></label>
      <button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving..." : "Save song"}</button>
    </form>}

    {error && <p className="api-error" role="alert">{error}</p>}

    <section className="dashboard-lower">
      <div className="empty-panel">
        <div className="panel-heading"><div><span className="section-kicker">YOUR LIBRARY</span><h2>{songs.length ? "Your songs" : "Ready when you are"}</h2></div><Library size={19}/></div>
        {loadingSongs ? <div className="empty-state"><p>Loading your library...</p></div> :
          songs.length ? <div className="song-list">{songs.map((song) => <div className="song-row" key={song.id}><span className="empty-icon"><Music2 size={20}/></span><span><strong>{song.title}</strong><small>{song.artist || "Artist not added"}</small></span></div>)}</div> :
          <div className="empty-state"><span className="empty-icon"><Music2 size={25}/></span><strong>Your first song is waiting.</strong><p>Add a song to start building your performance library.</p><button className="text-button" onClick={openSongForm}>Add your first song <ArrowUpRight size={15}/></button></div>}
      </div>
      <aside className="side-panel">
        <div className="panel-heading"><div><span className="section-kicker">PERFORMANCE READY</span><h2>Made for the stage</h2></div><Headphones size={19}/></div>
        <div className="feature-list"><div>✓ <span><b>Lyrics + chords</b><small>Read them together, at a glance.</small></span></div><div>✓ <span><b>Indian languages</b><small>Native script and Roman reading.</small></span></div><div>✓ <span><b>Offline performance</b><small>Keep your setlist close, even offline.</small></span></div></div>
        <div className="system-status"><i className={status === "online" ? "api-dot online" : "api-dot"}/>API {status} · StageMate 0.1.0</div>
      </aside>
    </section>
    <footer className="footer"><span>© 2026 StageMate</span><span>Make every song stage-ready.</span><Settings2 size={15}/></footer>
  </main>;
}

export default function App({ clerkConfigured }: { clerkConfigured: boolean }) {
  return <><header className="topbar"><a className="brand" href="/"><span className="brand-mark"><AudioLines size={19}/></span>stage<span className="brand-light">mate</span></a><div className="top-actions"><span className="status-dot"/><span className="status-label">Your stage, ready</span>{clerkConfigured ? <><SignedOut><SignInButton mode="modal"><button className="button button-quiet">Sign in</button></SignInButton><SignUpButton mode="modal"><button className="button button-primary">Get started</button></SignUpButton></SignedOut><SignedIn><UserButton/></SignedIn></> : <span className="setup-pill">Add Clerk publishable key</span>}</div></header>{clerkConfigured ? <><SignedIn><Dashboard/></SignedIn><SignedOut><main className="signed-out"><div className="signed-out-card"><span className="brand-mark"><AudioLines size={20}/></span><h2>Welcome to StageMate</h2><p>Sign in to prepare your next performance.</p><SignInButton mode="modal"><button className="button button-primary button-large">Sign in</button></SignInButton><SignUpButton mode="modal"><button className="button button-quiet">Create an account</button></SignUpButton></div></main></SignedOut></> : <main className="signed-out"><div className="signed-out-card"><span className="brand-mark"><AudioLines size={20}/></span><h2>Clerk is not configured</h2><p>Add <code>VITE_CLERK_PUBLISHABLE_KEY</code> to the repository root .env file, then restart the Vite development server.</p></div></main>}</>;
}
