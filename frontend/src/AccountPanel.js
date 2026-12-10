import "./account.css";

export default function AccountPanel({ title, image, children }) {
  return (
    <section className="account-page" aria-labelledby="account-title">
      <div className="account-card">
        <div className="account-art" aria-hidden="true">
          <img src={image} alt="" width="192" height="192" />
        </div>
        <div className="account-card-content">
          <h1 id="account-title">{title}</h1>
          {children}
        </div>
      </div>
    </section>
  );
}
