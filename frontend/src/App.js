import { useEffect, useRef, useState } from "react";
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import AboutUs from "./aboutUs";
import { readSession, SESSION_EXPIRED, SESSION_KEY, writeSession } from "./api";
import LoginPage from "./loginPage";
import PokemonInfoPage from "./pokemonInfoPage";
import PokemonStats from "./pokemonStats";
import Setting from "./setting";
import SignUp from "./signUp";
import TeamList from "./teamList";
import "./App.css";

function ProtectedRoutes({ session }) {
  const location = useLocation();

  if (!session) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ returnTo: location.pathname + location.search }}
      />
    );
  }

  return <Outlet key={session.loginName} />;
}

function MovesRoute({ loginName }) {
  const { pokemonId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const returnTo = location.state?.returnTo;

  function goBack() {
    if (returnTo === "/team" || returnTo === "/team/manage") {
      navigate(-1);
    } else {
      navigate("/team/manage", { replace: true });
    }
  }

  return (
    <PokemonInfoPage
      key={pokemonId}
      id={pokemonId}
      loginName={loginName}
      onBack={goBack}
    />
  );
}

function App() {
  const [session, setSession] = useState(readSession);
  const [sessionNotice, setSessionNotice] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const main = useRef(null);
  const previousPath = useRef(location.pathname);
  const home = session ? "/team" : "/login";

  useEffect(() => {
    if (previousPath.current !== location.pathname) {
      previousPath.current = location.pathname;
      main.current.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [location.pathname]);

  useEffect(() => {
    function expireSession(event) {
      if (readSession()?.token === event.detail) {
        writeSession(null);
        setSession(null);
        setSessionNotice("Your session expired. Sign in to continue.");
      }
    }

    function syncSession(event) {
      if (event.key === SESSION_KEY || event.key === null) {
        setSession(readSession());
      }
    }

    window.addEventListener(SESSION_EXPIRED, expireSession);
    window.addEventListener("storage", syncSession);
    return () => {
      window.removeEventListener(SESSION_EXPIRED, expireSession);
      window.removeEventListener("storage", syncSession);
    };
  }, []);

  function saveSession(nextSession) {
    writeSession(nextSession);
    setSession(nextSession);
  }

  function signIn(nextSession) {
    saveSession(nextSession);
    setSessionNotice("");
    navigate(location.state?.returnTo || "/team", { replace: true });
  }

  function signOut() {
    saveSession(null);
    setSessionNotice("");
    navigate("/login", { replace: true });
  }

  function openMoves(id) {
    navigate(`/team/${encodeURIComponent(id)}/moves`, {
      state: { returnTo: location.pathname },
    });
  }

  function openSignup() {
    navigate("/signup", { state: { ...location.state, fromLogin: true } });
  }

  function leaveSignup() {
    if (location.state?.fromLogin) {
      navigate(-1);
    } else {
      navigate("/login", { replace: true });
    }
  }

  function skipToContent(event) {
    event.preventDefault();
    main.current.focus();
  }

  return (
    <>
      <a className="skip-link" href="#main-content" onClick={skipToContent}>
        Skip to content
      </a>
      <header className="site-header">
        <div className="site-header-inner">
          <Link className="site-brand" to={home}>
            <span className="site-brand-icon" aria-hidden="true" />
            Pokémon Teambuilder
          </Link>
          <nav className="site-nav" aria-label="Main navigation">
            {session ? (
              <>
                <NavLink to="/team" end>My team</NavLink>
                <NavLink to="/team/manage">Manage Pokémon</NavLink>
                <NavLink to="/settings">Settings</NavLink>
              </>
            ) : (
              <NavLink to="/about">About</NavLink>
            )}
          </nav>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} ref={main}>
        <Routes>
          <Route path="/" element={<Navigate to={home} replace />} />
          <Route
            path="/login"
            element={session ? <Navigate to="/team" replace /> : (
              <LoginPage
                initialLoginName={location.state?.initialLoginName}
                notice={location.state?.notice || sessionNotice}
                onLoginSuccess={signIn}
                onNavigateToSignUp={openSignup}
              />
            )}
          />
          <Route
            path="/signup"
            element={session ? <Navigate to="/team" replace /> : (
              <SignUp
                onBack={leaveSignup}
                onSubmit={(loginName) => navigate("/login", {
                  replace: true,
                  state: {
                    returnTo: location.state?.returnTo,
                    initialLoginName: loginName,
                    notice: "Account created. Sign in to build your team.",
                  },
                })}
              />
            )}
          />
          <Route path="/about" element={<AboutUs onBack={() => navigate(home)} />} />
          <Route element={<ProtectedRoutes session={session} />}>
            <Route path="/team" element={
              <PokemonStats
                loginName={session?.loginName}
                onAddPokemon={() => navigate("/team/manage")}
                onPokemonInfo={openMoves}
              />
            } />
            <Route path="/team/manage" element={
              <TeamList
                loginName={session?.loginName}
                onBack={() => navigate("/team")}
                onPokemonInfo={openMoves}
              />
            } />
            <Route path="/team/:pokemonId/moves" element={
              <MovesRoute loginName={session?.loginName} />
            } />
            <Route path="/settings" element={
              <Setting
                loginName={session?.loginName}
                onLogout={signOut}
                onSessionChange={saveSession}
              />
            } />
          </Route>
          <Route path="*" element={<Navigate to={home} replace />} />
        </Routes>
      </main>
    </>
  );
}

export default App;
