import "./highlights.css";

function Seal() {
  return (
    <div className="seal">
      <div className="seal__src">
        <span className="seal__key">
          <span data-icon="key-round" data-size="14"></span>STRIPE_SECRET_KEY
        </span>
        <span className="seal__val">
          <span className="seal__plain">sk_live_51HxQ8k2Lm</span>
          <span className="seal__cipher">7f3a9c21e04b58d6</span>
        </span>
      </div>
      <span className="seal__pipe" aria-hidden="true">
        <i></i>
      </span>
      <div className="seal__gate">
        <span className="seal__lock" data-icon="lock-keyhole" data-size="16"></span>
        <span className="seal__algo">AES-256-GCM</span>
      </div>
      <span className="seal__pipe" aria-hidden="true">
        <i></i>
      </span>
      <div className="seal__db">
        <span className="seal__db-head">
          <span data-icon="container" data-size="14"></span>secrets table
        </span>
        <span className="seal__row">
          <b>01</b>9f3a 77c1 e0b2 4d18
        </span>
        <span className="seal__row">
          <b>02</b>c4e1 0a96 3b7d f25a
        </span>
        <span className="seal__row">
          <b>03</b>5d82 e9f0 14ac 6b03
        </span>
      </div>
    </div>
  );
}

function Guard() {
  return (
    <div className="guard guard--compact">
      <div className="guard__win">
        <div className="guard__bar">
          <span data-icon="lock" data-size="14"></span>
          <span>
            Save 3 changes to <b>production</b>
          </span>
        </div>
        <p className="guard__hint">Production is protected. Type its name to continue.</p>
        <div className="guard__input">
          <span className="guard__typed">production</span>
          <i className="guard__caret"></i>
        </div>
        <div className="guard__foot">
          <span className="guard__btn guard__btn--ghost">Cancel</span>
          <span className="guard__btn guard__btn--go">Save changes</span>
        </div>
      </div>
      <div className="guard__toast">
        <span data-icon="check" data-size="14"></span>Saved to production
      </div>
    </div>
  );
}

function Share() {
  return (
    <div className="share">
      <div className="share__link">
        <span data-icon="link-2" data-size="14"></span>
        <code>secmgr.xyz/s/8fK2</code>
        <span className="share__views">
          <span className="share__views-a">1 view left</span>
          <span className="share__views-b">0 views left</span>
        </span>
      </div>
      <div className="share__card">
        <span className="share__label">WEBHOOK_SECRET</span>
        <span className="share__value">
          <span className="share__masked">{"•".repeat(16)}</span>
          <span className="share__clear">whsec_4Gk9PzR2xLm</span>
        </span>
        <span className="share__foot">
          <span className="share__timer">
            <span data-icon="timer-reset" data-size="14"></span>Expires in 24h
          </span>
        </span>
      </div>
      <div className="share__stamp">
        <span data-icon="eye-off" data-size="14"></span>Link expired
      </div>
    </div>
  );
}

