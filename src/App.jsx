
import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  ArrowDown,
  ArrowLeft,
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Gift,
  Heart,
  Image as ImageIcon,
  LockKeyhole,
  LogOut,
  Send,
  Sparkles,
  X
} from 'lucide-react';

// ==========================================
// SUPABASE CONNECTION
// ==========================================

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey)
    : null;

// ==========================================
// FAMILY PHOTOS
// ==========================================

const photos = Array.from({ length: 12 }, (_, i) => ({
  src: `${import.meta.env.BASE_URL}images/image${i + 1}.jpeg`,
  fallback: `${import.meta.env.BASE_URL}images/memory-${i + 1}.svg`,
  alt: `Family memory ${i + 1}`
}));

// ==========================================
// SCRATCH CARD MESSAGES
// ==========================================

const scratchWords = [
  'Your love is the strength of our family.',
  'May every day bring you peace, health and happiness.',
  'You are our hero, our guide and our forever inspiration.',
  'The best gift is having you in our lives.'
];

// ==========================================
// UNIQUE VISITOR TOKEN
// ==========================================

const getToken = () => {
  let token = localStorage.getItem('papa_sender_token');

  if (!token) {
    token = crypto.randomUUID();
    localStorage.setItem('papa_sender_token', token);
  }

  return token;
};

// ==========================================
// MAIN APP
// ==========================================

