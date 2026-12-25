const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const books = [
  {id:1, title:"Senja Terakhir", author:"A. Nara", genre:"Drama", cover:"c1"},
  {id:2, title:"Di Balik Hujan", author:"Kirana Putri", genre:"Romansa", cover:"c2"},
  {id:3, title:"Dunia Kedua", author:"R. Mahesa", genre:"Fantasi", cover:"c3"},
  {id:4, title:"Surat Tanpa Nama", author:"Dimas Aruna", genre:"Misteri", cover:"c4"},
  {id:5, title:"Arah Pulang", author:"Nadia Senja", genre:"Drama", cover:"c5"},
  {id:6, title:"Bintang di Utara", author:"L. Adikara", genre:"Petualangan", cover:"c6"}
];
const demoAccounts = [
  {name:"Penulis Demo", email:"penulis@ruangkata.id", password:"password123", role:"Penulis"},
  {name:"Editor Demo", email:"editor@ruangkata.id", password:"password123", role:"Editor"},
  {name:"Penerbit Demo", email:"penerbit@ruangkata.id", password:"password123", role:"Penerbit"}
];
let activeGenre = "Semua";
let keyword = "";

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
function loadJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function saveJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}
function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
function showMessage(text, type) {
  const box = $("#formMessage");
  if (!box) return;
  box.textContent = text;
  box.className = "form-message " + type;
  box.hidden = false;
}

const session = loadJSON("rk_session", null);
const authButton = $(".btn.top");
if (session && authButton) {
  authButton.textContent = "Keluar";
  authButton.href = "#";
  authButton.title = "Masuk sebagai " + session.name;
  authButton.addEventListener("click", event => {
    event.preventDefault();
    saveJSON("rk_session", null);
    location.href = "07_login_desktop.html";
  });
  if ($(".welcome b")) $(".welcome b").textContent = "Halo, " + session.name.split(" ")[0] + ".";
}

function renderBooks() {
  const grid = $("#bookGrid");
  if (!grid) return;
  const q = keyword.toLowerCase();
  const filtered = books.filter(b =>
    (activeGenre === "Semua" || b.genre === activeGenre) &&
    (!q || [b.title, b.author, b.genre].some(v => v.toLowerCase().includes(q)))
  );
  grid.innerHTML = filtered.map(b => `
    <a class="book-link" href="03_reader_desktop.html?buku=${b.id}">
      <div class="cover ${b.cover}"><h3>${escapeText(b.title)}</h3><span>${escapeText(b.author)}</span></div>
      <div class="t">${escapeText(b.title)}</div>
      <div class="a">${escapeText(b.author)} · ${escapeText(b.genre)}</div>
    </a>`).join("");
  $("#emptyBooks").hidden = filtered.length > 0;
}
function setKeyword(value) {
  keyword = value.trim();
  ["#searchTop", "#searchMain"].forEach(id => {
    const field = $(id);
    if (field && field.value !== value) field.value = value;
  });
  renderBooks();
}
$$(".chip").forEach(chip => chip.addEventListener("click", () => {
  activeGenre = chip.dataset.genre;
  $$(".chip").forEach(c => c.classList.toggle("on", c === chip));
  renderBooks();
}));
$("#searchMain")?.addEventListener("input", event => setKeyword(event.target.value));
$("#searchTop")?.addEventListener("input", event => { if ($("#bookGrid")) setKeyword(event.target.value); });
$("#searchTop")?.addEventListener("keydown", event => {

  if (event.key === "Enter" && !$("#bookGrid") && event.target.value.trim()) {
    location.href = "02_jelajahi_desktop.html?cari=" + encodeURIComponent(event.target.value.trim());
  }
});
const initialQuery = new URLSearchParams(location.search).get("cari");
if (initialQuery && $("#bookGrid")) setKeyword(initialQuery);

$$("[data-demo]").forEach(button => button.addEventListener("click", () => {
  $("#email").value = button.dataset.demo + "@ruangkata.id";
  $("#pw").value = "password123";
}));
$("#loginForm")?.addEventListener("submit", event => {
  event.preventDefault();
  const email = $("#email").value.trim().toLowerCase();
  const password = $("#pw").value;
  if (!validEmail(email)) return showMessage("Masukkan alamat email yang valid.", "error");
  if (!password) return showMessage("Kata sandi tidak boleh kosong.", "error");
  const user = [...demoAccounts, ...loadJSON("rk_users", [])].find(u => u.email === email && u.password === password);
  if (!user) return showMessage("Email atau kata sandi salah.", "error");
  saveJSON("rk_session", {name:user.name, email:user.email, role:user.role});
  showMessage(`Selamat datang, ${user.name}. Mengalihkan...`, "success");
  setTimeout(() => location.href = "02_jelajahi_desktop.html", 900);
});

$("#registerForm")?.addEventListener("submit", event => {
  event.preventDefault();
  const name = $("#nama").value.trim();
  const email = $("#email").value.trim().toLowerCase();
  const password = $("#pw").value;
  const confirm = $("#pw2").value;
  const role = $("input[name=role]:checked").value;
  if (name.length < 3) return showMessage("Nama lengkap minimal 3 karakter.", "error");
  if (!validEmail(email)) return showMessage("Masukkan alamat email yang valid.", "error");
  if (password.length < 8) return showMessage("Kata sandi minimal 8 karakter.", "error");
  if (password !== confirm) return showMessage("Konfirmasi kata sandi tidak sama.", "error");
  const users = loadJSON("rk_users", []);
  if ([...demoAccounts, ...users].some(u => u.email === email)) {
    return showMessage("Email ini sudah terdaftar. Silakan masuk.", "error");
  }
  users.push({name, email, password, role: role === "penulis" ? "Penulis" : "Pembaca"});
  saveJSON("rk_users", users);
  showMessage("Akun berhasil dibuat. Mengalihkan ke halaman masuk...", "success");
  event.target.reset();
  setTimeout(() => location.href = "07_login_desktop.html", 1200);
});

renderBooks();
