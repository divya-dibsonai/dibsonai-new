// Animated wave that blends one section into the next; it swells and shifts under the pointer
const wave = (y, a) => `M0 ${y}` + Array.from({ length:8 }, (_, i) => ` q180 ${i % 2 ? a : -a} 360 0`).join("");
const CSS = `
.dv{display:block;width:100%;height:90px;margin:-1px 0;overflow:hidden}
.dv svg{width:200%;height:100%;display:block;transition:transform .5s;transform-origin:bottom}
.dv:hover svg{transform:scaleY(1.25) translateX(-6%)}
.dv path{animation:dv 11s linear infinite}
.dv path:nth-of-type(2){animation-duration:8s}
.dv path:nth-of-type(3){animation-duration:14s}
@keyframes dv{to{transform:translateX(-720px)}}
@media(prefers-reduced-motion:reduce){.dv path{animation:none}.dv svg{transition:none}}
`;
export default function Divider({ from, to }) {
  return (
    <div className="dv" style={{ background:from }} aria-hidden="true">
      <style>{CSS}</style>
      <svg viewBox="0 0 2160 90" preserveAspectRatio="none">
        <path d={wave(36, 52) + " V90 H0Z"} fill="#6D4AFF" opacity=".16" />
        <path d={wave(50, 58) + " V90 H0Z"} fill="#06B6D4" opacity=".3" />
        <path d={wave(66, 36) + " V90 H0Z"} fill={to} />
      </svg>
    </div>
  );
}
