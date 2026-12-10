import { useState } from "react";
import AccountPanel from "./AccountPanel";
import pokemon from "./pokemon.png";
import useAccountRequest, { getAccountSession } from "./useAccountRequest";

export default function LoginPage({
  initialLoginName = "",
  notice,
  onLoginSuccess,
  onNavigateToSignUp,
}) {
  const [email, setEmail] = useState(initialLoginName);
  const [password, setPassword] = useState("");
  const { error, pending, submit } = useAccountRequest();

  function handleSubmit(event) {
    event.preventDefault();
    const loginName = email.trim();
    submit({
      path: "/login",
      method: "POST",
      body: { loginName, password },
      fallback: "Couldn’t sign in. Please try again.",
      async onSuccess(response, signal) {
        const session = getAccountSession(await response.json(), loginName);
        if (!signal.aborted) onLoginSuccess(session);
      },
    });
  }

  return (
    <AccountPanel title="Sign in" image={pokemon}>
      <p className="account-intro">Sign in to build your Pokémon team and manage its moves.</p>
      {notice && !error && <p className="account-feedback" role="status">{notice}</p>}
      <form className="account-form" onSubmit={handleSubmit} aria-busy={pending}>
        <label>
          Email
          <input
            type="email"
            name="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        <label>
          Password
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        {error && <p className="account-feedback account-error" role="alert">{error}</p>}
        <button className="account-primary" type="submit" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="account-footer">
        New here?{" "}
        <button className="account-link" type="button" onClick={onNavigateToSignUp}>
          Create an account
        </button>
      </p>
    </AccountPanel>
  );
}
