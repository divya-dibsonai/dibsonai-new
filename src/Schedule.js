import { useState, useEffect, useCallback } from "react";
import { collection, getDocs, doc, writeBatch, increment, updateDoc, query, where } from "firebase/firestore";
import { auth, db } from "./firebase";
import { PALETTE } from "./Students";

const IST = "Asia/Kolkata";
const fmt = (iso, z) => new Date(iso).toLocaleString("en-GB", { timeZone:z, weekday:"short", day:"numeric", month:"short", hour:"numeric", minute:"2-digit", hour12:true });
function offset(t, z) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone:z, hourCycle:"h23", year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", second:"2-digit" }).formatToParts(t).map(x => [x.type, x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - t;
}
// Turns a date and clock time in the student's zone into one exact moment
export function toUtc(date, time, z, days = 0) {
  const guess = Date.parse(`${date}T${time}:00Z`) + days * 864e5;
  const t = guess - offset(guess, z);
  return new Date(guess - offset(t, z)).toISOString();
}
const card = { background:"#fff", borderRadius:16, padding:16, marginBottom:10, boxShadow:"0 2px 10px #1F005614" };
const inp = { padding:9, borderRadius:10, border:"1px solid #1F005655", font:"inherit", margin:"0 8px 8px 0" };
const btn = { background:"#FF2E93", color:"#fff", border:0, borderRadius:20, padding:"8px 16px", fontWeight:800, cursor:"pointer", margin:"0 8px 6px 0" };
const alt = { ...btn, background:"#EEF0FF", color:"#1F0056" };
const load = async q => (await getDocs(q)).docs.map(d => ({ ...d.data(), id:d.id })).sort((a, b) => a.start.localeCompare(b.start));
const over = c => Date.parse(c.start) + 36e5 < Date.now();
const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const ymd = (t, z) => new Date(t).toLocaleDateString("en-CA", { timeZone:z });

