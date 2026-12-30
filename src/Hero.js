import { useState } from "react";
const img = n => `${process.env.PUBLIC_URL}/${n}`;
const CSS = `
.hr{position:relative;overflow:hidden;background:#EEF6FF;color:#2B2440;padding:140px 24px 56px;font-family:Nunito,sans-serif}
.hr-bg{position:absolute;inset:0;background:url(${img("hero-bg.jpg")}) center/cover;opacity:.16;-webkit-mask-image:linear-gradient(#000 55%,transparent 96%);mask-image:linear-gradient(#000 55%,transparent 96%)}
.hr-in{position:relative;max-width:1500px;margin:auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:40px;align-items:center}
.hr h1{font-size:clamp(34px,4.4vw,54px);line-height:1.18;font-weight:900;margin:0 0 22px}
.hr h1 u{text-decoration:underline;text-decoration-color:#A3E635;text-decoration-thickness:5px;text-underline-offset:7px}
.hr ul{list-style:none;padding:0;margin:0 0 26px;font-size:19px}
.hr li{margin-bottom:10px;display:flex;gap:12px}
.hr li::before{content:"✓";color:#2563EB;font-weight:900}
.hr-form{display:flex;flex-wrap:wrap;gap:10px;max-width:560px}
.hr-form select,.hr-form input{font:700 17px Nunito,sans-serif;padding:16px 12px;border:2px solid #D6E6FA;border-radius:10px;background:#fff;color:#2B2440}
.hr-form input{flex:1;min-width:150px}
.hr-form button{font:800 18px Nunito,sans-serif;background:#2563EB;color:#fff;border:0;border-radius:10px;padding:16px 24px;cursor:pointer}
.hr-stats{display:flex;flex-wrap:wrap;gap:36px;margin-top:34px}
.hr-stats b{display:block;font-size:30px;font-weight:900}
.hr-art{display:flex;justify-content:center}
.hr-cloud{width:100%;max-width:900px;height:auto}
@media(min-width:900px){.hr{min-height:100vh;box-sizing:border-box;padding:110px 24px 30px;display:flex;align-items:center}.hr-in{width:100%;grid-template-columns:.8fr 1.2fr;gap:20px}}
`;

export default function Hero({ setScreen }) {
  const [code, setCode] = useState("+44");
  const [phone, setPhone] = useState("");
  const photo = img("hero-huddle.jpg");
  function send(e) {
    e.preventDefault();
    const text = `Hi DibsOnAI, I’d like a free trial lesson. My number is ${code} ${phone}.`;
    window.open("https://wa.me/917217890305?text=" + encodeURIComponent(text), "_blank");
  }
  return (
    <section id="home" className="hr">
      <style>{CSS}</style>
      <div className="hr-bg" />
      <div className="hr-in">
        <div>
          <h1>Live <u>online AI and coding classes</u> for kids and teens to become tomorrow’s builders</h1>
          <ul><li>1-on-1 live lessons</li><li>Learn from a mentor with 13+ years of teaching</li><li>Every session ends with something your child made</li></ul>
          <form className="hr-form" onSubmit={send}>
            <select value={code} onChange={e => setCode(e.target.value)} aria-label="Country code">
              {[["+44","UK"],["+1","US"],["+971","UAE"],["+966","KSA"],["+974","Qatar"],["+91","India"]].map(([v, n]) => <option key={v} value={v}>{n} {v}</option>)}
            </select>
            <input type="tel" inputMode="tel" required pattern="[0-9 ]{7,15}" placeholder="Phone number" aria-label="Phone number" value={phone} onChange={e => setPhone(e.target.value)} />
            <button>Try a free lesson</button>
          </form>
          <p><small>Opens WhatsApp so you can send us your request.</small></p>
          <div className="hr-stats"><div><b>50+</b>Happy kids</div><div><b>4.9★</b>Rating</div><div><b>6–17</b>Ages</div></div>
        </div>
        <div className="hr-art">
<svg viewBox="0 0 620 500" className="hr-cloud" role="img" aria-label="Children smiling down at the camera">
<defs><clipPath id="cl"><ellipse cx="320" cy="290" rx="235" ry="166"/><circle cx="390" cy="200" r="120"/><circle cx="490" cy="265" r="105"/><circle cx="175" cy="325" r="110"/></clipPath></defs>
<g fill="#E8F1FF"><ellipse cx="300" cy="270" rx="250" ry="195"/><circle cx="410" cy="190" r="128"/></g>
<image href={photo} x="35" y="80" width="570" height="380" preserveAspectRatio="xMidYMid slice" clipPath="url(#cl)"/>
<circle cx="40" cy="270" r="20" fill="#A3E635" opacity=".75"/><circle cx="80" cy="385" r="48" fill="#06B6D4" opacity=".22"/><circle cx="560" cy="85" r="52" fill="#6D4AFF" opacity=".13"/><circle cx="592" cy="45" r="13" fill="#00A8FF" opacity=".55"/><circle cx="505" cy="440" r="45" fill="#2563EB" opacity=".18"/><circle cx="575" cy="190" r="19" fill="#4F46E5" opacity=".3"/>
<g><rect x="34" y="34" width="200" height="132" rx="16" fill="#fff" stroke="#D6E6FA"/><circle cx="52" cy="52" r="5" fill="#06B6D4"/><circle cx="68" cy="52" r="5" fill="#A3E635"/><circle cx="84" cy="52" r="5" fill="#22C55E"/><path d="M62 76l-12 11 12 11M90 76l12 11-12 11M82 72l-12 30" fill="none" stroke="#2563EB" strokeWidth="5" strokeLinecap="round"/><g strokeWidth="7" strokeLinecap="round"><path stroke="#06B6D4" d="M52 120H150"/><path stroke="#22C55E" d="M164 120H206"/><path stroke="#6D4AFF" d="M52 138H92"/><path stroke="#FFC83D" d="M106 138H214"/></g></g>
</svg>
        </div>
      </div>
    </section>
  );
}
