/* Halaman 05  Panel Editor. */
(() => {
	'use strict';
	const page = document.querySelector('.rk-page--05');
	if (!page) return;
	const $ = (selector) => page.querySelector(selector);
	const QUEUE_KEY = 'ruangKata_editorQueue_v1';
	const WORKS_KEY = 'ruangKata_myWorks_v1';

	const sampleQueue = [
		{
			id: 'demo-1',
			title: 'Senja di Ujung Kota',
			author: 'Nara Putri',
			genre: 'Drama',
			status: 'Menunggu',
			text:
				'Sore itu, hujan turun ketika Alya kembali ke rumah lamanya. Ia menemukan sebuah kotak kecil di atas meja. Di dalamnya ada surat yang belum pernah ia baca.',
			note: '',
		},
		{
			id: 'demo-2',
			title: 'Peta dari Negeri Awan',
			author: 'Raka Aditya',
			genre: 'Fantasi',
			status: 'Menunggu',
			text:
				'Di balik bukit yang selalu diselimuti kabut, terdapat sebuah desa yang tidak pernah muncul di peta. Penduduknya percaya bahwa awan menyimpan jalan menuju tempat lain.',
			note: '',
		},
		{
			id: 'demo-3',
			title: 'Surat di Bulan Juni',
			author: 'Mira Anjani',
			genre: 'Romansa',
			status: 'Disetujui',
			text:
				'Setiap bulan Juni, sebuah surat datang ke rumah Mira. Tulisan di amplop itu selalu sama, tetapi pengirimnya tidak pernah mencantumkan nama.',
			note: '',
		},
	];
	function readJSON(key, fallback) {
		try {
			const value = JSON.parse(localStorage.getItem(key) || 'null');
			return value ?? fallback;
		} catch {
			return fallback;
		}
	}
	function writeJSON(key, value) {
		try {
			localStorage.setItem(key, JSON.stringify(value));
			return true;
		} catch {
			alert('Data tidak dapat disimpan di browser ini.');
			return false;
		}
	}
	let manuscripts = readJSON(QUEUE_KEY, null);
	if (!Array.isArray(manuscripts)) {
		manuscripts = sampleQueue;
		writeJSON(QUEUE_KEY, manuscripts);
	}
	let selectedId = manuscripts[0]?.id ?? null;

	function escapeHTML(value) {
		return String(value ?? '').replace(
			/[&<>"']/g,
			(char) =>
				({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
					char
				],
		);
	}
	function statusClass(status) {
		if (['Disetujui', 'approved'].includes(status)) return 'approved';
		if (['Revisi', 'revision'].includes(status)) return 'revision';
		return 'waiting';
	}
	function renderQueue() {
		const filter = $('#statusFilter')?.value || 'all';
		const items = manuscripts.filter(
			(item) => filter === 'all' || item.status === filter,
		);
		const queue = $('#manuscriptQueue');
		if (!queue) return;
		queue.innerHTML =
			items
				.map(
					(item) => `
      <div class="queue-item ${selectedId === item.id ? 'active' : ''}">
        <button type="button" data-manuscript="${escapeHTML(item.id)}">
          <b>${escapeHTML(item.title)}</b>
          <small>${escapeHTML(item.author)} · ${escapeHTML(item.genre)}</small>
          <small>Status: ${escapeHTML(item.status)}</small>
        </button>
      </div>`,
				)
				.join('') || '<p class="muted">Belum ada naskah pada status ini.</p>';
		queue.querySelectorAll('[data-manuscript]').forEach((button) => {
			button.addEventListener('click', () => {
				selectedId = button.dataset.manuscript;
				showManuscript();
				renderQueue();
			});
		});
		$('#waitingCount').textContent = manuscripts.filter(
			(item) => item.status === 'Menunggu',
		).length;
		$('#approvedCount').textContent = manuscripts.filter(
			(item) => item.status === 'Disetujui',
		).length;
		$('#revisionCount').textContent = manuscripts.filter(
			(item) => item.status === 'Revisi',
		).length;
	}
	function showManuscript() {
		const item = manuscripts.find(
			(entry) => String(entry.id) === String(selectedId),
		);
		if (!item) {
			$('#detailTitle').textContent = 'Belum ada naskah';
			$('#detailAuthor').textContent =
				'Naskah yang dikirim penulis akan muncul di sini.';
			$('#manuscriptText').textContent =
				'Belum ada naskah yang masuk ke antrean editor.';
			$('#detailStatus').textContent = 'Kosong';
			$('#detailStatus').className = 'status waiting';
			$('#editorNote').value = '';
			return;
		}
		selectedId = item.id;
		$('#detailTitle').textContent = item.title || 'Tanpa judul';
		$('#detailAuthor').textContent =
			`Oleh: ${item.author || 'Penulis'} · ${item.genre || 'Genre belum diisi'}`;
		$('#manuscriptText').textContent =
			item.text ||
			(item.chapters || [])
				.map((chapter) => `${chapter.title || 'Bab'}\n${chapter.text || ''}`)
				.join('\n\n');
		$('#detailStatus').textContent = item.status || 'Menunggu';
		$('#detailStatus').className = `status ${statusClass(item.status)}`;
		$('#editorNote').value = item.note || item.editorNote || '';
	}
	function updateDecision(status) {
		const item = manuscripts.find(
			(entry) => String(entry.id) === String(selectedId),
		);
		if (!item) return;
		const note = $('#editorNote').value.trim();
		item.status = status;
		item.note = note;
		if (!writeJSON(QUEUE_KEY, manuscripts)) return;

		// Samakan status dan catatan pada daftar karya di Writing Studio.
		const works = readJSON(WORKS_KEY, []);
		if (Array.isArray(works)) {
			const work = works.find((entry) => String(entry.id) === String(item.id));
			if (work) {
				work.status = status;
				work.editorNote = note;
				work.reviewedAt = new Date().toISOString();
				writeJSON(WORKS_KEY, works);
			}
		}
		$('#reviewMessage').textContent =
			`Status "${item.title}" berhasil diubah menjadi ${status}.`;
		// Perbarui Karyaku pada Writing Studio jika kedua modul sedang terbuka di satu halaman.
		window.dispatchEvent(new CustomEvent('ruangKata:editor-updated'));
		showManuscript();
		renderQueue();
	}

	$('#statusFilter')?.addEventListener('change', renderQueue);
	$('#approveWork')?.addEventListener('click', () =>
		updateDecision('Disetujui'),
	);
	$('#requestRevision')?.addEventListener('click', () =>
		updateDecision('Revisi'),
	);

	$('#adminContestForm')?.addEventListener('submit', (event) => {
		event.preventDefault();
		const card = document.createElement('div');
		card.className = 'topic-card';
		const title = document.createElement('b');
		title.textContent = $('#adminTitle').value.trim();
		const meta = document.createElement('p');
		meta.textContent = `${$('#adminCategory').value.trim()} · Batas: ${$('#adminDeadline').value}`;
		const description = document.createElement('small');
		description.textContent = $('#adminDescription').value.trim();
		card.append(title, meta, description);
		$('#managedContests').prepend(card);
		event.target.reset();
		alert('Lomba berhasil ditambahkan pada daftar demo.');
	});

	function refreshQueue(preferredId = null) {
		manuscripts = readJSON(QUEUE_KEY, []);
		if (
			preferredId &&
			manuscripts.some((item) => String(item.id) === String(preferredId))
		) {
			selectedId = preferredId;
		} else if (
			!manuscripts.some((item) => String(item.id) === String(selectedId))
		) {
			selectedId = manuscripts[0]?.id ?? null;
		}
		showManuscript();
		renderQueue();
	}
	window.addEventListener('storage', (event) => {
		if (event.key === QUEUE_KEY) refreshQueue();
	});
	window.addEventListener('ruangKata:queue-updated', (event) =>
		refreshQueue(event.detail?.id ?? null),
	);
	showManuscript();
	renderQueue();
})();