export default function Schedule({ students, setStudents, summary }) {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(null); // one-off, weekly or move
  const [open, setOpen] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState("week");
  const [anchor, setAnchor] = useState(ymd(Date.now(), IST));
  const refresh = useCallback(() => load(collection(db, "classes")).then(setList).catch(e => setMsg(e.message)), []);
  useEffect(() => { refresh(); }, [refresh]);
  const find = id => students.find(s => s.id === id);
  const zone = id => find(id)?.timeZone || IST;
  const booked = id => list.filter(c => c.studentId === id && c.status === "scheduled");
  const left = s => Math.max(0, (s.totalClasses || 0) - (s.sessions || 0));
  const clash = (start, skip = []) => list.some(c => !skip.includes(c.id) && c.status === "scheduled" && Math.abs(Date.parse(c.start) - Date.parse(start)) < 36e5);
  const set = patch => setForm(p => ({ ...p, ...patch }));

  async function commit(batch, done, note) {
    setBusy(true); setMsg("");
    try { await batch.commit(); await refresh(); done?.(); setForm(null); setMsg(note || "Saved."); }
    catch (e) { setMsg("Could not save: " + e.message); }
    setBusy(false);
  }
  const newClass = (batch, s, start) => batch.set(doc(collection(db, "classes")), { studentId:s.id, studentName:s.name, start, status:"scheduled", link:s.meetingLink || "" });

  function saveOne() {
    const s = find(form.studentId);
    if (!form.date || !form.time) return setMsg("Choose the date and time.");
    const start = toUtc(form.date, form.time, form.mine ? IST : zone(s.id));
    const mine = booked(s.id);
    // If the whole package is already booked, the last future class moves to this time
    const last = form.id ? form : (mine.length >= left(s) ? mine.filter(c => !over(c)).pop() : null);
    if (clash(start, last ? [last.id] : [])) return setMsg("You already have a class within an hour of that time.");
    const batch = writeBatch(db);
    if (last) batch.update(doc(db, "classes", last.id), { start, remindedAt:null }); else newClass(batch, s, start);
    commit(batch, null, `Booked ${fmt(start, IST)} India time.` + (!form.id && last ? ` Moved from ${fmt(last.start, IST)}, so the package total is unchanged.` : "") + (!form.id && left(s) === 0 ? " Note: this package is used up." : ""));
  }
  function saveWeekly() {
    const s = find(form.studentId);
    const days = Object.entries(form.days);
    if (!days.length || days.some(([, t]) => !t) || !form.date) return setMsg("Pick the days, a time for each and a start date.");
    const old = booked(s.id).filter(c => !over(c));
    const need = left(s) - (booked(s.id).length - old.length);
    if (need < 1) return setMsg("No classes left to book. Add classes to the package first.");
    const starts = [];
    for (let i = 0; starts.length < need && i < 730; i++) {
      const d = new Date(Date.parse(form.date + "T00:00:00Z") + i * 864e5);
      const time = form.days[d.getUTCDay()];
      if (!time) continue;
      const start = toUtc(d.toISOString().slice(0, 10), time, zone(s.id));
      if (Date.parse(start) < Date.now()) continue;
      if (clash(start, old.map(c => c.id))) return setMsg("Clash on " + fmt(start, IST) + " India time. Nothing was changed.");
      starts.push(start);
    }
    const batch = writeBatch(db);
    old.forEach(c => batch.delete(doc(db, "classes", c.id)));
    starts.forEach(x => newClass(batch, s, x));
    commit(batch, null, `Booked ${starts.length} classes, ending ${fmt(starts[starts.length - 1], IST)}.`);
  }
  function mark(c, status, counted) {
    const delta = (counted ? 1 : 0) - (c.counted ? 1 : 0);
    const batch = writeBatch(db);
    batch.update(doc(db, "classes", c.id), { status, counted });
    const s = find(c.studentId);
    if (!s || !delta) return commit(batch);
    const sessions = (s.sessions || 0) + delta;
    const progress = s.totalClasses ? Math.min(100, Math.round(sessions / s.totalClasses * 100)) : 0;
    batch.update(doc(db, "students", s.id), { sessions:increment(delta), progress });
    commit(batch, () => setStudents(all => all.map(x => x.id === s.id ? { ...x, sessions, progress } : x)));
  }
  const one = (s, c) => { setMsg(""); setForm({ kind:"one", studentId:s.id, id:c?.id, date:ymd(Date.now(), IST), time:"", mine:true }); };

  const colour = id => find(id)?.calColor || PALETTE[Math.max(0, students.findIndex(s => s.id === id)) % PALETTE.length];
  const url = v => !v?.trim() ? "" : "https://" + v.trim().replace(/^https?:\/\//i, "");
  const link = c => url(find(c.studentId)?.meetingLink || c.link);
  const join = (href, color) => href
    ? <a onClick={e => e.stopPropagation()} style={{ ...btn, background:color, textDecoration:"none", display:"inline-block" }} href={href} target="_blank" rel="noreferrer">▶ Join class</a>
    : <small>No meeting link yet: add it under Students → Edit. </small>;
  const calendar = () => {
    const a = new Date(anchor + "T00:00:00Z"), first = new Date(a);
    if (view === "month") first.setUTCDate(1);
    first.setUTCDate(first.getUTCDate() - (first.getUTCDay() + 6) % 7);
    const days = Array.from({ length:view === "week" ? 7 : 42 }, (_, i) => new Date(+first + i * 864e5).toISOString().slice(0, 10));
    const step = n => { const d = new Date(a); if (view === "week") d.setUTCDate(d.getUTCDate() + 7 * n); else d.setUTCMonth(d.getUTCMonth() + n, 1); setAnchor(d.toISOString().slice(0, 10)); };
    const picked = list.find(c => c.id === open);
    const label = (d, o) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { ...o, timeZone:"UTC" });
    return <>
      <button style={alt} onClick={() => step(-1)}>◀</button>
      <button style={alt} onClick={() => setAnchor(ymd(Date.now(), IST))}>Today</button>
      <button style={alt} onClick={() => step(1)}>▶</button>
      <button style={view === "week" ? btn : alt} onClick={() => setView("week")}>Week</button>
      <button style={view === "month" ? btn : alt} onClick={() => setView("month")}>Month</button>
      <b>{label(anchor, { month:"long", year:"numeric" })} · India time</b>
      <div style={{ overflowX:"auto" }}><div style={{ display:"grid", gridTemplateColumns:"repeat(7,minmax(95px,1fr))", gap:4, margin:"8px 0" }}>
        {days.map(d => <div key={d} style={{ background:d === ymd(Date.now(), IST) ? "#EEF0FF" : "#fff", borderRadius:10, padding:6, minHeight:view === "week" ? 220 : 90, opacity:view === "month" && d.slice(5, 7) !== anchor.slice(5, 7) ? .45 : 1 }}>
          <b style={{ fontSize:12 }}>{label(d, { weekday:"short", day:"numeric" })}</b>
          {list.filter(c => ymd(c.start, IST) === d).map(c => <button key={c.id} onClick={() => setOpen(c.id)} style={{ display:"block", width:"100%", textAlign:"left", border:0, borderRadius:8, marginTop:4, padding:5, fontSize:12, color:"#fff", cursor:"pointer", background:colour(c.studentId), opacity:c.status === "scheduled" ? 1 : .55, textDecoration:c.status === "cancelled" ? "line-through" : "none" }}>{new Date(c.start).toLocaleTimeString("en-GB", { timeZone:IST, hour:"2-digit", minute:"2-digit" })} {c.studentName}</button>)}
        </div>)}
      </div></div>
      {picked && row(picked)}
    </>;
  };

  const soon = c => c.status === "scheduled" && Date.parse(c.start) > Date.now() && Date.parse(c.start) - Date.now() <= 4 * 36e5;
  const reminder = c => {
    const s = find(c.studentId);
    if (!s || c.status !== "scheduled" || Date.parse(c.start) <= Date.now()) return null;
    const phone = (s.parentPhone || "").replace(/\D/g, "");
    if (!phone) return <small>Add the parent’s number under Students → Edit to send reminders.</small>;
    const text = `Reminder: ${s.name}'s DibsOnAI class is on ${fmt(c.start, zone(s.id))} (${zone(s.id)} time).`;
    return <>
      <a onClick={e => { e.stopPropagation(); updateDoc(doc(db, "classes", c.id), { remindedAt:new Date().toISOString() }).then(refresh).catch(x => setMsg("Could not record the reminder: " + x.message)); }} style={{ ...(soon(c) && !c.remindedAt ? btn : alt), textDecoration:"none", display:"inline-block" }} href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">{c.remindedAt ? "Send again" : "Send reminder"}</a>
      {c.remindedAt ? <small>✓ Reminder opened {fmt(c.remindedAt, IST)}</small> : soon(c) && <b style={{ color:"#C2185B" }}>Due now</b>}
    </>;
  };

  const row = c => (
    <div key={c.id} style={{ ...card, padding:12, borderLeft:`8px solid ${colour(c.studentId)}`, background:colour(c.studentId) + "14" }}>
      <div onClick={() => setOpen(open === c.id ? null : c.id)} style={{ cursor:"pointer", display:"flex", justifyContent:"space-between", gap:8 }}>
        <span><i style={{ display:"inline-block", width:12, height:12, borderRadius:6, marginRight:8, background:colour(c.studentId) }} /><b>{fmt(c.start, IST)}</b> · {c.studentName}</span>
        <span>{c.status !== "scheduled" ? c.status : over(c) ? "Mark attendance ▾" : "▾"}</span>
      </div>
      {c.status === "scheduled" && <div style={{ marginTop:8 }}>{join(link(c), colour(c.studentId))}{reminder(c)}</div>}
      {open === c.id && <div style={{ marginTop:10 }}>
        {zone(c.studentId) !== IST && <p>{fmt(c.start, zone(c.studentId))} for the student</p>}
        {c.status !== "scheduled" ? <button style={alt} disabled={busy} onClick={() => mark(c, "scheduled", false)}>Undo</button> : <>
          <button style={btn} disabled={busy} onClick={() => mark(c, "completed", true)}>Done</button>
          <button style={alt} disabled={busy} onClick={() => mark(c, "missed", true)}>Missed (count)</button>
          <button style={alt} disabled={busy} onClick={() => mark(c, "missed", false)}>Missed (don’t count)</button>
          {find(c.studentId) && <button style={alt} onClick={() => one(find(c.studentId), c)}>Reschedule</button>}
          <button style={alt} disabled={busy} onClick={() => mark(c, "cancelled", false)}>Cancel</button>
        </>}
      </div>}
    </div>
  );

  const panel = form && (() => {
    const s = find(form.studentId);
    const z = zone(s.id);
    return (
      <div style={{ ...card, border:"3px solid #FF2E93" }}>
        <h3>{form.kind === "weekly" ? "Weekly plan" : form.id ? "Reschedule" : "Add one class"}: {s.name}</h3>
        {form.kind === "one" ? <>
          <input style={inp} type="date" value={form.date} onChange={e => set({ date:e.target.value })} />
          <input style={inp} type="time" value={form.time} onChange={e => set({ time:e.target.value })} />
          <select style={inp} value={form.mine ? "me" : "s"} onChange={e => set({ mine:e.target.value === "me" })}><option value="me">India time</option><option value="s">Student’s time ({z})</option></select>
          {form.date && form.time && <p>Student sees: {fmt(toUtc(form.date, form.time, form.mine ? IST : z), z)}</p>}
        </> : <>
          <p>Pick the days and times in the student’s zone ({z}).</p>
          {DAYS.map((d, i) => <button key={d} style={form.days[i] !== undefined ? btn : alt} onClick={() => { const days = { ...form.days }; if (days[i] !== undefined) delete days[i]; else days[i] = ""; set({ days }); }}>{d}</button>)}
          {Object.keys(form.days).map(i => <div key={i}>{DAYS[i]} <input style={inp} type="time" value={form.days[i]} onChange={e => set({ days:{ ...form.days, [i]:e.target.value } })} /></div>)}
          <label>Start from <input style={inp} type="date" value={form.date} onChange={e => set({ date:e.target.value })} /></label>
          <p>Books the {left(s)} classes left. This replaces future classes already booked.</p>
        </>}
        <button style={btn} disabled={busy} onClick={form.kind === "one" ? saveOne : saveWeekly}>Save</button>
        <button style={alt} onClick={() => setForm(null)}>Close</button>
        <p role="alert">{msg}</p>
      </div>
    );
  })();

  const scheduled = list.filter(c => c.status === "scheduled");
  const today = scheduled.filter(c => over(c) || soon(c) || ymd(c.start, IST) === ymd(Date.now(), IST));
  return (
    <div style={{ maxWidth:900 }}>
      <h2>{summary ? "Today" : "Calendar"}</h2>
      {!form && <p role="status">{msg}</p>}
      {panel}
      {summary ? <>
        {today.length === 0 && <p>No classes today.</p>}
        {today.map(row)}
        <h2>My students</h2>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(250px,1fr))", gap:12 }}>
          {students.filter(s => s.active !== false && s.id).map(s => {
            const next = booked(s.id).find(c => !over(c));
            return <div key={s.id} style={{ ...card, borderTop:`8px solid ${colour(s.id)}`, background:colour(s.id) + "14" }}>
              <b style={{ fontSize:18, color:colour(s.id) }}>{s.name}</b>
              <div style={{ height:8, background:"#EEF0FF", borderRadius:8, margin:"10px 0" }}><div style={{ height:8, borderRadius:8, background:colour(s.id), width:`${s.progress || 0}%` }} /></div>
              <p>{left(s)} of {s.totalClasses || 0} left · {Math.max(0, left(s) - booked(s.id).length)} not booked</p>
              <p>Next: {next ? fmt(next.start, IST) : "none"}</p>
              <div>{join(url(s.meetingLink), colour(s.id))}</div>
              <button style={{ ...btn, background:colour(s.id) }} onClick={() => one(s)}>+ Class</button>
              <button style={alt} onClick={() => { setMsg(""); setForm({ kind:"weekly", studentId:s.id, days:{}, date:ymd(Date.now(), zone(s.id)) }); }}>Weekly plan</button>
            </div>;
          })}
        </div>
      </> : calendar()}
    </div>
  );
}

export function MyClasses({ timeZone, color = "#FF2E93" }) {
  const [list, setList] = useState(null);
  const z = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  useEffect(() => {
    load(query(collection(db, "classes"), where("studentId", "==", auth.currentUser.uid))).then(setList).catch(() => setList(false));
  }, []);
  const next = (list || []).filter(c => c.status === "scheduled" && !over(c)).slice(0, 3);
  return (
    <div style={{ ...card, borderTop:`8px solid ${color}`, background:color + "14" }}>
      <b style={{ color }}>Upcoming classes ({z})</b>
      {list === false && <p>Classes could not be loaded. Please refresh.</p>}
      {list && next.length === 0 && <p>No classes scheduled yet.</p>}
      {next.map(c => <p key={c.id}>{fmt(c.start, z)} {c.link && <a style={{ ...btn, background:color, textDecoration:"none" }} href={"https://" + c.link.trim().replace(/^https?:\/\//i, "")} target="_blank" rel="noreferrer">▶ Join class</a>}</p>)}
    </div>
  );
}
