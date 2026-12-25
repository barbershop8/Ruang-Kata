/* Ruang Kata  Halaman 04: Writing Studio */
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const KEYS = {
    draft: "ruangKata_writerDraft_v1",
    works: "ruangKata_myWorks_v1",
    queue: "ruangKata_editorQueue_v1"
  };
  const form = $("#novelForm");
  if (!form) return;

  let chapters = [{ title: "Bab 1", html: "", text: "" }];
  let chapterIndex = 0;
  let coverData = "";
  let currentWorkId = "";
  let savedEditorRange = null;

  const readJSON = (key, fallback) => {
    try { const value = JSON.parse(localStorage.getItem(key) || "null"); return value ?? fallback; }
    catch { return fallback; }
  };
  const writeJSON = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch { alert("Data tidak dapat disimpan. Periksa ruang penyimpanan browser."); return false; }
  };
  const getWorks = () => {
    const value = readJSON(KEYS.works, []);
    return Array.isArray(value) ? value : [];
  };
  const getQueue = () => {
    const value = readJSON(KEYS.queue, []);
    return Array.isArray(value) ? value : [];
  };

  function plainTextToHTML(text) {
    return String(text || "").split(/\n{2,}/).map(part => `<p>${escapeHTML(part).replace(/\n/g, "<br>")}</p>`).join("");
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  }
  function sanitizeHTML(html) {
    const parsed = new DOMParser().parseFromString(String(html || ""), "text/html");
    const allowed = new Set(["P","BR","STRONG","B","EM","I","U","UL","OL","LI","BLOCKQUOTE","H3","IMG"]);
    const walk = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === Node.ELEMENT_NODE) {
          if (!allowed.has(child.tagName)) {
            child.replaceWith(...child.childNodes);
            return;
          }
          if (child.tagName === "IMG") {
            const source = child.getAttribute("src") || "";
            if (!/^data:image\/(png|jpeg|webp);base64,/i.test(source)) { child.remove(); return; }
            [...child.attributes].forEach(attr => child.removeAttribute(attr.name));
            child.setAttribute("src", source);
            child.setAttribute("alt", "Ilustrasi naskah");
          } else {
            [...child.attributes].forEach(attr => child.removeAttribute(attr.name));
          }
          walk(child);
        } else if (child.nodeType !== Node.TEXT_NODE) child.remove();
      });
    };
    walk(parsed.body);
    return parsed.body.innerHTML;
  }
  function safeImageURL(value) {
    const raw = String(value || "").trim();
    if (!raw) return "";
    try {
      const url = new URL(raw);
      return ["http:", "https:"].includes(url.protocol) ? url.href : "";
    } catch { return ""; }
  }
  function currentEditorText() { return $("#chapterEditor").innerText.replace(/\u00A0/g, " ").trim(); }

  function captureChapter() {
    if (!chapters[chapterIndex]) return;
    const html = sanitizeHTML($("#chapterEditor").innerHTML);
    chapters[chapterIndex] = {
      title: $("#chapterTitleInput").value.trim(),
      html,
      text: $("#chapterEditor").innerText.trim()
    };
  }
  function updateWordCount() {
    const text = currentEditorText();
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    $("#wordCount").textContent = `${words} kata · ${text.length} karakter`;
  }
  function renderChapter() {
    const chapter = chapters[chapterIndex] || { title: "", html: "", text: "" };
    $("#chapterTitleInput").value = chapter.title || "";
    $("#chapterEditor").innerHTML = sanitizeHTML(chapter.html || plainTextToHTML(chapter.text || ""));
    const select = $("#writerChapterSelect");
    select.replaceChildren();
    chapters.forEach((item, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = `Bab ${index + 1} : ${item.title || "Tanpa judul"}`;
      select.append(option);
    });
    select.value = String(chapterIndex);
    $("#removeChapterButton").disabled = chapters.length <= 1;
    updateWordCount();
  }
  function collectFormData() {
    captureChapter();
    return {
      title: $("#novelTitle").value.trim(),
      genre: $("#novelGenre").value,
      penName: $("#penName").value.trim(),
      synopsis: $("#novelSynopsis").value.trim(),
      cover: coverData || safeImageURL($("#coverUrl").value),
      chapters: chapters.map(chapter => ({ ...chapter }))
    };
  }
  function resetForm() {
    form.reset();
    delete form.dataset.editId;
    currentWorkId = "";
    coverData = "";
    chapters = [{ title: "Bab 1", html: "", text: "" }];
    chapterIndex = 0;
    $("#submitNovelButton").textContent = "Kirim ke Editor";
    $("#submitNovelButton").disabled = false;
    $("#saveStatus").textContent = "Draf belum disimpan.";
    $("#proofreadingResults").innerHTML = '<p class="muted small">Hasil pemeriksaan akan muncul di sini.</p>';
    renderChapter();
    updateCoverPreview();
  }
  function fillForm(work) {
    $("#novelTitle").value = work.title || "";
    $("#novelGenre").value = work.genre || "Drama";
    $("#penName").value = work.penName || work.author || "";
    $("#novelSynopsis").value = work.synopsis || "";
    if (String(work.cover || "").startsWith("data:image/")) {
      coverData = work.cover; $("#coverUrl").value = "";
    } else {
      coverData = ""; $("#coverUrl").value = work.cover || "";
    }
    chapters = Array.isArray(work.chapters) && work.chapters.length
      ? work.chapters.map(chapter => ({ title: chapter.title || "", html: sanitizeHTML(chapter.html || plainTextToHTML(chapter.text || "")), text: chapter.text || "" }))
      : [{ title: "Bab 1", html: "", text: "" }];
    chapterIndex = 0;
    currentWorkId = work.id || "";
    form.dataset.editId = currentWorkId;
    $("#submitNovelButton").disabled = false;
    $("#submitNovelButton").textContent = "Kirim ke Editor";
    renderChapter(); updateCoverPreview();
  }
  async function validateCoverURLBeforeSave() {
    const url = safeImageURL($("#coverUrl").value);
    if (coverData || !url) return true;
    const image = new Image();
    const valid = await new Promise(resolve => {
      image.onload = () => {
        const ratio = image.naturalWidth / image.naturalHeight;
        resolve(image.naturalWidth >= 300 && image.naturalHeight >= 450 && ratio >= .55 && ratio <= .80);
      };
      image.onerror = () => resolve(false);
      image.src = url;
    });
    if (!valid) alert("Tautan sampul tidak valid atau rasionya bukan portrait mendekati 2:3. Gunakan gambar minimal 300 × 450 piksel.");
    return valid;
  }
  async function saveDraft() {
    if (!(await validateCoverURLBeforeSave())) return;
    const data = collectFormData();
    const hasContent = Boolean(data.title || data.synopsis || data.chapters.some(chapter => chapter.text.trim()));
    if (!hasContent) { alert("Isi minimal judul, sinopsis, atau sebagian naskah sebelum menyimpan draf."); return; }
    const works = getWorks();
    const id = currentWorkId || `writer-${Date.now()}`;
    const index = works.findIndex(work => work.id === id);
    const old = index >= 0 ? works[index] : {};
    const now = new Date().toISOString();
    const draft = { ...old, ...data, id, author: data.penName || "Penulis Demo", status: "draft", savedAt: now, createdAt: old.createdAt || now };
    if (index >= 0) works[index] = draft; else works.push(draft);
    if (!writeJSON(KEYS.works, works)) return;
    currentWorkId = id; form.dataset.editId = id;
    writeJSON(KEYS.draft, draft);
    $("#saveStatus").textContent = "Draf tersimpan di browser. Kamu bisa menemukannya di Karyaku.";
    renderMyWorks();
  }
  function statusLabel(status) {
    return ({ draft: "Draf tersimpan", Menunggu: "Menunggu review", pending: "Menunggu review", Disetujui: "Disetujui", approved: "Disetujui", Revisi: "Perlu revisi", revision: "Perlu revisi", rejected: "Belum disetujui" })[status] || "Draf";
  }
  function renderMyWorks() {
    const list = $("#myNovelsList");
    const works = getWorks().slice().reverse();
    $("#myNovelCount").textContent = `${works.length} karya`;
    list.replaceChildren();
    if (!works.length) { list.innerHTML = '<p class="empty-state">Belum ada karya. Mulai tulis novel pertamamu.</p>'; return; }
    works.forEach(work => {
      const card = document.createElement("article"); card.className = "my-novel-item";
      const top = document.createElement("div"); top.className = "my-novel-top";
      const heading = document.createElement("div");
      const title = document.createElement("h3"); title.textContent = work.title || "Draf tanpa judul";
      const meta = document.createElement("p"); meta.textContent = `${work.genre || "Belum ada genre"} · ${(work.chapters || []).length} bab`;
      heading.append(title, meta); top.append(heading);
      const status = document.createElement("span");
      status.className = `status-tag ${["Menunggu","pending"].includes(work.status) ? "pending" : ["Revisi","revision"].includes(work.status) ? "revision" : ["Disetujui","approved"].includes(work.status) ? "published" : ""}`;
      status.textContent = statusLabel(work.status); top.append(status); card.append(top);
      if (work.editorNote) { const note = document.createElement("p"); note.textContent = `Catatan editor: ${work.editorNote}`; card.append(note); }
      const actions = document.createElement("div"); actions.className = "my-novel-actions";
      const edit = document.createElement("button"); edit.type = "button"; edit.className = "small-action"; edit.textContent = "Edit naskah";
      edit.disabled = ["Menunggu","pending","Disetujui","approved"].includes(work.status);
      edit.addEventListener("click", () => { fillForm(work); $("#saveStatus").textContent = "Naskah dibuka untuk diedit."; $("#novelForm").scrollIntoView({behavior:"smooth",block:"start"}); });
      actions.append(edit);
      if (["Menunggu","pending"].includes(work.status)) {
        const label = document.createElement("span"); label.className = "field-help"; label.textContent = "Menunggu keputusan editor."; actions.append(label);
      }
      card.append(actions); list.append(card);
    });
  }

  function updateCoverPreview() {
    const image = $("#coverPreview"); const message = $("#coverPreviewMessage");
    const source = coverData || safeImageURL($("#coverUrl").value);
    if (!source) { image.hidden = true; image.removeAttribute("src"); message.hidden = false; message.textContent = "Pratinjau sampul akan tampil di sini."; return; }
    image.onload = () => {
      const ratio = image.naturalWidth / image.naturalHeight;
      if (image.naturalWidth < 300 || image.naturalHeight < 450 || ratio < .55 || ratio > .80) {
        image.hidden = true; message.hidden = false; message.textContent = "Sampul harus portrait mendekati rasio 2:3 (minimal 300 × 450 px).";
      } else { image.hidden = false; message.hidden = true; }
    };
    image.onerror = () => { image.hidden = true; message.hidden = false; message.textContent = "Gambar tidak bisa dimuat. Periksa tautan atau unggah dari perangkat."; };
    image.src = source;
  }
  function fileToDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("File gambar gagal dibaca."));
      reader.readAsDataURL(file);
    });
  }
  async function compressImageFile(file) {
    const source = await fileToDataURL(file);
    const image = new Image();
    const dimensions = await new Promise((resolve, reject) => {
      image.onload = () => resolve({ w: image.naturalWidth, h: image.naturalHeight });
      image.onerror = () => reject(new Error("Gambar tidak dapat dibuka."));
      image.src = source;
    });
    const maxEdge = 900;
    const scale = Math.min(1, maxEdge / Math.max(dimensions.w, dimensions.h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(dimensions.w * scale));
    canvas.height = Math.max(1, Math.round(dimensions.h * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Gambar tidak dapat diproses pada browser ini.");
    context.fillStyle = "#FFFCF6";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return { data: canvas.toDataURL("image/jpeg", .70), dimensions };
  }
  async function validateCoverFile(file, chapterImage = false) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error("Gunakan file JPG, PNG, atau WebP.");
    if (file.size > (chapterImage ? 4 : 8) * 1024 * 1024) throw new Error(`Ukuran gambar maksimal ${chapterImage ? "4" : "8"} MB.`);
    const compressed = await compressImageFile(file);
    if (!chapterImage) {
      const { w, h } = compressed.dimensions;
      const ratio = w / h;
      if (w < 300 || h < 450 || ratio < .55 || ratio > .80) throw new Error("Sampul harus portrait mendekati rasio 2:3, minimal 300 × 450 piksel.");
    }
    return compressed.data;
  }

  function addIssue(results, text, index, length, title, reason, suggestion = "", lookupWord = "") {
    const before = text.slice(0, index); const line = before.split("\n").length;
    const column = index - before.lastIndexOf("\n");
    const lineText = (text.split("\n")[line - 1] || "").trim();
    results.push({index,length,line,column,lineText,title,reason,suggestion,lookupWord});
  }
  const nonstandard = {
    aktifitas:["aktivitas","Bentuk baku yang digunakan adalah ‘aktivitas’."],
    ijin:["izin","Bentuk baku: ‘izin’."], resiko:["risiko","Bentuk baku: ‘risiko’."],
    sekedar:["sekadar","Bentuk baku: ‘sekadar’."], silahkan:["silakan","Bentuk baku: ‘silakan’."],
    praktek:["praktik","Bentuk baku: ‘praktik’."], apotik:["apotek","Bentuk baku: ‘apotek’."],
    nasehat:["nasihat","Bentuk baku: ‘nasihat’."], analisa:["analisis","Untuk nomina bermakna penguraian, bentuk bakunya ‘analisis’; periksa konteks."],
    kwalitas:["kualitas","Bentuk baku: ‘kualitas’."], kwitansi:["kuitansi","Bentuk baku: ‘kuitansi’."],
    terimakasih:["terima kasih","Ungkapan ini ditulis terpisah."], kerjasama:["kerja sama","Gabungan kata ini ditulis terpisah."],
    merubah:["mengubah","Kata dasar ‘ubah’ membentuk verba ‘mengubah’." ]
  };
  function findProofIssues(text) {
    const found = [];
    const rules = [
      {regex:/[\t ]{2,}/g,title:"Spasi ganda",reason:"Antarkata biasanya cukup dipisahkan satu spasi.",suggestion:"Gunakan satu spasi."},
      {regex:/[\t ]+([,;:!?])/g,title:"Spasi sebelum tanda baca",reason:"Tanda baca melekat pada kata sebelumnya tanpa spasi di depannya.",suggestion:"Hapus spasi sebelum tanda baca."},
      {regex:/([,;:!?])(?=[A-Za-zÀ-ÿ0-9“‘"(])/g,title:"Kemungkinan spasi hilang setelah tanda baca",reason:"Jika kalimat berlanjut, tanda baca umumnya diikuti spasi.",suggestion:"Tambahkan satu spasi jika kalimat berlanjut."},
      {regex:/([!?])\1+/g,title:"Tanda baca berulang",reason:"Tanda tanya atau seru berulang sering tidak diperlukan dalam naskah formal.",suggestion:"Gunakan satu tanda baca, kecuali pengulangan memang gaya tokoh."}
    ];
    rules.forEach(rule => { let match; while ((match=rule.regex.exec(text)) !== null) addIssue(found,text,match.index,match[0].length,rule.title,rule.reason,rule.suggestion); });
    const wordPattern = /[A-Za-zÀ-ÿ]+/g; let match;
    while ((match=wordPattern.exec(text)) !== null) {
      const correction = nonstandard[match[0].toLocaleLowerCase("id")];
      if (correction) addIssue(found,text,match.index,match[0].length,`Periksa kata “${match[0]}”`,correction[1],`Saran: ${correction[0]}`,correction[0]);
    }
    const placePatterns = [
      {regex:/\bdi(atas|bawah|depan|belakang|sana|sini|mana|antara|dalam|luar|samping|tengah)\b/gi,reason:"Kata depan ‘di’ ditulis terpisah dari kata yang menunjukkan tempat."},
      {regex:/\bke(atas|bawah|depan|belakang|sana|sini|mana|dalam|luar|samping|tengah)\b/gi,reason:"Kata depan ‘ke’ ditulis terpisah dari kata yang menunjukkan arah atau tempat."}
    ];
    placePatterns.forEach(rule => { let m; while ((m=rule.regex.exec(text)) !== null) { const replacement=m[0].replace(/^(di|ke)/i,x=>x.toLowerCase()+" "); addIssue(found,text,m.index,m[0].length,`Kemungkinan kata depan menempel: “${m[0]}”`,rule.reason,`Saran: ${replacement}`); } });
    let offset=0;
    text.split("\n").forEach(line => { const trimmed=line.trim(); if (trimmed && !/[.!?…][”’"')\]]?$/.test(trimmed)) addIssue(found,text,offset+Math.max(0,line.indexOf(trimmed)),trimmed.length,"Paragraf mungkin belum ditutup tanda baca","Kalimat naratif biasanya diakhiri tanda baca. Dialog, judul, dan gaya sastra dapat menjadi pengecualian.","Periksa akhir kalimat secara manual."); offset += line.length+1; });
    const seen = new Set();
    return found.sort((a,b)=>a.index-b.index).filter(item => { const key=`${item.index}|${item.title}`; if (seen.has(key)) return false; seen.add(key); return true; });
  }
  function runProofread() {
    captureChapter(); const text = currentEditorText(); const box = $("#proofreadingResults"); box.replaceChildren();
    if (!text) { box.innerHTML='<p class="proof-result">Isi naskah terlebih dahulu, lalu tekan Periksa naskah.</p>'; return; }
    const issues = findProofIssues(text);
    if (!issues.length) { box.innerHTML='<p class="proof-result good">Tidak ada pola masalah yang dikenali. Ini bukan jaminan seluruh kata sudah sesuai KBBI.</p>'; return; }
    const summary = document.createElement("p"); summary.className="proof-summary"; summary.textContent=`Ditemukan ${issues.length} hal untuk diperiksa.`; box.append(summary);
    issues.forEach(issue => {
      const article=document.createElement("article"); article.className="proof-result";
      const title=document.createElement("strong"); title.textContent=issue.title;
      const loc=document.createElement("small"); loc.textContent=`Baris ${issue.line}, kolom ${issue.column}`;
      const snippet=document.createElement("code"); snippet.textContent=issue.lineText || "(baris kosong)";
      const reason=document.createElement("p"); reason.textContent=`Alasan: ${issue.reason}`;
      article.append(title,loc,snippet,reason);
      if (issue.suggestion) { const suggestion=document.createElement("p"); suggestion.textContent=issue.suggestion; article.append(suggestion); }
      if (issue.lookupWord) { const link=document.createElement("a"); link.href=`https://kbbi.kemendikdasmen.go.id/entri/${encodeURIComponent(issue.lookupWord)}`; link.target="_blank"; link.rel="noopener noreferrer"; link.textContent=`Periksa “${issue.lookupWord}” di KBBI VI Daring ↗`; article.append(link); }
      box.append(article);
    });
  }
  function quickFix() {
    const editor=$("#chapterEditor");
    const walker=document.createTreeWalker(editor,NodeFilter.SHOW_TEXT); const nodes=[];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => { node.nodeValue=node.nodeValue.replace(/[ \t]{2,}/g," ").replace(/[ \t]+([,;:!?])/g,"$1").replace(/([,;:!?])(?=[A-Za-zÀ-ÿ0-9])/g,"$1 ").replace(/([!?])\1{2,}/g,"$1$1"); });
    captureChapter(); updateWordCount(); runProofread(); $("#saveStatus").textContent="Spasi dan beberapa pola tanda baca dirapikan. Periksa hasilnya sebelum menyimpan.";
  }

  async function submitToEditor(event) {
    event.preventDefault();
    if (!(await validateCoverURLBeforeSave())) return;
    const data = collectFormData();
    if (!data.title || !data.penName || !data.synopsis || !data.chapters.length || data.chapters.some(chapter => !chapter.title || !chapter.text.trim())) {
      alert("Lengkapi judul, nama pena, sinopsis, serta judul dan isi setiap bab."); return;
    }
    const works = getWorks();
    const id = currentWorkId || `writer-${Date.now()}`;
    const old = works.find(work => work.id === id) || {};
    const now = new Date().toISOString();
    const submitted = { ...old, ...data, id, author:data.penName, status:"Menunggu", editorNote:"", submittedAt:now, savedAt:now, createdAt:old.createdAt || now };
    const workIndex = works.findIndex(work => work.id === id);
    if (workIndex >= 0) works[workIndex] = submitted; else works.push(submitted);
    const queue = getQueue();
    const queueIndex = queue.findIndex(item => item.id === id);
    const queueItem = {
      id, title:data.title, author:data.penName, genre:data.genre, status:"Menunggu",
      text:data.chapters.map((chapter,index)=>`${chapter.title || `Bab ${index+1}`}\n${chapter.text}`).join("\n\n"),
      synopsis:data.synopsis, chapters:data.chapters, note:"", submittedAt:now
    };
    if (queueIndex >= 0) queue[queueIndex] = queueItem; else queue.push(queueItem);
    if (!writeJSON(KEYS.works, works) || !writeJSON(KEYS.queue, queue)) return;
    localStorage.removeItem(KEYS.draft);
    currentWorkId = id; form.dataset.editId = id;
    $("#saveStatus").textContent="Naskah berhasil dikirim ke antrean Panel Editor.";
    $("#submitNovelButton").textContent="Terkirim · Menunggu review";
    $("#submitNovelButton").disabled = true;
    renderMyWorks();
    alert("Naskah masuk ke antrean Panel Editor. Statusnya dapat dipantau melalui Karyaku.");
  }

  // Chapter navigation and editing
  $("#writerChapterSelect").addEventListener("change", event => { captureChapter(); chapterIndex=Number(event.target.value); renderChapter(); });
  $("#chapterTitleInput").addEventListener("input", () => { captureChapter(); const option=$("#writerChapterSelect").options[chapterIndex]; if (option) option.textContent=`Bab ${chapterIndex+1} : ${$("#chapterTitleInput").value || "Tanpa judul"}`; });
  $("#chapterEditor").addEventListener("input", () => { captureChapter(); updateWordCount(); });
  $("#chapterEditor").addEventListener("blur", captureChapter);
  $("#chapterEditor").addEventListener("mouseup", rememberRange);
  $("#chapterEditor").addEventListener("keyup", rememberRange);
  function rememberRange() { const selection=window.getSelection(); if (selection && selection.rangeCount && $("#chapterEditor").contains(selection.anchorNode)) savedEditorRange=selection.getRangeAt(0).cloneRange(); }
  $("#addChapterButton").addEventListener("click", () => { captureChapter(); chapters.push({title:`Bab ${chapters.length+1}`,html:"",text:""}); chapterIndex=chapters.length-1; renderChapter(); $("#chapterTitleInput").focus(); });
  $("#removeChapterButton").addEventListener("click", () => { if (chapters.length<=1) return; if (!confirm(`Hapus Bab ${chapterIndex+1} dari naskah?`)) return; chapters.splice(chapterIndex,1); chapterIndex=Math.max(0,chapterIndex-1); renderChapter(); });
  document.querySelectorAll(".editor-toolbar [data-command]").forEach(button => {
    button.addEventListener("mousedown", event => event.preventDefault());
    button.addEventListener("click", () => { $("#chapterEditor").focus(); document.execCommand(button.dataset.command,false,null); captureChapter(); updateWordCount(); });
  });
  $("#insertChapterImageButton").addEventListener("mousedown", rememberRange);
  $("#insertChapterImageButton").addEventListener("click", () => $("#chapterImageInput").click());
  $("#chapterImageInput").addEventListener("change", async event => {
    const file=event.target.files?.[0]; if (!file) return;
    try {
      const data=await validateCoverFile(file,true); const image=document.createElement("img"); image.src=data; image.alt=file.name.replace(/\.[^.]+$/,"") || "Ilustrasi cerita";
      const editor=$("#chapterEditor"); editor.focus();
      if (savedEditorRange && editor.contains(savedEditorRange.commonAncestorContainer)) { savedEditorRange.deleteContents(); savedEditorRange.insertNode(image); const spacer=document.createElement("p"); spacer.innerHTML="<br>"; image.after(spacer); }
      else editor.append(image,document.createElement("p"));
      captureChapter(); updateWordCount(); $("#saveStatus").textContent="Ilustrasi ditambahkan. Simpan draf untuk menyimpan perubahan.";
    } catch(error) { alert(error.message || "Gambar tidak dapat ditambahkan."); }
    finally { event.target.value=""; }
  });

  // Cover preview and file selection
  $("#coverUrl").addEventListener("input", () => { coverData=""; $("#coverFileInput").value=""; updateCoverPreview(); });
  $("#coverFileInput").addEventListener("change", async event => {
    const file=event.target.files?.[0]; if (!file) return;
    try { coverData=await validateCoverFile(file,false); $("#coverUrl").value=""; updateCoverPreview(); }
    catch(error) { event.target.value=""; coverData=""; updateCoverPreview(); alert(error.message); }
  });
  $("#checkWritingButton").addEventListener("click", runProofread);
  $("#quickFixButton").addEventListener("click", quickFix);
  $("#saveDraftButton").addEventListener("click", saveDraft);
  form.addEventListener("submit", submitToEditor);

  // Restore the latest browser draft and render the user's work list.
  const oldDraft = readJSON(KEYS.draft, null);
  if (oldDraft && typeof oldDraft === "object") fillForm(oldDraft);
  else renderChapter();
  renderMyWorks();
  window.addEventListener("storage", event => {
    if ([KEYS.works, KEYS.queue].includes(event.key)) renderMyWorks();
  });
})();
