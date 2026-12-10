import { useState } from "react";
import { userPath } from "./api";
import useAccountRequest, { getAccountSession } from "./useAccountRequest";
import "./account.css";

export default function Setting({ loginName, onLogout, onSessionChange }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [notice, setNotice] = useState("");
  const { error, pending, submit } = useAccountRequest();

  function handleSubmit(event) {
    event.preventDefault();
    setNotice("");
    submit({
      path: `${userPath(loginName)}/password`,
      method: "PUT",
      body: { currentPassword, newPassword },
      fallback: "Couldn’t change your password. Please try again.",
      async onSuccess(response, signal) {
        const session = getAccountSession(await response.json(), loginName);
        if (signal.aborted) return;

        onSessionChange(session);
        setCurrentPassword("");
        setNewPassword("");
        setNotice("Password changed.");
      },
    });
  }

  return (
    <section className="settings-page" aria-labelledby="settings-title">
      <h1 id="settings-title">Settings</h1>
      <div className="settings-card">
        <h2>Change password</h2>
        <form className="account-form" onSubmit={handleSubmit} aria-busy={pending}>
          <label>
            Current password
            <input
              type="password"
              name="currentPassword"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
            />
          </label>
          <label>
            New password
            <input
              type="password"
              name="newPassword"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
            />
          </label>
          {error && <p className="account-feedback account-error" role="alert">{error}</p>}
          {notice && <p className="account-feedback" role="status">{notice}</p>}
          <button className="account-primary" type="submit" disabled={pending}>
            {pending ? "Changing password…" : "Change password"}
          </button>
        </form>
      </div>
      <div className="settings-card settings-session">
        <div>
          <h2>Signed in as</h2>
          <p>{loginName}</p>
        </div>
        <button className="account-secondary" type="button" onClick={onLogout}>Sign out</button>
      </div>
    </section>
  );
}