function App() {

  // ----------------------------------------
  // STATES
  // ----------------------------------------

  const [adminMode, setAdminMode] = useState(
    new URLSearchParams(location.search).has('admin')
  );

  const [photo, setPhoto] = useState(null);

  const [name, setName] = useState('');
  const [wish, setWish] = useState('');

  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const [scratch, setScratch] = useState(-1);
  const [scratched, setScratched] = useState(false);

  const [myWishes, setMyWishes] = useState([]);
  const [allWishes, setAllWishes] = useState([]);

  const [newReply, setNewReply] = useState(false);

  const [session, setSession] = useState(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [adminWishes, setAdminWishes] = useState([]);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replying, setReplying] = useState('');

  const connected = !!supabase;

  // ----------------------------------------
  // LOAD ALL PUBLIC WISHES
  // ----------------------------------------

  const refreshAllWishes = async () => {
    if (!supabase) return;

    const { data, error } = await supabase.rpc(
      'get_public_wishes'
    );

    if (error) {
      console.error('Unable to load public wishes:', error);
      return;
    }

    setAllWishes(data || []);
  };

  // Automatically refresh public wishes every 12 seconds

  useEffect(() => {
    if (!supabase) return;

    refreshAllWishes();

    const timer = setInterval(refreshAllWishes, 12000);

    return () => clearInterval(timer);
  }, []);

  // ----------------------------------------
  // SUPABASE AUTHENTICATION
  // ----------------------------------------

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // ----------------------------------------
  // LOAD PERSONAL WISHES
  // ----------------------------------------

  const refreshMyWishes = async () => {
    if (!supabase) return;

    const token = getToken();

    const { data, error } = await supabase.rpc(
      'get_my_wishes',
      {
        p_sender_token: token
      }
    );

    if (error) {
      console.error('Unable to load personal wishes:', error);
      return;
    }

    if (data) {
      setMyWishes(data);

      const unseenReplies = data.filter(
        (item) =>
          item.reply &&
          !localStorage.getItem(
            `seen_${item.id}_${item.reply}`
          )
      );

      if (unseenReplies.length > 0) {
        setNewReply(true);

        if (
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          new Notification('A reply from Dharmesh 💛', {
            body: 'Your birthday wish has received a reply.'
          });
        }

        unseenReplies.forEach((item) => {
          localStorage.setItem(
            `seen_${item.id}_${item.reply}`,
            '1'
          );
        });
      }
    }
  };

  useEffect(() => {
    if (!supabase) return;

    refreshMyWishes();

    const timer = setInterval(refreshMyWishes, 12000);

    return () => clearInterval(timer);
  }, []);

  // ----------------------------------------
  // SUBMIT A BIRTHDAY WISH
  // ----------------------------------------

  const submitWish = async (e) => {
    e.preventDefault();

    setError('');
    setSent(false);

    if (!name.trim() || !wish.trim()) {
      setError('Please enter your name and your birthday wish.');
      return;
    }

    if (!supabase) {
      setError('The backend is not connected. Please check your Supabase configuration.');
      return;
    }

    setSending(true);

    const { error } = await supabase
      .from('wishes')
      .insert({
        sender_name: name.trim(),
        message: wish.trim(),
        sender_token: getToken()
      });

    setSending(false);

    if (error) {
      setError(error.message);
      return;
    }

    setSent(true);

    setName('');
    setWish('');

    // Refresh both personal and public wishes immediately
    await Promise.all([
      refreshMyWishes(),
      refreshAllWishes()
    ]);
  };

  // ----------------------------------------
  // ADMIN LOGIN
  // ----------------------------------------

  const login = async (e) => {
    e.preventDefault();

    if (!supabase) return;

    setLoginError('');

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      setLoginError(error.message);
    } else {
      setSession(data.session);
    }
  };

  // ----------------------------------------
  // LOAD ADMIN WISHES
  // ----------------------------------------

  const loadAdmin = async () => {
    if (!supabase || !session) return;

    const { data, error } = await supabase
      .from('wishes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Unable to load admin wishes:', error);
      return;
    }

    setAdminWishes(data || []);
  };

  useEffect(() => {
    loadAdmin();
  }, [session]);

  // ----------------------------------------
  // SEND ADMIN REPLY
  // ----------------------------------------

  const sendReply = async (id) => {
    if (!supabase) return;

    const reply = (replyDrafts[id] || '').trim();

    if (!reply) return;

    setReplying(id);

    const { error } = await supabase
      .from('wishes')
      .update({
        reply,
        replied_at: new Date().toISOString()
      })
      .eq('id', id);

    setReplying('');

    if (error) {
      alert(error.message);
      return;
    }

    setReplyDrafts((previous) => ({
      ...previous,
      [id]: ''
    }));

    await Promise.all([
      loadAdmin(),
      refreshAllWishes(),
      refreshMyWishes()
    ]);
  };

  // ----------------------------------------
  // ADMIN LOGOUT
  // ----------------------------------------

  const logout = async () => {
    if (!supabase) return;

    await supabase.auth.signOut();
    setSession(null);
    setAdminWishes([]);
  };

  // ----------------------------------------
  // BROWSER NOTIFICATIONS
  // ----------------------------------------

  const allowNotifications = async () => {
    if (!('Notification' in window)) {
      alert('This browser does not support notifications.');
      return;
    }

    const permission = await Notification.requestPermission();

    if (permission === 'granted') {
      new Notification('Notifications enabled 💛', {
        body: 'We will let you know when Dharmesh replies to your wish while this website is open.'
      });
    }
  };

  // ==========================================
  // ADMIN DASHBOARD
  // ==========================================

  if (adminMode) {
    return (
      <main className="admin-page">

        <button
          className="back-link"
          onClick={() => {
            history.replaceState({}, '', location.pathname);
            setAdminMode(false);
          }}
        >
          <ArrowLeft size={16} />
          Back to celebration
        </button>

        <div className="admin-shell">

          <div className="eyebrow">
            <LockKeyhole size={14} />
            PRIVATE FAMILY ADMIN
          </div>

          <h1>
            Wish <em>Dashboard</em>
          </h1>

          {!connected ? (
            <p className="muted">
              Connect Supabase using the setup instructions first.
            </p>
          ) : !session ? (

            <form className="admin-login" onSubmit={login}>

              <label>
                Admin email

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>

              <label>
                Password

                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </label>

              {loginError && (
                <p className="error">{loginError}</p>
              )}

              <button className="gold-btn">
                Sign in
                <ArrowLeft className="flip" size={16} />
              </button>

              <p className="tiny">
                Create the admin user privately in Supabase Authentication.
                Do not add a public sign-up form.
              </p>

            </form>

          ) : (

            <>

              <div className="admin-top">

                <p className="muted">
                  All family birthday wishes · {adminWishes.length} messages
                </p>

                <button className="outline-btn" onClick={logout}>
                  <LogOut size={15} />
                  Sign out
                </button>

              </div>

              <button
                className="outline-btn"
                onClick={loadAdmin}
              >
                Refresh wishes
              </button>

              <div className="admin-list">

                {adminWishes.map((w) => (

                  <article className="admin-wish" key={w.id}>

                    <div className="admin-wish-head">
                      <strong>{w.sender_name}</strong>

                      <span>
                        {new Date(w.created_at).toLocaleString()}
                      </span>
                    </div>

                    <p>{w.message}</p>

                    {w.reply && (
                      <div className="existing-reply">
                        <b>Your reply</b>
                        <p>{w.reply}</p>
                      </div>
                    )}

                    <div className="reply-row">

                      <textarea
                        placeholder="Write a personal reply…"
                        value={
                          replyDrafts[w.id] ?? w.reply ?? ''
                        }
                        onChange={(e) =>
                          setReplyDrafts((previous) => ({
                            ...previous,
                            [w.id]: e.target.value
                          }))
                        }
                      />

                      <button
                        className="gold-btn"
                        disabled={replying === w.id}
                        onClick={() => sendReply(w.id)}
                      >
                        {replying === w.id
                          ? 'Sending…'
                          : 'Send reply'}

                        <Send size={15} />
                      </button>

                    </div>

                  </article>

                ))}

                {!adminWishes.length && (
                  <p className="muted">
                    No wishes have arrived yet.
                  </p>
                )}

              </div>

            </>

          )}

        </div>

      </main>
    );
  }

  // ==========================================
  // MAIN BIRTHDAY WEBSITE
  // ==========================================

  return (
    <>

      {/* HEADER */}

      <header className="topbar">

        <a className="brand" href="#home">
          <Crown size={19} />
          <span>THE LEGEND</span>
        </a>

        <nav>
          <a href="#memories">Memories</a>
          <a href="#wishes">Send a wish</a>
          <a href="#finale">Celebrate</a>
        </nav>

        <button
          className="notify-btn"
          onClick={allowNotifications}
        >
          <Bell size={15} />
          <span>Notifications</span>
          {newReply && <i />}
        </button>

      </header>

      {/* HERO SECTION */}

      <section className="hero" id="home">

        <div className="hero-glow" />

        <div className="hero-content">

          <div className="eyebrow">
            <Sparkles size={14} />
            A CELEBRATION OF A LEGEND BIRTHDAY
          </div>

          <p className="hero-kicker">
            WITH LOVE, FROM ALL OF US
          </p>

          <h1>
            HAPPY BIRTHDAY
            <br />
            <em>DEAR PAPA (Dharmesh)</em>
            <br />
          </h1>

          <div className="gold-rule" />

          <p className="hero-sub">
            A life that inspires. A heart that brings us together.
            <br />
            Today, we celebrate <strong>Dharmesh Birthday</strong>.
          </p>

          <a className="gold-btn hero-cta" href="#memories">
            Explore the celebration
            <ArrowDown size={16} />
          </a>

          <div className="hero-bottom">
            <span>EST. WITH LOVE</span>
            <span>★ &nbsp; OUR FOREVER HERO &nbsp; ★</span>
            <span>MADE FOR PAPA</span>
          </div>

        </div>

        <div className="hero-orbit orbit-one" />
        <div className="hero-orbit orbit-two" />

      </section>

      {/* MEMORIES SECTION */}

      <section className="section memories" id="memories">

        <div className="section-heading">

          <div className="eyebrow">
            CHAPTER 01 · OUR STORY
          </div>

          <h2>
            A Lane Full <em>of Memories</em>
          </h2>

          <p>
            Little windows into moments we will treasure forever.
          </p>

        </div>

        <div className="photo-grid">

          {photos.map((p, i) => (

            <button
              className={`photo-tile tile-${i + 1}`}
              key={i}
              onClick={() => setPhoto(i)}
              aria-label={`Open family memory ${i + 1}`}
            >

              <img
                src={p.src}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = p.fallback;
                }}
                alt={p.alt}
                loading="lazy"
                decoding="async"
              />

              <span className="photo-overlay">
                <ImageIcon size={20} />
                <small>
                  MEMORY {String(i + 1).padStart(2, '0')}
                </small>
              </span>

            </button>

          ))}

        </div>

      </section>

      {/* SCRATCH CARDS */}

      <section className="scratch-section">

        <div className="scratch-inner">

          <div className="eyebrow">
            CHAPTER 02 · A LITTLE SURPRISE
          </div>

          <h2>
            A Wish <em>Just for You</em>
          </h2>

          <p>
            Choose a golden card and uncover a little love.
          </p>

          <div className="scratch-cards">

            {scratchWords.map((w, i) => (

              <button
                key={i}
                className={`scratch-card ${
                  scratch === i && scratched ? 'revealed' : ''
                }`}
                onClick={() => {
                  setScratch(i);
                  setScratched(true);
                }}
              >

                <span className="scratch-star">✦</span>

                {scratch === i && scratched ? (
                  <>
                    <Heart size={24} />
                    <span>{w}</span>
                  </>
                ) : (
                  <>
                    <Gift size={29} />
                    <b>SCRATCH TO REVEAL</b>
                    <small>GOLDEN WISH · 0{i + 1}</small>
                  </>
                )}

              </button>

            ))}

          </div>

          <p className="scratch-hint">
            Tap a card to reveal its message.
          </p>

        </div>

      </section>

      {/* BIRTHDAY WISH FORM */}

      <section className="section wishes" id="wishes">

        <div className="section-heading">

          <div className="eyebrow">
            CHAPTER 03 · FROM THE HEART
          </div>

          <h2>
            Leave Your <em>Birthday Wish</em>
          </h2>

          <p>
            Every message becomes a little part of this celebration.
          </p>

        </div>

        <div className="wish-layout">

          <div className="wish-quote">

            <span className="quote-mark">“</span>

            <h3>
              The greatest gift is the love we share.
            </h3>

            <p>
              Write a message for Dharmesh Kapadia.
              He will be able to read it and reply to you here.
            </p>

            <div className="quote-sign">
              WITH LOVE, ALWAYS
              <Heart size={14} />
            </div>

          </div>

          <form className="wish-form" onSubmit={submitWish}>

            <label>
              Your name

              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                maxLength={70}
                required
              />
            </label>

            <label>
              Your birthday wish

              <textarea
                value={wish}
                onChange={(e) => setWish(e.target.value)}
                placeholder="Write something heartfelt for Papa…"
                rows={5}
                maxLength={1000}
                required
              />
            </label>

            <div className="form-bottom">

              <small>{wish.length}/1000 characters</small>

              <button
                className="gold-btn"
                disabled={sending}
              >
                {sending ? 'Sending…' : 'Send your wish'}
                <Send size={16} />
              </button>

            </div>

            {error && (
              <p className="error">{error}</p>
            )}

            {sent && (
              <div className="success-msg">
                <Check size={18} />

                <div>
                  <b>Your message has been sent to Dharmesh!</b>
                  <span>
                    Thank you for making his day special.
                  </span>
                </div>
              </div>
            )}

            <p className="tiny">
              Your name and birthday wish will be visible to everyone
              visiting this website.
            </p>

          </form>

        </div>

        {/* --------------------------------
            PUBLIC BIRTHDAY WISHES
        --------------------------------- */}

        <div className="my-replies">

          <div className="reply-title">

            <div>
              <div className="eyebrow">
                FROM OUR FAMILY
              </div>

              <h3>
                Birthday Wishes for Papa
              </h3>

              <small>
                {allWishes.length} birthday wishes
              </small>
            </div>

            <button
              className="outline-btn"
              onClick={refreshAllWishes}
            >
              <Bell size={14} />
              Refresh wishes
            </button>

          </div>

          {allWishes.length > 0 ? (

            allWishes.map((w) => (

              <article className="my-reply" key={w.id}>

                <b>{w.sender_name}</b>

                <p>{w.message}</p>

                {w.reply && (

                  <div className="dad-reply">

                    <span>REPLY FROM DHARMESH</span>

                    <p>{w.reply}</p>

                  </div>

                )}

                <small>
                  {new Date(w.created_at).toLocaleString()}
                </small>

              </article>

            ))

          ) : (

            <p className="muted">
              Be the first to send a birthday wish!
            </p>

          )}

        </div>

        {/* --------------------------------
            PERSONAL REPLIES
        --------------------------------- */}

        <div className="my-replies">

          <div className="reply-title">

            <div>
              <div className="eyebrow">
                A NOTE BACK TO YOU
              </div>

              <h3>
                Your Personal Replies
              </h3>
            </div>

            <button
              className="outline-btn"
              onClick={refreshMyWishes}
            >
              <Bell size={14} />
              Check replies
            </button>

          </div>

          {myWishes.length ? (

            myWishes.map((w) => (

              <article className="my-reply" key={w.id}>

                <b>Your wish · {w.sender_name}</b>

                <p>{w.message}</p>

                {w.reply ? (

                  <div className="dad-reply">
                    <span>REPLY FROM DHARMESH</span>
                    <p>{w.reply}</p>
                  </div>

                ) : (

                  <small>
                    Waiting for Dharmesh's reply…
                  </small>

                )}

              </article>

            ))

          ) : (

            <p className="muted">
              After sending a wish, any reply from Dharmesh
              will appear here on this device.
            </p>

          )}

        </div>

      </section>

      {/* GRAND FINALE */}

      <section className="finale" id="finale">

        <div className="eyebrow">
          THE GRAND FINALE
        </div>

        <h2>
          Make a <em>Wish, Papa!</em>
        </h2>

        <p>
          Today the candles shine a little brighter,
          because you make our lives brighter every day.
        </p>

        <div className="cake-scene">

          <div className="sparkle s1">✦</div>
          <div className="sparkle s2">✧</div>
          <div className="sparkle s3">✦</div>

          <div className="flame f1" />
          <div className="flame f2" />
          <div className="flame f3" />

          <div className="candle c1" />
          <div className="candle c2" />
          <div className="candle c3" />

          <div className="cake-top" />

          <div className="cake-layer layer-top">
            <i />
            <i />
            <i />
          </div>

          <div className="cake-layer layer-bottom">
            <i />
            <i />
            <i />
            <i />
          </div>

          <div className="cake-plate" />

        </div>

        <div className="final-message">

          <span>HAPPY BIRTHDAY</span>

          <h3>We love you, Papa.</h3>

          <p>
            Forever our strength. Forever our legend.
          </p>

        </div>

        <div className="final-stars">
          ✦ &nbsp; ✧ &nbsp; ✦ &nbsp; ✧ &nbsp; ✦
        </div>

      </section>

      {/* FOOTER */}

      <footer>

        <a className="brand" href="#home">
          <Crown size={17} />
          THE LEGEND
        </a>

        <span>
          CRAFTED WITH LOVE FOR DHARMESH
        </span>

        <a className="admin-link" href="?admin=1">
          Family admin
        </a>

      </footer>

      {/* --------------------------------
          PHOTO LIGHTBOX
      --------------------------------- */}

      {photo !== null && (

        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          onClick={() => setPhoto(null)}
        >

          <button
            className="lightbox-close"
            onClick={() => setPhoto(null)}
            aria-label="Close"
          >
            <X />
          </button>

          <button
            className="lightbox-arrow left"
            onClick={(e) => {
              e.stopPropagation();
              setPhoto((photo + photos.length - 1) % photos.length);
            }}
          >
            <ChevronLeft />
          </button>

          <img
            src={photos[photo].src}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = photos[photo].fallback;
            }}
            alt={photos[photo].alt}
            onClick={(e) => e.stopPropagation()}
          />

          <button
            className="lightbox-arrow right"
            onClick={(e) => {
              e.stopPropagation();
              setPhoto((photo + 1) % photos.length);
            }}
          >
            <ChevronRight />
          </button>

          <span>
            MEMORY {String(photo + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}
          </span>

        </div>

      )}

    </>
  );
}

export default App;
