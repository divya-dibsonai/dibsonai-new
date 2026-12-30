import { useState, useEffect } from "react";
import { initializeApp, getApps } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail } from "firebase/auth";
import { collection, getDocs, doc, setDoc, query, where, writeBatch } from "firebase/firestore";
import { auth, db } from "./firebase";
import { MAIL_URL } from "./config";

const MODULES = {
  Beginner: "Coding Fundamentals,App Development,Game Development,Scientific Exploration,Codimath,3D Modelling,Design Thinking,HTML & CSS,Microbit,Computational Thinking",
  Intermediate: "Coding Fundamentals,AI/ML,App Development,Electronics,Scientific Exploration,Codimath,3D Modelling,Intro to Python,Design Thinking,HTML & CSS,C++,Java,Python Advanced,Computational Thinking,Roblox",
  Advanced: "Coding Fundamentals,AI/ML,App Development,HTML & CSS,EduBlocks,Intro to Python,Python Advanced,Data Visualisation,Electronics,Machine Learning,Roblox,C++,Java,Computational Thinking,JavaScript,Premier OOP C++,Premier OOP Java,Premier Introduction to Python,Premier Python Advanced,Premier Data Visualisation,Premier Machine Learning,Premier Python Flask,Premier Computer Vision,Premier HTML & CSS,Premier JavaScript,Premier Graphic Design,Premier DBMS,Premier Roblox Advanced",
};
const COURSES = ["Logic Legends","Code Commanders","AI Adventures","Web Magic","Prompt Engineering","Gamifiers"];
export const PALETTE = ["#FF2E93","#5B0BFF","#0077FF","#2E8B00","#C2185B","#D35400","#008C8C","#8E24AA"];
const ZONES = Intl.supportedValuesOf("timeZone");
const EMPTY = { name:"", email:"", password:"", parentName:"", parentPhone:"+", timeZone:"Asia/Kolkata", course:COURSES[0], level:"Beginner", learningPath:[], totalClasses:12, sessions:0, active:true, courses:[], age:"", grade:"", school:"", location:"", parentEmail:"", goals:"", meetingLink:"", calColor:"", emoji:"🚀" };
const box = { display:"block", width:"100%", boxSizing:"border-box", padding:10, margin:"4px 0 12px", borderRadius:10, border:"2px solid #1F0056", font:"inherit" };
const btn = { background:"#FF2E93", color:"#fff", border:0, borderRadius:20, padding:"10px 20px", fontWeight:800, cursor:"pointer", marginRight:8 };

function Profile({ s }) {
  const [next, setNext] = useState(null);
  useEffect(() => {
    getDocs(query(collection(db, "classes"), where("studentId", "==", s.id)))
      .then(q => setNext(q.docs.map(d => d.data()).filter(c => c.status === "scheduled" && Date.parse(c.start) + 36e5 > Date.now()).sort((a, b) => a.start.localeCompare(b.start)).slice(0, 5)))
      .catch(() => setNext(false));
  }, [s.id]);
  const rows = [["Age", s.age], ["Grade", s.grade], ["School", s.school], ["Location", s.location], ["Time zone", s.timeZone], ["Email", s.email], ["Parent", s.parentName], ["Contact", s.parentPhone], ["Parent’s email", s.parentEmail], ["Goals", s.goals]];
  return (
    <div style={{ marginTop:12 }}>
      <h4 style={{ color:s.color }}>Profile details</h4>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:8 }}>
        {rows.filter(([, v]) => v).map(([k, v]) => <div key={k} style={{ background:"#fff", borderRadius:10, padding:10, overflowWrap:"anywhere" }}><small>{k}</small><br /><b>{v}</b></div>)}
      </div>
      <h4 style={{ color:s.color }}>Learning path</h4>
      {!s.learningPath?.length && <p>No modules assigned.</p>}
      {s.learningPath?.map((m, i) => <div key={i} style={{ background:"#fff", borderRadius:10, padding:10, marginBottom:6 }}>{m.done ? "✓" : i + 1}. {m.name}</div>)}
      <h4 style={{ color:s.color }}>Upcoming classes</h4>
      {next === false && <p>Could not load classes.</p>}
      {next && next.length === 0 && <p>Nothing booked.</p>}
      {next && next.map(c => <p key={c.start}>{new Date(c.start).toLocaleString("en-GB", { timeZone:"Asia/Kolkata", weekday:"short", day:"numeric", month:"short", hour:"2-digit", minute:"2-digit" })} India time</p>)}
    </div>
  );
}

