/* Halaman 09  Forum dan Lomba. */
(() => {
  "use strict";
  const page = document.querySelector(".rk-page--09");
  if (!page) return;
  const $ = (selector) => page.querySelector(selector);
  const $$ = (selector) => [...page.querySelectorAll(selector)];
  const communities = {
    philosophers: "Philosophers Buddies",
    writers: "Writers' Corner",
    fantasy: "Fantasy Forge",
    romance: "Romansa & Rasa"
  };
  let topics = [
    {id:1,community:"philosophers",title:"Apakah karakter harus selalu bisa ditebus?",body:"Aku sedang menulis tokoh yang melakukan kesalahan besar. Menurut kalian, apa yang membuat perkembangan karakter terasa meyakinkan?",author:"AksaraSenja",replies:["Menurutku tokohnya tetap harus menghadapi akibat dari tindakannya."]},
    {id:2,community:"writers",title:"Bagaimana membuat dialog terasa natural?",body:"Dialogku sering terasa seperti karakter sedang menjelaskan sesuatu kepada pembaca. Ada tips supaya percakapan lebih hidup?",author:"KertasKosong",replies:[]},
    {id:3,community:"fantasy",title:"Membangun sistem sihir yang konsisten",body:"Aku ingin sistem sihir yang punya batasan jelas. Hal apa yang biasanya kalian tentukan lebih dulu?",author:"MoonArchivist",replies:[]},
    {id:4,community:"romance",title:"Slow burn vs. love at first sight",body:"Mana yang paling kalian suka baca, dan apa yang membuat hubungan karakter terasa punya chemistry?",author:"RuangRindu",replies:[]}
  ];
  let activeTopic = null;
  let activeCommunity = "all";
  let selectedContest = "";
  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  }
  function renderTopics() {
    const list = $("#topicList");
    if (!list) return;
    const filtered = topics.filter(topic => activeCommunity === "all" || topic.community === activeCommunity);
    list.innerHTML = filtered.map(topic => `
      <article class="topic-card">
        <div class="topic-meta"><span>${communities[topic.community]}</span><span>Oleh ${escapeHTML(topic.author)}</span><span>${topic.replies.length} balasan</span></div>
        <h3>${escapeHTML(topic.title)}</h3><p>${escapeHTML(topic.body)}</p>
        <button type="button" class="text-button open-topic" data-id="${topic.id}">Baca diskusi →</button>
      </article>`).join("") || '<p class="muted">Belum ada topik di komunitas ini.</p>';
    $("#forumHeading").textContent = activeCommunity === "all" ? "Semua diskusi" : communities[activeCommunity];
    list.querySelectorAll(".open-topic").forEach(button => button.addEventListener("click", () => showTopic(Number(button.dataset.id))));
  }
  function showTopic(id) {
    activeTopic = topics.find(topic => topic.id === id);
    if (!activeTopic) return;
    $("#topicDetail").hidden = false;
    $("#detailContent").innerHTML = `<div class="topic-meta">${communities[activeTopic.community]} · ${escapeHTML(activeTopic.author)}</div><h2>${escapeHTML(activeTopic.title)}</h2><p>${escapeHTML(activeTopic.body)}</p>`;
    $("#replyList").innerHTML = activeTopic.replies.map(reply => `<p class="topic-card">${escapeHTML(reply)}</p>`).join("") || '<p class="muted">Belum ada balasan.</p>';
    $("#topicList").hidden = true;
    $("#topicDetail").scrollIntoView({behavior:"smooth",block:"start"});
  }

  $("#newTopicButton")?.addEventListener("click", () => { $("#topicForm").hidden = !$("#topicForm").hidden; });
  $("#cancelTopic")?.addEventListener("click", () => { $("#topicForm").hidden = true; });
  $("#topicForm")?.addEventListener("submit", event => {
    event.preventDefault();
    topics.unshift({id:Date.now(),community:$("#topicCommunity").value,title:$("#topicTitle").value.trim(),body:$("#topicBody").value.trim(),author:"Anggota Ruang Kata",replies:[]});
    event.target.reset(); event.target.hidden = true; activeCommunity = "all"; $("#communityFilter").value = "all";
    $$(".community-card").forEach(card => card.classList.toggle("selected", card.dataset.community === "all"));
    renderTopics();
  });
  $("#communityFilter")?.addEventListener("change", event => {
    activeCommunity = event.target.value;
    $$(".community-card").forEach(card => card.classList.toggle("selected", card.dataset.community === activeCommunity));
    renderTopics();
  });
  $$("[data-community]").forEach(button => button.addEventListener("click", () => {
    activeCommunity = button.dataset.community;
    $("#communityFilter").value = activeCommunity;
    $$(".community-card").forEach(card => card.classList.toggle("selected", card === button));
    renderTopics();
  }));
  $("#backTopics")?.addEventListener("click", () => { $("#topicDetail").hidden = true; $("#topicList").hidden = false; });
  $("#replyForm")?.addEventListener("submit", event => {
    event.preventDefault();
    if (!activeTopic) return;
    const reply = $("#replyText").value.trim();
    if (!reply) return;
    activeTopic.replies.push(reply);
    $("#replyText").value = "";
    showTopic(activeTopic.id);
  });

  $("#showSuggestion")?.addEventListener("click", () => { $("#suggestionForm").hidden = !$("#suggestionForm").hidden; });
  $("#cancelSuggestion")?.addEventListener("click", () => { $("#suggestionForm").hidden = true; });
  $("#suggestionForm")?.addEventListener("submit", event => {
    event.preventDefault();
    alert("Usulan lomba berhasil dicatat untuk ditinjau editor (demo).");
    event.target.reset(); event.target.hidden = true;
  });
  $$(".join-contest").forEach(button => button.addEventListener("click", () => {
    selectedContest = button.dataset.contest || "";
    $("#entryTitle").textContent = `Daftar: ${selectedContest}`;
    $("#entryForm").hidden = false;
    $("#entryForm").scrollIntoView({behavior:"smooth"});
  }));
  $("#cancelEntry")?.addEventListener("click", () => { $("#entryForm").hidden = true; });
  $("#workText")?.addEventListener("input", () => {
    const count = $("#workText").value.trim().split(/\s+/).filter(Boolean).length;
    $("#wordCount").textContent = `${count} kata`;
  });
  $("#contestEntryForm")?.addEventListener("submit", event => {
    event.preventDefault();
    if (!selectedContest) return;
    const entry = document.createElement("p");
    entry.className = "topic-card";
    entry.textContent = `${selectedContest} — ${$("#workTitle").value.trim()} (menunggu peninjauan)`;
    $("#myEntries").prepend(entry);
    event.target.reset(); $("#entryForm").hidden = true; $("#wordCount").textContent = "0 kata";
  });
  $$(".community-card").forEach(card => card.classList.toggle("selected", card.dataset.community === "all"));
  renderTopics();
})();
