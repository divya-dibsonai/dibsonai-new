import { useState } from "react";
const CSS = `
.pg{background:#EEF6FF;padding:56px 24px;color:#1F0056;font-family:Nunito,sans-serif}
.pg-in{max-width:1100px;margin:auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:36px;align-items:center}
.pg h2{font:400 clamp(30px,4.5vw,48px)/1.15 'Fredoka One',cursive;margin:0 0 18px}
.pg button{font:800 15px Nunito,sans-serif;border:2.5px solid #1F0056;background:#fff;color:#1F0056;border-radius:30px;padding:9px 18px;margin:0 8px 8px 0;cursor:pointer;box-shadow:3px 3px 0 #1F0056}
.pg button[aria-pressed=true]{background:#A3E635}
.pg-screen{background:#fff;border:2.5px solid #1F0056;border-radius:20px;padding:18px;box-shadow:8px 8px 0 #6D4AFF}
.pg-code div{font:700 14px monospace;border-radius:8px;padding:8px 12px;margin-bottom:5px;width:fit-content}
.pg-view{margin-top:12px;border-radius:12px;background:#F7FAFF;border:2px dashed #6D4AFF;min-height:190px;padding:14px;position:relative;overflow:hidden}
.pg-rocket{position:absolute;font-size:44px;transition:left .4s,top .4s;background:none!important;border:0!important;box-shadow:none!important;padding:0!important}
`;
const CODE = {
  game:["when chicken is clicked","  jump to a new spot","  score = score + 1"],
  chatbot:["when someone asks","  find the best answer","  reply in a friendly way"],
  website:["my name = what I type","my colour = what I pick","show my page"],
};
const BOT = { "Tell me a joke":"Why did the robot nap? It needed to recharge!", "What is AI?":"Software that learns patterns from examples.", "Can kids code?":"Yes! You start with one small step." };
const BG = ["#FFD43B","#7DD3FC","#A3E635","#C4B5FD"];

export default function Playground() {
  const [kind, setKind] = useState("game");
  const [score, setScore] = useState(0);
  const [pos, setPos] = useState([40, 40]);
  const [ask, setAsk] = useState("");
  const [name, setName] = useState("");
  const [bg, setBg] = useState(BG[1]);
  return (
    <section className="pg">
      <style>{CSS}</style>
      <div className="pg-in">
        <div>
          <h2>What will your child build?</h2>
          <p>Pick a project and try it. This is the kind of thing kids learn to make, step by step.</p>
          {[["game","A game"],["chatbot","A chatbot"],["website","A website"]].map(([k, l]) => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{l}</button>)}
          <p><a href="#contact" style={{ color:"#2563EB", fontWeight:800 }}>Build one in a free trial →</a></p>
        </div>
        <div className="pg-screen">
          <div className="pg-code">{CODE[kind].map((c, i) => <div key={c} style={{ background:["#FFD43B","#C4B5FD","#A3E635"][i], marginLeft:c.startsWith("  ") ? 18 : 0 }}>{c.trim()}</div>)}</div>
          <div className="pg-view">
            {kind === "game" && <><b>Score: {score}. Catch the chicken!</b><button className="pg-rocket" aria-label="Catch the chicken" style={{ left:`${pos[0]}%`, top:`${pos[1]}%` }} onClick={() => { setScore(score + 1); setPos([5 + Math.random() * 75, 22 + Math.random() * 48]); }}>🐔</button></>}
            {kind === "chatbot" && <><p style={{ marginTop:0 }}><b style={{ fontSize:18 }}>{BOT[ask] || "Hi! Ask me something."}</b></p>{Object.keys(BOT).map(q => <button key={q} aria-pressed={ask === q} onClick={() => setAsk(q)}>{q}</button>)}</>}
            {kind === "website" && <><input aria-label="Your name" placeholder="Type your name" maxLength={20} value={name} onChange={e => setName(e.target.value)} style={{ font:"inherit", padding:8, borderRadius:8, border:"2px solid #1F0056", marginRight:8 }} />{BG.map(c => <button key={c} aria-label={"Use colour " + c} aria-pressed={bg === c} onClick={() => setBg(c)} style={{ background:c, width:34, height:34, padding:0 }} />)}<div style={{ background:bg, borderRadius:10, padding:24, textAlign:"center", font:"400 24px 'Fredoka One',cursive" }}>Welcome to {name || "my"}{name ? "’s" : ""} page</div></>}
          </div>
        </div>
      </div>
    </section>
  );
}
