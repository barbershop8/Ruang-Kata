const el = id => document.getElementById(id);

// Menu (halaman 01): buka/tutup, tutup dengan Esc atau klik di luar
function setMenu(open) {
  el("drawer").hidden = !open;
  el("menuBtn").setAttribute("aria-expanded", open);
}
el("menuBtn")?.addEventListener("click", () => setMenu(el("drawer").hidden));
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && el("drawer")) setMenu(false);
});
document.addEventListener("click", e => {
  if (el("drawer") && !e.target.closest("#drawer, #menuBtn")) setMenu(false);
});

// Pencarian: saring 3 novel, Enter membuka katalog
el("search")?.addEventListener("input", () => {
  const q = el("search").value.trim().toLowerCase();
  const books = [...document.querySelectorAll(".book")];
  books.forEach(b => b.hidden = !b.dataset.search.toLowerCase().includes(q));
  el("empty").hidden = books.some(b => !b.hidden);
});
el("search")?.addEventListener("keydown", e => {
  const q = e.target.value.trim();
  if (e.key === "Enter" && q) location.href = "02_jelajahi_desktop.html?cari=" + encodeURIComponent(q);
});

// Sesi login dari halaman 07 (kunci "rk_session")
let session = null;
try { session = JSON.parse(localStorage.getItem("rk_session")); } catch {}
if (session?.name && el("authBtn")) {
  el("greeting").textContent = "Halo, " + session.name.split(" ")[0] + ".";
  el("authBtn").textContent = "Keluar";
  el("authBtn").addEventListener("click", () => {
    try { localStorage.removeItem("rk_session"); } catch {}
  });
}

// Ukuran huruf (halaman 03)
el("fontBtn")?.addEventListener("click", () => {
  el("fontBtn").setAttribute("aria-pressed", document.body.classList.toggle("large"));
});

// Balasan komentar paragraf
el("replyBtn")?.addEventListener("click", () => {
  const form = el("replyForm");
  form.hidden = !form.hidden;
  el("replyBtn").setAttribute("aria-expanded", !form.hidden);
  if (!form.hidden) el("replyText").focus();
});
el("replyForm")?.addEventListener("submit", e => {
  e.preventDefault();
  const text = el("replyText").value.trim();
  if (!text) return;
  const li = document.createElement("li");
  li.textContent = "Kamu · " + text;
  el("replies").append(li);
  e.target.reset();
});

// Pindah bab
const chapters = document.querySelectorAll(".chapter");
const TOTAL = 12;
let chapter = 0;
function showChapter(n) {
  chapter = n;
  chapters.forEach((c, i) => c.hidden = i !== n);
  el("pos").textContent = `Bab ${n + 1} dari ${TOTAL}`;
  el("bar").value = n + 1;
  el("prev").hidden = n === 0;
  const last = n === chapters.length - 1;
  el("next").disabled = last;
  el("next").textContent = last ? `Bab ${n + 2} segera hadir` : "Bab berikutnya";
  scrollTo(0, 0);
}
el("next")?.addEventListener("click", () => showChapter(chapter + 1));
el("prev")?.addEventListener("click", () => showChapter(chapter - 1));