function Cmdk() {
  return (
    <div className="cmdk cmdk--compact">
      <div className="cmdk__win">
        <div className="cmdk__search">
          <span data-icon="search" data-size="16"></span>
          <span className="cmdk__q">
            <span className="cmdk__typed">stripe</span>
            <i className="cmdk__caret"></i>
          </span>
          <span className="kbd-group">
            <kbd className="kbd kbd--sm">&#8984;</kbd>
            <kbd className="kbd kbd--sm">K</kbd>
          </span>
        </div>
        <div className="cmdk__lists">
          <ul className="cmdk__list cmdk__list--all">
            <li>
              <span data-icon="folder" data-size="14"></span>
              <span className="cmdk__name">lumen-api</span>
              <em>Project</em>
            </li>
            <li>
              <span data-icon="layers" data-size="14"></span>
              <span className="cmdk__name">production</span>
              <em>Environment</em>
            </li>
            <li>
              <span data-icon="key-round" data-size="14"></span>
              <span className="cmdk__name">DATABASE_URL</span>
              <em>Secret</em>
            </li>
            <li>
              <span data-icon="user-plus" data-size="14"></span>
              <span className="cmdk__name">Invite a member</span>
              <em>Action</em>
            </li>
          </ul>
          <ul className="cmdk__list cmdk__list--found">
            <li className="is-on">
              <span data-icon="key-round" data-size="14"></span>
              <span className="cmdk__name">STRIPE_SECRET_KEY</span>
              <em>production</em>
            </li>
            <li>
              <span data-icon="key-round" data-size="14"></span>
              <span className="cmdk__name">STRIPE_WEBHOOK_SECRET</span>
              <em>staging</em>
            </li>
            <li>
              <span data-icon="git-compare-arrows" data-size="14"></span>
              <span className="cmdk__name">Compare STRIPE_SECRET_KEY</span>
              <em>Action</em>
            </li>
            <li>
              <span data-icon="history" data-size="14"></span>
              <span className="cmdk__name">Activity for STRIPE_SECRET_KEY</span>
              <em>Action</em>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function Rot() {
  return (
    <div className="rot">
      <div className="rot__ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle className="rot__track" cx="60" cy="60" r="52" />
          <circle className="rot__arc" cx="60" cy="60" r="52" pathLength="100" />
        </svg>
        <div className="rot__center">
          <span className="rot__days"></span>
          <small>days left</small>
        </div>
        <span className="rot__badge">
          <span data-icon="timer-reset" data-size="14"></span>Rotate now
        </span>
      </div>
      <ul className="rot__list">
        <li>
          <span data-icon="key-round" data-size="14"></span>
          <code>JWT_SIGNING_KEY</code>
          <em>every 90d</em>
        </li>
        <li>
          <span data-icon="key-round" data-size="14"></span>
          <code>RESEND_API_KEY</code>
          <em>every 30d</em>
        </li>
      </ul>
    </div>
  );
}

const FEED_ROWS = [
  { who: "PR", name: "Priya", text: "updated", key: "STRIPE_SECRET_KEY", env: "staging", color: "amber", time: "now" },
  { who: "JW", name: "Jonas", text: "revealed", key: "DATABASE_URL", env: "production", color: "rose", time: "4m" },
  {
    who: "CD",
    name: "ci-deploy",
    text: "read 23 secrets from",
    key: "",
    env: "production",
    color: "rose",
    time: "9m",
    token: true,
  },
  { who: "MK", name: "Mei", text: "created", key: "SENTRY_DSN", env: "development", color: "blue", time: "21m" },
];

function Feed() {
  const list = FEED_ROWS.concat(FEED_ROWS);
  return (
    <div className="feed">
      <div className="feed__win">
        <div className="feed__head">
          <span data-icon="history" data-size="14"></span>Activity
          <span className="feed__live">
            <i></i>Live
          </span>
        </div>
        <div className="feed__clip">
          <ul className="feed__list">
            {list.map((r, i) => (
              <li key={`${r.who}-${i}`} className="feed__row">
                <span className={`feed__av${r.token ? " feed__av--token" : ""}`}>
                  {r.token ? <span data-icon="square-terminal" data-size="14"></span> : r.who}
                </span>
                <span className="feed__text">
                  <b>{r.name}</b> {r.text}
                  {r.key ? <code>{r.key}</code> : null}
                  <span className={`feed__env feed__env--${r.color}`}>
                    <i></i>
                    {r.env}
                  </span>
                </span>
                <span className="feed__time">{r.time}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Tok() {
  return (
    <div className="tok tok--compact">
      <div className="tok__card tok__card--a">
        <div className="tok__head">
          <span data-icon="square-terminal" data-size="14"></span>ci-deploy
          <span className="tok__scope">read</span>
        </div>
        <code className="tok__secret">smg_live_7Hk2{"•".repeat(8)}Qp4</code>
        <div className="tok__meta">
          <span>production</span>
          <span>Expires in 29 days</span>
          <span className="tok__used">
            Used <b>2m ago</b>
          </span>
        </div>
      </div>
    </div>
  );
}

function Host() {
  return (
    <div className="host host--compact">
      <div className="host__term">
        <span className="host__pr">$</span>
        <span className="host__typed">docker run ghcr.io/secmgr/secmgr</span>
        <i className="host__caret"></i>
      </div>
      <div className="host__stack">
        <div className="host__node host__node--app">
          <span className="host__dot"></span>
          <span>secmgr</span>
          <small>:3000</small>
        </div>
      </div>
    </div>
  );
}

const TILES = [
  {
    id: "seal",
    size: "hero",
    tint: true,
    lag: 0,
    tone: "teal",
    title: "Sealed before it is stored.",
    body: "Every value is encrypted with AES-256-GCM under its project's own key. The database only ever holds ciphertext.",
    Art: Seal,
  },
  {
    id: "guard",
    size: "compact",
    lag: 0.1,
    tone: "rose",
    title: "Production asks first.",
    body: "Type its name to save.",
    Art: Guard,
  },
  {
    id: "cmdk",
    size: "compact",
    lag: 0.16,
    tone: "blue",
    title: "Jump to anything.",
    body: "Press \u2318K from anywhere.",
    Art: Cmdk,
  },
  {
    id: "rot",
    size: "tall",
    lag: 0.05,
    tone: "orange",
    title: "Rotate on schedule.",
    body: "Set a rotation window per secret. A badge appears the day a key is due.",
    Art: Rot,
  },
  {
    id: "tok",
    size: "compact",
    lag: 0.2,
    tone: "amber",
    title: "Tokens for machines.",
    body: "Scoped, with expiry and last used.",
    Art: Tok,
  },
  {
    id: "host",
    size: "compact",
    lag: 0.26,
    tone: "gray",
    title: "Yours to run.",
    body: "Self-host from a single container.",
    tag: "Planned",
    Art: Host,
  },
  {
    id: "feed",
    size: "hero",
    lag: 0.08,
    tone: "green",
    title: "A trail for every read.",
    body: "Who did what to which key in which environment, and when. Each entry opens its diff.",
    Art: Feed,
  },
  {
    id: "share",
    size: "tall",
    tint: true,
    lag: 0.3,
    tone: "violet",
    title: "Share once. Then it is gone.",
    body: "Send a single value through a link that expires after one view or 24 hours.",
    Art: Share,
  },
];

export function Highlights() {
  return (
    <section className="hl" id="highlights" data-theme="light" data-flip aria-labelledby="hl-title">
      <div className="hl__head" data-reveal>
        <h2 className="section-title" id="hl-title">
          Watch it work.
          <br />
          <span className="title-light">Each feature, up close.</span>
        </h2>
      </div>
      <div className="bento__grid" id="bento">
        {TILES.map(({ id, size, tint, lag, tone, title, body, tag, Art }) => (
          <article
            key={id}
            className={`bt bt--${id} bt--${size}${tint ? " bt--tint" : ""}`}
            data-theme={tint ? "dark" : undefined}
            style={{ "--bt-c": `var(--env-${tone})`, "--lag": lag }}
          >
            <header className="bt__copy">
              <h3 className="bt__title">
                {title}
                {tag ? <span className="bt__tag">{tag}</span> : null}
              </h3>
              <p className="bt__body">{body}</p>
            </header>
            <div className="bt__art" aria-hidden="true">
              <Art />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
