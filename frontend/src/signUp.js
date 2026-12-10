import { useState } from "react";
import AccountPanel from "./AccountPanel";
import pokemon from "./pokemon2.png";
import useAccountRequest from "./useAccountRequest";

export default function SignUp({ onBack, onSubmit }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { error, pending, submit } = useAccountRequest();

  function handleSubmit(event) {
    event.preventDefault();
    const loginName = email.trim();
    submit({
      path: "/signup",
      method: "POST",
      body: { loginName, password },
      fallback: "Couldn’t create your account. Please try again.",
      onSuccess() {
        onSubmit(loginName);
      },
    });
  }

  return (
    <AccountPanel title="Create an account" image={pokemon}>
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
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        {error && <p className="account-feedback account-error" role="alert">{error}</p>}
        <button className="account-primary" type="submit" disabled={pending}>
          {pending ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="account-footer">
        Already have an account?{" "}
        <button className="account-link" type="button" onClick={onBack}>Sign in</button>
      </p>
    </AccountPanel>
  );
}
