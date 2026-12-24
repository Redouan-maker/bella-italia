
import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';

function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [menu, setMenu] = useState([]);
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data: listener } =
      supabase.auth.onAuthStateChange((_event, newSession) => {
        setSession(newSession);
      });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    async function loadMenu() {
      const { data, error } = await supabase
        .from('menu_items')
        .select('*')
        .eq('available', true)
        .order('category');

      if (error) {
        setNotice('Menu laden mislukt: ' + error.message);
      } else {
        setMenu(data || []);
      }
    }

    loadMenu();
  }, []);

  useEffect(() => {
    async function loadProfile() {
      if (!session) {
        setProfile(null);
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (error) {
        setNotice('Profiel laden mislukt: ' + error.message);
      } else {
        setProfile(data);
      }
    }

    loadProfile();
  }, [session]);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setNotice('');

    try {
      if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name
            }
          }
        });

        if (error) throw error;

        if (data.session) {
          setNotice('Je account is aangemaakt!');
        } else {
          setNotice(
            'Account aangemaakt. Controleer je e-mail om je account te bevestigen.'
          );
        }
      } else {
        const { error } =
          await supabase.auth.signInWithPassword({
            email,
            password
          });

        if (error) throw error;

        setNotice('Je bent ingelogd!');
      }
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    setNotice('Je bent uitgelogd.');
  }

  const roleNames = {
    customer: 'Klant',
    kitchen: 'Keukenmedewerker',
    courier: 'Bezorger',
    admin: 'Beheerder'
  };

  return (
    <div className="app">
      <header className="navbar">
        <a className="logo" href="#home">
          <span>🍕</span> Bella Italia
        </a>

        <nav>
          <a href="#home">Home</a>
          <a href="#menu">Menukaart</a>
          <a href="#login">Inloggen</a>
        </nav>

        {session && (
          <button className="logout" onClick={logout}>
            Uitloggen
          </button>
        )}
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="eyebrow">
              AUTHENTIEK ITALIAANS
            </span>
            <h1>Een stukje Italië op jouw bord.</h1>
            <p>
              Geniet van verse pizza's, heerlijke pasta's
              en echte Italiaanse smaken.
            </p>
            <a className="primary-button" href="#menu">
              Bekijk onze menukaart
            </a>
          </div>
        </section>

        <section className="menu-section" id="menu">
          <div className="section-heading">
            <span className="eyebrow">ONZE SPECIALITEITEN</span>
            <h2>De menukaart</h2>
            <p>Met liefde bereid, speciaal voor jou.</p>
          </div>

          <div className="menu-grid">
            {menu.map((item) => (
              <article className="menu-card" key={item.id}>
                {item.image_url && (
                  <img
                    src={item.image_url}
                    alt={item.name}
                  />
                )}

                <div className="menu-card-content">
                  <span className="category">
                    {item.category}
                  </span>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <strong>
                    € {Number(item.price).toFixed(2)}
                  </strong>
                </div>
              </article>
            ))}
          </div>

          {menu.length === 0 && (
            <p className="empty">
              Er staan nog geen gerechten op de menukaart.
            </p>
          )}
        </section>

        <section className="login-section" id="login">
          <div className="login-card">
            {session && profile ? (
              <div className="dashboard">
                <span className="eyebrow">
                  MIJN ACCOUNT
                </span>
                <h2>Welkom, {profile.full_name}!</h2>
                <p>
                  Je bent ingelogd als:
                  <strong> {roleNames[profile.role]}</strong>
                </p>

                {profile.role === 'customer' && (
                  <div className="role-panel">
                    <h3>Klantenportaal</h3>
                    <p>
                      Hier kun je straks je bestellingen
                      bekijken en eten bestellen.
                    </p>
                  </div>
                )}

                {profile.role === 'kitchen' && (
                  <div className="role-panel">
                    <h3>Keukendashboard</h3>
                    <p>
                      Hier verschijnen straks de
                      binnengekomen bestellingen.
                    </p>
                  </div>
                )}

                {profile.role === 'courier' && (
                  <div className="role-panel">
                    <h3>Bezorgersdashboard</h3>
                    <p>
                      Hier verschijnen straks de
                      bestellingen die bezorgd moeten worden.
                    </p>
                  </div>
                )}

                {profile.role === 'admin' && (
                  <div className="role-panel">
                    <h3>Beheerdersdashboard</h3>
                    <p>
                      Hier kun je straks het menu,
                      de voorraad en medewerkers beheren.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <>
                <span className="eyebrow">BELLA ITALIA ACCOUNT</span>
                <h2>
                  {mode === 'login'
                    ? 'Welkom terug!'
                    : 'Maak een account'}
                </h2>

                <div className="auth-switch">
                  <button
                    className={mode === 'login' ? 'active' : ''}
                    onClick={() => setMode('login')}
                  >
                    Inloggen
                  </button>

                  <button
                    className={mode === 'register' ? 'active' : ''}
                    onClick={() => setMode('register')}
                  >
                    Registreren
                  </button>
                </div>

                <form onSubmit={handleSubmit}>
                  {mode === 'register' && (
                    <label>
                      Naam
                      <input
                        type="text"
                        placeholder="Je volledige naam"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </label>
                  )}

                  <label>
                    E-mailadres
                    <input
                      type="email"
                      placeholder="naam@email.nl"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    Wachtwoord
                    <input
                      type="password"
                      placeholder="Minimaal 6 tekens"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      minLength={6}
                      required
                    />
                  </label>

                  <button
                    className="primary-button submit-button"
                    disabled={busy}
                  >
                    {busy
                      ? 'Even wachten...'
                      : mode === 'login'
                        ? 'Inloggen'
                        : 'Account aanmaken'}
                  </button>
                </form>
              </>
            )}

            {notice && (
              <p className="notice" role="status">
                {notice}
              </p>
            )}
          </div>
        </section>
      </main>

      <footer>
        <h3>🍕 Bella Italia</h3>
        <p>De smaak van Italië, bij jou thuis.</p>
        <small>© 2026 Bella Italia</small>
      </footer>
    </div>
  );
}

export default App;