export default function Students({ students, setStudents }) {
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [view, setView] = useState(null);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const field = (k, label, type="text") => (
    <label>{label}<input style={box} type={type} value={f[k]} onChange={e => set(k, e.target.value)} /></label>
  );
  const pick = (k, label, list) => (
    <label>{label}<select style={box} value={f[k]} onChange={e => set(k, e.target.value)}>{list.map(x => <option key={x}>{x}</option>)}</select></label>
  );
  const toggle = name => set("learningPath", f.learningPath.some(m => m.name === name)
    ? f.learningPath.filter(m => m.name !== name)
    : [...f.learningPath, { name, done:false }]);

  async function save() {
    const phone = f.parentPhone.replace(/[\s-]/g, "");
    if (!f.name.trim()) return setMsg("Enter the student’s name.");
    if (!f.id && !/^\S+@\S+\.\S+$/.test(f.parentEmail)) return setMsg("Enter the parent’s email for the welcome message.");
    if (!/^\+\d{8,15}$/.test(phone)) return setMsg("Enter the parent’s number with country code, such as +447700900123.");
    setBusy(true); setMsg("");
    try {
      let id = f.id;
      if (!id) {
        // A second Firebase app creates the login without signing you out
        const second = getApps().find(a => a.name === "second") || initializeApp(auth.app.options, "second");
        const cred = await createUserWithEmailAndPassword(getAuth(second), f.email.trim(), f.password);
        id = cred.user.uid;
        await signOut(getAuth(second));
      }
      const { password, id: _, ...data } = f;
      const total = Number(f.totalClasses) || 0, done = Number(f.sessions) || 0;
      await setDoc(doc(db, "students", id), {
        streak:0, completedIdx:0, milestones:[], homework:[],
        ...data,
        course: f.courses.join(", ") || f.course,
        calColor: f.calColor || PALETTE[students.length % PALETTE.length],
        color: f.calColor || PALETTE[students.length % PALETTE.length],
        parentPhone: phone, contact: phone, totalClasses: total, sessions: done,
        progress: total ? Math.min(100, Math.round(done / total * 100)) : 0,
        avatar: f.name.trim().slice(0, 2).toUpperCase(),
      }, { merge:true });
      const booked = await getDocs(query(collection(db, "classes"), where("studentId", "==", id)));
      const batch = writeBatch(db);
      booked.docs.filter(d => d.data().status === "scheduled").forEach(d => batch.update(d.ref, { link:f.meetingLink || "", studentName:f.name }));
      await batch.commit();
      const snap = await getDocs(collection(db, "students"));
      setStudents(snap.docs.map(d => ({ ...d.data(), id:d.id })));
      setF(null); setMsg("Saved.");
      if (!f.id) await welcome({ ...data, id, parentPhone:phone, totalClasses:total, course:f.courses.join(", ") || f.course }, password);
    } catch (e) {
      setMsg("Could not save: " + e.message);
    }
    setBusy(false);
  }

  async function welcome(student, password) {
    try {
      if (!MAIL_URL) throw new Error("email is not set up yet");
      const res = await fetch(MAIL_URL, { method:"POST", headers:{ "Content-Type":"text/plain;charset=utf-8" }, body:JSON.stringify({ idToken:await auth.currentUser.getIdToken(), student, password }) });
      const out = await res.json();
      if (!out.ok) throw new Error(out.error);
      const welcomeSentAt = new Date().toISOString();
      await setDoc(doc(db, "students", student.id), { welcomeSentAt }, { merge:true });
      setStudents(all => all.map(x => x.id === student.id ? { ...x, welcomeSentAt } : x));
      setMsg("Saved. Welcome email sent to " + student.parentEmail);
    } catch (e) { setMsg("Student saved, but the welcome email was not sent: " + e.message); }
  }

  async function reset() {
    try { await sendPasswordResetEmail(auth, f.email); setMsg("Reset link sent to " + f.email); }
    catch (e) { setMsg("Could not send: " + e.message); }
  }
  async function remove() {
    setBusy(true);
    try {
      const snap = await getDocs(query(collection(db, "classes"), where("studentId", "==", f.id)));
      const batch = writeBatch(db);
      snap.docs.forEach(d => batch.delete(d.ref));
      batch.delete(doc(db, "students", f.id));
      await batch.commit();
      setStudents(all => all.filter(x => x.id !== f.id));
      setMsg(f.name + " was deleted. Also remove " + f.email + " in Firebase under Authentication.");
      setF(null);
    } catch (e) { setMsg("Could not delete: " + e.message); }
    setBusy(false);
  }

  if (!f) return (
    <div>
      <h2>Students</h2>
      <button style={btn} onClick={() => { setF(EMPTY); setMsg(""); }}>Add student</button>
      <p>{msg}</p>
      {students.length === 0 && <p>No students yet.</p>}
      {students.map((s, i) => (
        <div key={s.id || i} style={{ borderLeft:`8px solid ${s.color}`, background:s.color + "14", borderRadius:16, padding:16, marginBottom:10 }}>
          <b>{s.name}</b> · {s.course} · {s.level} · {s.sessions} done, {Math.max(0, (s.totalClasses || 0) - s.sessions)} left{s.active === false ? " · Paused" : ""}
          <div style={{ marginTop:8 }}><button style={btn} disabled={!s.id} onClick={() => { setF({ ...EMPTY, ...s, calColor:s.color, courses:s.courses || (s.course ? [s.course] : []) }); setSure(false); setMsg(""); }}>Edit</button><button style={btn} disabled={!s.id} onClick={() => setView(view === s.id ? null : s.id)}>{view === s.id ? "Hide profile" : "View profile"}</button>{s.parentEmail && !s.welcomeSentAt && <button style={btn} onClick={() => welcome(s)}>Send welcome email</button>}</div>
          {view === s.id && <Profile s={s} />}
        </div>
      ))}
    </div>
  );

  return (
    <div style={{ maxWidth:520 }}>
      <h2>{f.id ? "Edit student" : "New student"}</h2>
      {field("name", "Student’s name")}
      {!f.id && field("email", "Login email", "email")}
      {!f.id && field("password", "Temporary password (6+ characters)", "password")}
      {pick("emoji", "Avatar", ["🚀","🦉","🦊","🐼","🦁","🐯","🐸","🦄","🐙","🤖","⚽","🎨"])}
      {field("parentName", "Parent’s name")}
      {field("parentPhone", "Parent’s WhatsApp number", "tel")}
      {pick("timeZone", "Time zone", ZONES.includes(f.timeZone) ? ZONES : [f.timeZone, ...ZONES])}
      {field("parentEmail", "Parent’s email", "email")}
      {field("age", "Age", "number")}
      {field("grade", "School grade")}
      {field("school", "School")}
      {field("location", "City and country")}
      {field("goals", "Learning goals (the student can see this)")}
      {field("meetingLink", "Meeting link (https://…)", "url")}
      <label>Calendar colour <input type="color" value={f.calColor || PALETTE[0]} onChange={e => set("calColor", e.target.value)} /></label>
      <p><b>Courses</b></p>
      {COURSES.map(c => <label key={c} style={{ display:"block" }}><input type="checkbox" checked={f.courses.includes(c)} onChange={() => set("courses", f.courses.includes(c) ? f.courses.filter(x => x !== c) : [...f.courses, c])} /> {c}</label>)}
      <p><b>Assigned modules</b></p>
      {f.learningPath.length === 0 && <p>None yet.</p>}
      {f.learningPath.map(m => <div key={m.name} style={{ marginBottom:6 }}>{m.name} <label><input type="checkbox" checked={m.done} onChange={() => set("learningPath", f.learningPath.map(x => x.name === m.name ? { ...x, done:!x.done } : x))} /> finished</label> <button onClick={() => toggle(m.name)}>Remove</button></div>)}
      {pick("level", "Add modules from level", Object.keys(MODULES))}
      {MODULES[f.level].split(",").map(m => {
        const name = `${m} · ${f.level}`;
        return <label key={name} style={{ display:"block" }}><input type="checkbox" checked={f.learningPath.some(x => x.name === name)} onChange={() => toggle(name)} /> {m}</label>;
      })}
      <br />
      {field("totalClasses", "Classes in package", "number")}
      {field("sessions", "Classes completed", "number")}
      <label><input type="checkbox" checked={f.active !== false} onChange={e => set("active", e.target.checked)} /> Active</label>
      <p>{msg}</p>
      <button style={btn} disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</button>
      <button style={btn} onClick={() => setF(null)}>Cancel</button>
      {f.id && <div style={{ marginTop:20 }}>
        <button style={btn} onClick={reset}>Email password reset link</button>
        <button style={{ ...btn, background:"#B00020" }} disabled={busy} onClick={() => sure ? remove() : setSure(true)}>{sure ? "Yes, delete student and classes" : "Delete student"}</button>
      </div>}
    </div>
  );
}
