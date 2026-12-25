const el = id => document.getElementById(id);

function toggle(button, target, open = target.hidden) {
  target.hidden = !open;
  button.setAttribute("aria-expanded", open);
}

el("menuBtn").addEventListener("click", () => toggle(el("menuBtn"), el("drawer")));
document.addEventListener("keydown", e => {
  if (e.key === "Escape") toggle(el("menuBtn"), el("drawer"), false);
});
el("syaratBtn").addEventListener("click", () => toggle(el("syaratBtn"), el("syarat")));
