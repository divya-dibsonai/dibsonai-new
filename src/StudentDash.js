import { useState, useEffect } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { auth, db } from "./firebase";

const CSS = `
.sd{min-height:100vh;background:#FBF9FF;color:#1F0056;padding:110px 16px 40px;font-family:Nunito,sans-serif}
.sd-in{max-width:980px;margin:auto}
.sd h1,.sd h2{font-family:'Fredoka One',cursive;font-weight:400;margin:0;line-height:1.15}
.sd h2{font-size:22px;margin-bottom:14px}
.sd-hero{display:flex;gap:24px;align-items:center;flex-wrap:wrap;color:#1F0056;margin-bottom:24px}
.sd-face{width:112px;height:112px;border-radius:50%;background:#fff;border:8px solid var(--c);box-shadow:8px 8px 0 #06B6D4;display:grid;place-items:center;font-size:60px;overflow:hidden}
.sd-face img{width:100%;height:100%;object-fit:cover}
.sd-hero h1{font-size:clamp(30px,6vw,52px)}
.sd-next{background:var(--c);color:#fff;border-radius:28px;padding:28px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
.sd-when{font:400 clamp(24px,4.5vw,38px)/1.2 'Fredoka One',cursive}
.sd-btn{background:#fff;color:#1F0056;border-radius:40px;padding:14px 26px;font-weight:800;text-decoration:none;display:inline-block}
.sd-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px;margin-top:20px}
.sd-box{background:#fff;box-shadow:0 8px 30px #1F005614;border-radius:28px;padding:24px}
.sd-dots{display:flex;flex-wrap:wrap;gap:7px}
.sd-dots i{width:22px;height:22px;border-radius:50%;border:3px solid var(--c)}
.sd-dots i.on{background:var(--c)}
.sd-row{display:flex;justify-content:space-between;gap:12px;padding:11px 0;border-bottom:2px solid #EEF0FF;overflow-wrap:anywhere}
.sd-step{display:flex;gap:14px;position:relative;padding-bottom:18px}
.sd-step:not(:last-child)::before{content:"";position:absolute;left:16px;top:34px;bottom:0;border-left:4px dotted var(--c)}
.sd-pin{width:36px;height:36px;border-radius:50%;background:#EEF0FF;display:grid;place-items:center;font-weight:800;flex:none}
.sd-step.done .sd-pin{background:#DCF5B0}.sd-step.now .sd-pin{background:var(--c);color:#fff}
.sd a:focus-visible{outline:3px solid #00D4FF;outline-offset:3px}
`;

export default function StudentDash({ student:s }) {
  const [classes, setClasses] = useState(null);
  const z = s.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  useEffect(() => {
    getDocs(query(collection(db, "classes"), where("studentId", "==", auth.currentUser.uid)))
      .then(q => setClasses(q.docs.map(d => d.data()).sort((a, b) => a.start.localeCompare(b.start))))
      .catch(() => setClasses(false));
  }, []);
  const up = (classes || []).filter(c => c.status === "scheduled" && Date.parse(c.start) + 36e5 > Date.now());
  const next = up[0];
  const fmt = (iso, o) => new Date(iso).toLocaleString("en-GB", { timeZone:z, ...o });
  const long = { weekday:"long", day:"numeric", month:"long", hour:"numeric", minute:"2-digit", hour12:true };
  const raw = (s.meetingLink || next?.link || "").trim();
  const link = raw && "https://" + raw.replace(/^https?:\/\//i, "");
  const path = s.learningPath || [];
  const now = path.findIndex(m => !m.done);
  const total = s.totalClasses || 0, done = s.sessions || 0;
  const days = next ? Math.round((Date.parse(fmt(next.start, { month:"short", day:"numeric", year:"numeric" })) - Date.parse(new Date().toLocaleString("en-GB", { timeZone:z, month:"short", day:"numeric", year:"numeric" }))) / 864e5) : 0;
  const profile = [["Name", s.name], ["Email", s.email || auth.currentUser.email], ["Contact number", s.contact || s.parentPhone], ["Parent", s.parentName], ["Age", s.age], ["School grade", s.grade], ["Location", s.location]].filter(([, v]) => v);

  return (
    <div className="sd" style={{ "--c":s.color || "#2563EB" }}>
      <style>{CSS}</style>
      <div className="sd-in">
        <header className="sd-hero">
          <div className="sd-face">{s.photoUrl ? <img src={s.photoUrl} alt="" /> : s.emoji || "🚀"}</div>
          <div><h1>Hi {s.name?.split(" ")[0]}!</h1><p>{[s.course, s.level].filter(Boolean).join(", ")}</p></div>
        </header>
        <section className="sd-next">
          {next ? <>
            <div><div>Your next class {days <= 0 ? "is today" : days === 1 ? "is tomorrow" : `is in ${days} days`}</div><div className="sd-when">{fmt(next.start, long)}</div><small>Your time ({z})</small></div>
            {link ? <a className="sd-btn" href={link} target="_blank" rel="noreferrer">Join class</a> : <span>Your class link will appear here.</span>}
          </> : <>
            <div className="sd-when">{classes === null ? "Loading your classes…" : classes === false ? "We couldn’t load your classes. Please refresh." : "Ready for your next class?"}</div>
            {classes && <a className="sd-btn" href="https://wa.me/917217890305" target="_blank" rel="noreferrer">Ask for a time</a>}
          </>}
        </section>
        <div className="sd-cols">
          <section className="sd-box">
            <h2>Your classes</h2>
            <div className="sd-dots" role="img" aria-label={`${done} of ${total} classes done`}>{Array.from({ length:Math.min(total, 100) }, (_, i) => <i key={i} className={i < done ? "on" : ""} />)}</div>
            <p><b>{done}</b> done, <b>{Math.max(0, total - done)}</b> to go</p>
            {up.slice(1, 5).map(c => <div className="sd-row" key={c.start}><span>{fmt(c.start, long)}</span></div>)}
          </section>
          <section className="sd-box">
            <h2>Your learning path</h2>
            {path.length === 0 && <p>Your tutor is planning your path.</p>}
            {path.map((m, i) => <div key={i} className={"sd-step" + (m.done ? " done" : i === now ? " now" : "")}><span className="sd-pin">{m.done ? "✓" : i + 1}</span><div><b>{m.name}</b><br /><small>{m.done ? "Finished" : i === now ? "Learning now" : "Coming up"}</small></div></div>)}
          </section>
          <section className="sd-box">
            <h2>Your profile</h2>
            {profile.map(([k, v]) => <div className="sd-row" key={k}><span>{k}</span><b>{v}</b></div>)}
          </section>
        </div>
      </div>
    </div>
  );
}
