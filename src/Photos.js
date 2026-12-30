const src = n => `${process.env.PUBLIC_URL}/${n}.jpg`;
const CSS = `
.pb{background:#fff;padding:56px 24px;text-align:center}
.pb h2{font:400 clamp(28px,4vw,42px) 'Fredoka One',cursive;color:#1F0056;margin:0 0 26px}
.pb-grid{max-width:900px;margin:auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px}
.pb img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:24px;display:block}
.pb-two{max-width:1140px;margin:auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:40px;align-items:center}
.pb-contact{order:2;display:block;box-sizing:border-box;width:100%;height:100%;max-height:640px;object-fit:cover;object-position:35% 50%;border-radius:28px;border:8px solid #fff;box-shadow:0 20px 45px #1F005626}
`;
export function PhotoBand() {
  return (
    <section className="pb">
      <style>{CSS}</style>
      <h2>Curious kids make great builders</h2>
      <div className="pb-grid">
        <img loading="lazy" src={src("kids-cheer")} alt="Children cheering outdoors" />
        <img loading="lazy" src={src("kids-climb")} alt="Children climbing a rope frame" />
      </div>
    </section>
  );
}
export function ContactPhoto() {
  return <><style>{CSS}</style><img className="pb-contact" loading="lazy" src={src("contact-family")} alt="A mother and daughter smiling at a laptop" /></>;
}
