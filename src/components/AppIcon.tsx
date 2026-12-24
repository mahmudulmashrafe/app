export function AppIcon({ app }: { app: { name: string; icon: string } }) {
  return app.icon
    ? <img className="icon" src={app.icon} alt="" width={512} height={512} />
    : <div className="icon letter" aria-hidden="true"><span>{(app.name[0] || "?").toUpperCase()}</span></div>;
}
