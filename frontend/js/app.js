(() => {
  const ROLE_LABELS = {
    admin: "Administrator",
    ketua_kelompok: "Ketua Kelompok Tani",
    petani: "Petani",
  };

  const KECAMATAN_PAMEKASAN = [
    "Pakong",
    "Pegantenan",
    "Palengaan",
    "Kadur",
    "Larangan",
    "Waru",
    "Pademawu",
    "Proppo",
    "Tlanakan",
    "Galis",
    "Batu Marmar",
    "Pasean",
    "Pamekasan",
  ];

  const VARIETAS_MADURA = [
    "Prancak 95",
    "Prancak N1",
    "Prancak N2",
    "Cangkring",
    "Kasturi",
    "Manilo",
  ];

  const state = {
    user: Api.getUser(),
    page: "dashboard",
    dashFilter: { tahun: "", periode_panen: "Semua", kecamatan: "Semua" },
    analisisTahun: "",
    activeReportDetail: null,
  };

  // ---------------- DOM HELPERS ----------------
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function esc(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function num(val, dec = 0) {
    return Number(val || 0).toLocaleString("id-ID", {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec,
    });
  }

  function simBadge(isSim) {
    return isSim ? `<span class="badge badge-simulasi">SIMULASI</span>` : "";
  }

  function mutuBadge(mutu) {
    if (mutu === "Mutu A") return `<span class="badge badge-mutu-a">Mutu A</span>`;
    if (mutu === "Mutu B") return `<span class="badge badge-mutu-b">Mutu B</span>`;
    if (mutu === "Mutu C") return `<span class="badge badge-mutu-c">Mutu C</span>`;
    return `<span class="badge">${esc(mutu || "-")}</span>`;
  }

  function toast(msg, type = "success") {
    const container = $("#toast-container");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  function openModal(title, htmlContent) {
    $("#modal-title").textContent = title;
    $("#modal-body").innerHTML = htmlContent;
    $("#modal-backdrop").classList.remove("hidden");
  }

  function closeModal() {
    $("#modal-backdrop").classList.add("hidden");
    $("#modal-body").innerHTML = "";
  }

  function canManageMaster() {
    return state.user && ["admin", "ketua_kelompok"].includes(state.user.role);
  }

  function isAdmin() {
    return state.user && state.user.role === "admin";
  }

  // ---------------- AUTH & SHELL ----------------
  function renderAuthOrApp() {
    state.user = Api.getUser();
    if (!state.user || !Api.getToken()) {
      $("#login-view").classList.remove("hidden");
      $("#app-shell").classList.add("hidden");
    } else {
      $("#login-view").classList.add("hidden");
      $("#app-shell").classList.remove("hidden");
      $("#nav-user-name").textContent = state.user.nama_lengkap;
      $("#nav-user-role").textContent = ROLE_LABELS[state.user.role] || state.user.role;
      navigate(state.page || "dashboard");
    }
  }

  function setPageHeader(title, subtitle) {
    $("#page-title").textContent = title;
    $("#page-subtitle").textContent = subtitle;
  }

  function navigate(page) {
    state.page = page;
    $$(".nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.page === page);
    });
    $("#sidebar").classList.remove("open");
    $("#sidebar-backdrop").classList.add("hidden");

    if (page === "dashboard") loadDashboard();
    else if (page === "petani") loadPetani();
    else if (page === "lahan") loadLahan();
    else if (page === "produksi") loadProduksi();
    else if (page === "kualitas") loadKualitas();
    else if (page === "analisis") loadAnalisis();
    else if (page === "laporan") loadLaporan();
  }

  // ---------------- 1. DASHBOARD EIS ----------------
  async function loadDashboard() {
    setPageHeader(
      "Dashboard Eksekutif (EIS)",
      "Monitoring produksi, produktivitas, dan mutu tembakau Madura di Kabupaten Pamekasan"
    );
    const content = $("#main-content");
    content.innerHTML = `<div class="card">Memuat data dashboard dari MySQL...</div>`;

    try {
      const params = new URLSearchParams();
      if (state.dashFilter.tahun) params.set("tahun", state.dashFilter.tahun);
      if (state.dashFilter.periode_panen !== "Semua")
        params.set("periode_panen", state.dashFilter.periode_panen);
      if (state.dashFilter.kecamatan !== "Semua")
        params.set("kecamatan", state.dashFilter.kecamatan);

      const data = await Api.get(`/api/dashboard?${params.toString()}`);
      const { kpi, filter_options } = data;

      content.innerHTML = `
        <div class="card">
          <div class="card-header" style="margin-bottom: 10px;">
            <span class="card-title">Filter Periode &amp; Wilayah</span>
            <button class="btn btn-outline btn-sm" id="btn-reset-dash">Reset Filter</button>
          </div>
          <div class="filter-bar">
            <div class="filter-group">
              <label for="f-dash-tahun">Tahun Panen</label>
              <select id="f-dash-tahun">
                <option value="">Semua Tahun</option>
                ${filter_options.tahun_list
                  .map(
                    (t) =>
                      `<option value="${t}" ${
                        String(state.dashFilter.tahun) === String(t) ? "selected" : ""
                      }>${t}</option>`
                  )
                  .join("")}
              </select>
            </div>
            <div class="filter-group">
              <label for="f-dash-periode">Periode Panen</label>
              <select id="f-dash-periode">
                ${["Semua", "Panen Awal", "Panen Tengah", "Panen Akhir"]
                  .map(
                    (p) =>
                      `<option value="${p}" ${
                        state.dashFilter.periode_panen === p ? "selected" : ""
                      }>${p === "Semua" ? "Semua Periode" : p}</option>`
                  )
                  .join("")}
              </select>
            </div>
            <div class="filter-group">
              <label for="f-dash-kec">Kecamatan</label>
              <select id="f-dash-kec">
                <option value="Semua">Semua Kecamatan</option>
                ${filter_options.kecamatan_list
                  .map(
                    (k) =>
                      `<option value="${esc(k)}" ${
                        state.dashFilter.kecamatan === k ? "selected" : ""
                      }>${esc(k)}</option>`
                  )
                  .join("")}
              </select>
            </div>
            <button class="btn btn-primary" id="btn-apply-dash">Terapkan Filter</button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <span class="kpi-label">Total Petani Aktif</span>
            <span class="kpi-value">${num(kpi.total_petani)}</span>
            <span class="kpi-meta">Anggota kelompok tani terdaftar</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Total Luas Lahan</span>
            <span class="kpi-value">${num(kpi.total_lahan_ha, 2)} Ha</span>
            <span class="kpi-meta">Areal tanam tembakau Madura</span>
          </div>
          <div class="kpi-card gold">
            <span class="kpi-label">Total Produksi Kering</span>
            <span class="kpi-value">${num(kpi.total_kering_kg, 0)} Kg</span>
            <span class="kpi-meta">Basah: ${num(kpi.total_basah_kg, 0)} Kg (${num(kpi.total_panen)} panen)</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Produktivitas / Hektare</span>
            <span class="kpi-value">${num(kpi.produktivitas_kg_ha, 2)} Kg/Ha</span>
            <span class="kpi-meta">Rasio produksi kering terhadap luas lahan</span>
          </div>
          <div class="kpi-card gold">
            <span class="kpi-label">Persentase Kualitas (Mutu A)</span>
            <span class="kpi-value">${num(kpi.persen_mutu_a, 1)}%</span>
            <span class="kpi-meta">Mutu B: ${num(kpi.persen_mutu_b, 1)}% | Mutu C: ${num(kpi.persen_mutu_c, 1)}% | Air: ${num(kpi.rata_kadar_air, 1)}%</span>
          </div>
        </div>

        <div class="charts-grid">
          <div class="card">
            <div class="card-header"><span class="card-title">Grafik Produksi Bulanan (Kg)</span></div>
            <div class="chart-box"><canvas id="chart-bulanan"></canvas></div>
          </div>
          <div class="card">
            <div class="card-header"><span class="card-title">Grafik Tren Produksi Tahunan (Kg)</span></div>
            <div class="chart-box"><canvas id="chart-tahunan"></canvas></div>
          </div>
        </div>

        <div class="charts-grid">
          <div class="card">
            <div class="card-header"><span class="card-title">Distribusi Kualitas Tembakau</span></div>
            <div class="chart-box"><canvas id="chart-kualitas"></canvas></div>
          </div>
          <div class="card">
            <div class="card-header"><span class="card-title">Ringkasan Produksi per Kecamatan</span></div>
            <div class="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Kecamatan</th>
                    <th>Petani</th>
                    <th>Luas (Ha)</th>
                    <th>Produksi Kering (Kg)</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    data.ringkasan_kecamatan.length
                      ? data.ringkasan_kecamatan
                          .map(
                            (r) => `
                        <tr>
                          <td><strong>${esc(r.kecamatan)}</strong></td>
                          <td>${num(r.jumlah_petani)}</td>
                          <td>${num(r.luas_ha, 2)}</td>
                          <td>${num(r.produksi_kering_kg, 0)}</td>
                        </tr>`
                          )
                          .join("")
                      : `<tr><td colspan="4">Belum ada data kecamatan.</td></tr>`
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><span class="card-title">Aktivitas Panen Terbaru</span></div>
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Petani</th>
                  <th>Lahan &amp; Kecamatan</th>
                  <th>Periode</th>
                  <th>Berat Kering</th>
                  <th>Mutu</th>
                </tr>
              </thead>
              <tbody>
                ${
                  data.terbaru.length
                    ? data.terbaru
                        .map(
                          (r) => `
                      <tr>
                        <td>${esc(r.tanggal_panen)}</td>
                        <td>${esc(r.nama_petani)} ${simBadge(r.is_simulasi)}</td>
                        <td>${esc(r.nama_lahan)} (${esc(r.kecamatan)})</td>
                        <td>${esc(r.periode_panen)}</td>
                        <td><strong>${num(r.berat_kering_kg, 0)} Kg</strong></td>
                        <td>${mutuBadge(r.kategori_mutu)}</td>
                      </tr>`
                        )
                        .join("")
                    : `<tr><td colspan="6">Belum ada data panen pada filter ini.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      `;

      MateisCharts.renderProduksiBulanan("chart-bulanan", data.grafik_bulanan);
      MateisCharts.renderProduksiTahunan("chart-tahunan", data.grafik_tahunan);
      MateisCharts.renderDistribusiKualitas("chart-kualitas", data.grafik_kualitas);

      $("#btn-apply-dash").onclick = () => {
        state.dashFilter.tahun = $("#f-dash-tahun").value;
        state.dashFilter.periode_panen = $("#f-dash-periode").value;
        state.dashFilter.kecamatan = $("#f-dash-kec").value;
        loadDashboard();
      };
      $("#btn-reset-dash").onclick = () => {
        state.dashFilter = { tahun: "", periode_panen: "Semua", kecamatan: "Semua" };
        loadDashboard();
      };
    } catch (err) {
      content.innerHTML = `<div class="alert-error">Gagal memuat dashboard: ${esc(err.message)}</div>`;
    }
  }

  // ---------------- 2. DATA PETANI ----------------
  async function loadPetani(q = "", kec = "Semua") {
    setPageHeader("Manajemen Data Petani", "Kelola profil petani tembakau dan kelompok tani Pamekasan");
    const content = $("#main-content");
    content.innerHTML = `<div class="card">Memuat data petani...</div>`;

    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (kec !== "Semua") params.set("kecamatan", kec);
      const rows = await Api.get(`/api/petani?${params.toString()}`);

      content.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div class="filter-bar">
              <div class="filter-group">
                <label>Cari Petani / Kelompok</label>
                <input type="text" id="q-petani" value="${esc(q)}" placeholder="Nama, kode, atau kelompok..." />
              </div>
              <div class="filter-group">
                <label>Kecamatan</label>
                <select id="kec-petani">
                  <option value="Semua">Semua Kecamatan</option>
                  ${KECAMATAN_PAMEKASAN.map(
                    (k) => `<option value="${k}" ${kec === k ? "selected" : ""}>${k}</option>`
                  ).join("")}
                </select>
              </div>
              <button class="btn btn-outline" id="btn-cari-petani">Cari</button>
            </div>
            ${
              canManageMaster()
                ? `<button class="btn btn-primary" id="btn-add-petani">+ Tambah Petani</button>`
                : ""
            }
          </div>

          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Nama Petani</th>
                  <th>NIK</th>
                  <th>Kelompok Tani</th>
                  <th>Kecamatan</th>
                  <th>Luas Lahan</th>
                  <th>No. HP</th>
                  <th>Status</th>
                  ${canManageMaster() ? "<th>Aksi</th>" : ""}
                </tr>
              </thead>
              <tbody>
                ${
                  rows.length
                    ? rows
                        .map(
                          (r) => `
                      <tr>
                        <td><strong>${esc(r.kode_petani)}</strong></td>
                        <td>${esc(r.nama_petani)} ${simBadge(r.is_simulasi)}</td>
                        <td>${esc(r.nik)}</td>
                        <td>${esc(r.kelompok_tani)}</td>
                        <td>${esc(r.kecamatan)}</td>
                        <td>${num(r.total_lahan_ha, 2)} Ha</td>
                        <td>${esc(r.no_hp)}</td>
                        <td>${
                          r.status_aktif
                            ? `<span class="badge badge-aktif">Aktif</span>`
                            : `<span class="badge badge-nonaktif">Nonaktif</span>`
                        }</td>
                        ${
                          canManageMaster()
                            ? `<td class="actions-cell">
                                <button class="btn btn-outline btn-sm btn-edit-petani" data-id="${r.id_petani}">Ubah</button>
                                ${
                                  isAdmin()
                                    ? `<button class="btn btn-danger-outline btn-sm btn-del-petani" data-id="${r.id_petani}">Hapus</button>`
                                    : ""
                                }
                              </td>`
                            : ""
                        }
                      </tr>`
                        )
                        .join("")
                    : `<tr><td colspan="9">Tidak ada data petani.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      `;

      $("#btn-cari-petani").onclick = () =>
        loadPetani($("#q-petani").value.trim(), $("#kec-petani").value);

      if (canManageMaster()) {
        $("#btn-add-petani").onclick = () => openPetaniModal(null);
        $$(".btn-edit-petani").forEach((btn) => {
          btn.onclick = () => {
            const row = rows.find((x) => x.id_petani === Number(btn.dataset.id));
            openPetaniModal(row);
          };
        });
      }
      if (isAdmin()) {
        $$(".btn-del-petani").forEach((btn) => {
          btn.onclick = async () => {
            if (!confirm("Yakin ingin menghapus data petani ini? Lahan dan produksi terkait juga akan terhapus."))
              return;
            try {
              await Api.del(`/api/petani/${btn.dataset.id}`);
              toast("Data petani berhasil dihapus.");
              loadPetani($("#q-petani").value.trim(), $("#kec-petani").value);
            } catch (err) {
              toast(err.message, "error");
            }
          };
        });
      }
    } catch (err) {
      content.innerHTML = `<div class="alert-error">${esc(err.message)}</div>`;
    }
  }

  function openPetaniModal(row) {
    const isEdit = Boolean(row);
    openModal(
      isEdit ? "Ubah Data Petani" : "Tambah Data Petani",
      `
      <form id="form-petani" class="form-stack">
        <div class="form-grid">
          <div class="form-group">
            <label>Kode Petani *</label>
            <input type="text" id="p-kode" value="${esc(row?.kode_petani || "")}" placeholder="Misal: PTN-007" required />
          </div>
          <div class="form-group">
            <label>Nama Lengkap *</label>
            <input type="text" id="p-nama" value="${esc(row?.nama_petani || "")}" required />
          </div>
          <div class="form-group">
            <label>NIK (16 Digit Angka) *</label>
            <input type="text" id="p-nik" maxlength="16" value="${esc(row?.nik || "")}" required />
          </div>
          <div class="form-group">
            <label>No. HP *</label>
            <input type="text" id="p-hp" value="${esc(row?.no_hp || "")}" required />
          </div>
          <div class="form-group">
            <label>Kecamatan *</label>
            <select id="p-kec" required>
              ${KECAMATAN_PAMEKASAN.map(
                (k) => `<option value="${k}" ${row?.kecamatan === k ? "selected" : ""}>${k}</option>`
              ).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Kelompok Tani *</label>
            <input type="text" id="p-kelompok" value="${esc(row?.kelompok_tani || "")}" required />
          </div>
          <div class="form-group full">
            <label>Alamat Lengkap *</label>
            <input type="text" id="p-alamat" value="${esc(row?.alamat || "")}" required />
          </div>
          <div class="form-group">
            <label>Status Keanggotaan</label>
            <select id="p-aktif">
              <option value="1" ${row?.status_aktif !== 0 ? "selected" : ""}>Aktif</option>
              <option value="0" ${row?.status_aktif === 0 ? "selected" : ""}>Nonaktif</option>
            </select>
          </div>
        </div>
        <div id="form-petani-err" class="alert-error hidden"></div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" id="btn-cancel-modal">Batal</button>
          <button type="submit" class="btn btn-primary">${isEdit ? "Simpan Perubahan" : "Simpan Petani"}</button>
        </div>
      </form>
      `
    );

    $("#btn-cancel-modal").onclick = closeModal;
    $("#form-petani").onsubmit = async (e) => {
      e.preventDefault();
      const errBox = $("#form-petani-err");
      errBox.classList.add("hidden");
      const payload = {
        kode_petani: $("#p-kode").value.trim(),
        nama_petani: $("#p-nama").value.trim(),
        nik: $("#p-nik").value.trim(),
        no_hp: $("#p-hp").value.trim(),
        kecamatan: $("#p-kec").value,
        kelompok_tani: $("#p-kelompok").value.trim(),
        alamat: $("#p-alamat").value.trim(),
        status_aktif: $("#p-aktif").value === "1",
      };
      try {
        if (isEdit) {
          await Api.put(`/api/petani/${row.id_petani}`, payload);
          toast("Data petani berhasil diperbarui.");
        } else {
          await Api.post("/api/petani", payload);
          toast("Data petani berhasil ditambahkan.");
        }
        closeModal();
        loadPetani();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove("hidden");
      }
    };
  }

  // ---------------- 3. DATA LAHAN ----------------
  async function loadLahan(q = "") {
    setPageHeader("Manajemen Data Lahan", "Data areal lahan tembakau, lokasi, luas (Ha), dan varietas");
    const content = $("#main-content");
    content.innerHTML = `<div class="card">Memuat data lahan...</div>`;

    try {
      const params = q ? `?q=${encodeURIComponent(q)}` : "";
      const [rows, petaniList] = await Promise.all([
        Api.get(`/api/lahan${params}`),
        Api.get("/api/petani"),
      ]);

      content.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div class="filter-bar">
              <div class="filter-group">
                <label>Cari Lahan / Varietas / Petani</label>
                <input type="text" id="q-lahan" value="${esc(q)}" placeholder="Kode, nama lahan, varietas..." />
              </div>
              <button class="btn btn-outline" id="btn-cari-lahan">Cari</button>
            </div>
            ${
              canManageMaster()
                ? `<button class="btn btn-primary" id="btn-add-lahan">+ Tambah Lahan</button>`
                : ""
            }
          </div>

          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Nama Lahan</th>
                  <th>Petani Pemilik</th>
                  <th>Lokasi (Desa, Kec.)</th>
                  <th>Luas (Ha)</th>
                  <th>Varietas</th>
                  <th>Jenis Lahan</th>
                  ${canManageMaster() ? "<th>Aksi</th>" : ""}
                </tr>
              </thead>
              <tbody>
                ${
                  rows.length
                    ? rows
                        .map(
                          (r) => `
                      <tr>
                        <td><strong>${esc(r.kode_lahan)}</strong></td>
                        <td>${esc(r.nama_lahan)} ${simBadge(r.is_simulasi)}</td>
                        <td>${esc(r.nama_petani)}</td>
                        <td>${esc(r.lokasi_desa)}, ${esc(r.kecamatan)}</td>
                        <td><strong>${num(r.luas_hektare, 2)} Ha</strong></td>
                        <td>${esc(r.varietas)}</td>
                        <td>${esc(r.jenis_lahan)}</td>
                        ${
                          canManageMaster()
                            ? `<td class="actions-cell">
                                <button class="btn btn-outline btn-sm btn-edit-lahan" data-id="${r.id_lahan}">Ubah</button>
                                ${
                                  isAdmin()
                                    ? `<button class="btn btn-danger-outline btn-sm btn-del-lahan" data-id="${r.id_lahan}">Hapus</button>`
                                    : ""
                                }
                              </td>`
                            : ""
                        }
                      </tr>`
                        )
                        .join("")
                    : `<tr><td colspan="8">Belum ada data lahan.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      `;

      $("#btn-cari-lahan").onclick = () => loadLahan($("#q-lahan").value.trim());

      if (canManageMaster()) {
        $("#btn-add-lahan").onclick = () => openLahanModal(null, petaniList);
        $$(".btn-edit-lahan").forEach((btn) => {
          btn.onclick = () => {
            const row = rows.find((x) => x.id_lahan === Number(btn.dataset.id));
            openLahanModal(row, petaniList);
          };
        });
      }
      if (isAdmin()) {
        $$(".btn-del-lahan").forEach((btn) => {
          btn.onclick = async () => {
            if (!confirm("Yakin ingin menghapus data lahan ini?")) return;
            try {
              await Api.del(`/api/lahan/${btn.dataset.id}`);
              toast("Data lahan berhasil dihapus.");
              loadLahan($("#q-lahan").value.trim());
            } catch (err) {
              toast(err.message, "error");
            }
          };
        });
      }
    } catch (err) {
      content.innerHTML = `<div class="alert-error">${esc(err.message)}</div>`;
    }
  }

  function openLahanModal(row, petaniList) {
    const isEdit = Boolean(row);
    openModal(
      isEdit ? "Ubah Data Lahan" : "Tambah Data Lahan",
      `
      <form id="form-lahan" class="form-stack">
        <div class="form-grid">
          <div class="form-group">
            <label>Kode Lahan *</label>
            <input type="text" id="l-kode" value="${esc(row?.kode_lahan || "")}" placeholder="Misal: LHN-008" required />
          </div>
          <div class="form-group">
            <label>Petani Pemilik *</label>
            <select id="l-petani" required>
              ${petaniList
                .map(
                  (p) =>
                    `<option value="${p.id_petani}" ${
                      row?.id_petani === p.id_petani ? "selected" : ""
                    }>${esc(p.kode_petani)} - ${esc(p.nama_petani)}</option>`
                )
                .join("")}
            </select>
          </div>
          <div class="form-group full">
            <label>Nama Lahan *</label>
            <input type="text" id="l-nama" value="${esc(row?.nama_lahan || "")}" required />
          </div>
          <div class="form-group">
            <label>Lokasi Desa *</label>
            <input type="text" id="l-desa" value="${esc(row?.lokasi_desa || "")}" required />
          </div>
          <div class="form-group">
            <label>Kecamatan *</label>
            <select id="l-kec" required>
              ${KECAMATAN_PAMEKASAN.map(
                (k) => `<option value="${k}" ${row?.kecamatan === k ? "selected" : ""}>${k}</option>`
              ).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Luas Lahan (Hektare) *</label>
            <input type="number" step="0.01" min="0.01" id="l-luas" value="${row?.luas_hektare || ""}" required />
          </div>
          <div class="form-group">
            <label>Varietas Tembakau *</label>
            <select id="l-varietas" required>
              ${VARIETAS_MADURA.map(
                (v) => `<option value="${v}" ${row?.varietas === v ? "selected" : ""}>${v}</option>`
              ).join("")}
            </select>
          </div>
          <div class="form-group full">
            <label>Jenis Lahan *</label>
            <select id="l-jenis" required>
              ${["Tegal", "Sawah Tadah Hujan", "Perbukitan"]
                .map(
                  (j) => `<option value="${j}" ${row?.jenis_lahan === j ? "selected" : ""}>${j}</option>`
                )
                .join("")}
            </select>
          </div>
        </div>
        <div id="form-lahan-err" class="alert-error hidden"></div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" id="btn-cancel-modal">Batal</button>
          <button type="submit" class="btn btn-primary">${isEdit ? "Simpan Perubahan" : "Simpan Lahan"}</button>
        </div>
      </form>
      `
    );

    $("#btn-cancel-modal").onclick = closeModal;
    $("#form-lahan").onsubmit = async (e) => {
      e.preventDefault();
      const errBox = $("#form-lahan-err");
      errBox.classList.add("hidden");
      const payload = {
        kode_lahan: $("#l-kode").value.trim(),
        id_petani: Number($("#l-petani").value),
        nama_lahan: $("#l-nama").value.trim(),
        lokasi_desa: $("#l-desa").value.trim(),
        kecamatan: $("#l-kec").value,
        luas_hektare: Number($("#l-luas").value),
        varietas: $("#l-varietas").value,
        jenis_lahan: $("#l-jenis").value,
      };
      try {
        if (isEdit) {
          await Api.put(`/api/lahan/${row.id_lahan}`, payload);
          toast("Data lahan berhasil diperbarui.");
        } else {
          await Api.post("/api/lahan", payload);
          toast("Data lahan berhasil ditambahkan.");
        }
        closeModal();
        loadLahan();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove("hidden");
      }
    };
  }

  // ---------------- 4. DATA PRODUKSI ----------------
  async function loadProduksi(tahun = "", periode = "Semua") {
    setPageHeader("Manajemen Data Produksi", "Pencatatan hasil panen tembakau berdasarkan tanggal dan periode panen");
    const content = $("#main-content");
    content.innerHTML = `<div class="card">Memuat data produksi...</div>`;

    try {
      const params = new URLSearchParams();
      if (tahun) params.set("tahun", tahun);
      if (periode !== "Semua") params.set("periode_panen", periode);

      const [rows, lahanList] = await Promise.all([
        Api.get(`/api/produksi?${params.toString()}`),
        Api.get("/api/lahan"),
      ]);

      content.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div class="filter-bar">
              <div class="filter-group">
                <label>Tahun Panen</label>
                <input type="number" id="f-prod-tahun" value="${esc(tahun)}" placeholder="Semua tahun" min="2000" max="2100" />
              </div>
              <div class="filter-group">
                <label>Periode Panen</label>
                <select id="f-prod-periode">
                  ${["Semua", "Panen Awal", "Panen Tengah", "Panen Akhir"]
                    .map(
                      (p) =>
                        `<option value="${p}" ${periode === p ? "selected" : ""}>${
                          p === "Semua" ? "Semua Periode" : p
                        }</option>`
                    )
                    .join("")}
                </select>
              </div>
              <button class="btn btn-outline" id="btn-filter-prod">Filter</button>
            </div>
            ${
              lahanList.length
                ? `<button class="btn btn-primary" id="btn-add-prod">+ Catat Produksi</button>`
                : ""
            }
          </div>

          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Tanggal Panen</th>
                  <th>Periode</th>
                  <th>Petani</th>
                  <th>Lahan &amp; Varietas</th>
                  <th>Berat Basah (Kg)</th>
                  <th>Berat Kering (Kg)</th>
                  <th>Catatan</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${
                  rows.length
                    ? rows
                        .map(
                          (r) => `
                      <tr>
                        <td>${esc(r.tanggal_panen)}</td>
                        <td>${esc(r.periode_panen)}</td>
                        <td>${esc(r.nama_petani)} ${simBadge(r.is_simulasi)}</td>
                        <td>${esc(r.nama_lahan)} (${esc(r.varietas)})</td>
                        <td>${num(r.berat_basah_kg, 0)}</td>
                        <td><strong>${num(r.berat_kering_kg, 0)}</strong></td>
                        <td>${esc(r.catatan || "-")}</td>
                        <td class="actions-cell">
                          <button class="btn btn-outline btn-sm btn-edit-prod" data-id="${r.id_produksi}">Ubah</button>
                          ${
                            canManageMaster()
                              ? `<button class="btn btn-danger-outline btn-sm btn-del-prod" data-id="${r.id_produksi}">Hapus</button>`
                              : ""
                          }
                        </td>
                      </tr>`
                        )
                        .join("")
                    : `<tr><td colspan="8">Belum ada data produksi.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      `;

      $("#btn-filter-prod").onclick = () =>
        loadProduksi($("#f-prod-tahun").value.trim(), $("#f-prod-periode").value);

      if ($("#btn-add-prod")) {
        $("#btn-add-prod").onclick = () => openProduksiModal(null, lahanList);
      }
      $$(".btn-edit-prod").forEach((btn) => {
        btn.onclick = () => {
          const row = rows.find((x) => x.id_produksi === Number(btn.dataset.id));
          openProduksiModal(row, lahanList);
        };
      });
      if (canManageMaster()) {
        $$(".btn-del-prod").forEach((btn) => {
          btn.onclick = async () => {
            if (!confirm("Yakin ingin menghapus data produksi ini?")) return;
            try {
              await Api.del(`/api/produksi/${btn.dataset.id}`);
              toast("Data produksi berhasil dihapus.");
              loadProduksi($("#f-prod-tahun").value.trim(), $("#f-prod-periode").value);
            } catch (err) {
              toast(err.message, "error");
            }
          };
        });
      }
    } catch (err) {
      content.innerHTML = `<div class="alert-error">${esc(err.message)}</div>`;
    }
  }

  function openProduksiModal(row, lahanList) {
    const isEdit = Boolean(row);
    const today = new Date().toISOString().slice(0, 10);
    openModal(
      isEdit ? "Ubah Data Produksi" : "Catat Data Produksi Panen",
      `
      <form id="form-produksi" class="form-stack">
        <div class="form-grid">
          <div class="form-group full">
            <label>Pilih Lahan *</label>
            <select id="pr-lahan" required>
              ${lahanList
                .map(
                  (l) =>
                    `<option value="${l.id_lahan}" ${
                      row?.id_lahan === l.id_lahan ? "selected" : ""
                    }>${esc(l.kode_lahan)} - ${esc(l.nama_lahan)} (${esc(l.nama_petani)})</option>`
                )
                .join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Tanggal Panen *</label>
            <input type="date" id="pr-tgl" value="${esc(row?.tanggal_panen || today)}" required />
          </div>
          <div class="form-group">
            <label>Periode Panen *</label>
            <select id="pr-periode" required>
              ${["Panen Awal", "Panen Tengah", "Panen Akhir"]
                .map(
                  (p) =>
                    `<option value="${p}" ${row?.periode_panen === p ? "selected" : ""}>${p}</option>`
                )
                .join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Berat Basah (Kg) *</label>
            <input type="number" step="0.1" min="1" id="pr-basah" value="${row?.berat_basah_kg || ""}" required />
          </div>
          <div class="form-group">
            <label>Berat Kering / Rajangan (Kg) *</label>
            <input type="number" step="0.1" min="1" id="pr-kering" value="${row?.berat_kering_kg || ""}" required />
          </div>
          <div class="form-group full">
            <label>Catatan Panen</label>
            <input type="text" id="pr-catatan" value="${esc(row?.catatan || "")}" placeholder="Opsional..." />
          </div>
        </div>
        <div id="form-prod-err" class="alert-error hidden"></div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" id="btn-cancel-modal">Batal</button>
          <button type="submit" class="btn btn-primary">${isEdit ? "Simpan Perubahan" : "Simpan Produksi"}</button>
        </div>
      </form>
      `
    );

    $("#btn-cancel-modal").onclick = closeModal;
    $("#form-produksi").onsubmit = async (e) => {
      e.preventDefault();
      const errBox = $("#form-prod-err");
      errBox.classList.add("hidden");
      const payload = {
        id_lahan: Number($("#pr-lahan").value),
        tanggal_panen: $("#pr-tgl").value,
        periode_panen: $("#pr-periode").value,
        berat_basah_kg: Number($("#pr-basah").value),
        berat_kering_kg: Number($("#pr-kering").value),
        catatan: $("#pr-catatan").value.trim(),
      };
      try {
        if (isEdit) {
          await Api.put(`/api/produksi/${row.id_produksi}`, payload);
          toast("Data produksi berhasil diperbarui.");
        } else {
          await Api.post("/api/produksi", payload);
          toast("Data produksi berhasil dicatat.");
        }
        closeModal();
        loadProduksi();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove("hidden");
      }
    };
  }

  // ---------------- 5. KUALITAS TEMBAKAU ----------------
  async function loadKualitas(mutu = "Semua") {
    setPageHeader(
      "Manajemen Kualitas Tembakau",
      "Penilaian mutu daun tembakau berdasarkan kategori mutu, warna, kondisi daun, dan kadar air"
    );
    const content = $("#main-content");
    content.innerHTML = `<div class="card">Memuat data kualitas...</div>`;

    try {
      const params = mutu !== "Semua" ? `?kategori_mutu=${encodeURIComponent(mutu)}` : "";
      const [rows, produksiList] = await Promise.all([
        Api.get(`/api/kualitas${params}`),
        Api.get("/api/produksi"),
      ]);

      content.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div class="filter-bar">
              <div class="filter-group">
                <label>Kategori Mutu</label>
                <select id="f-kual-mutu">
                  ${["Semua", "Mutu A", "Mutu B", "Mutu C"]
                    .map(
                      (m) =>
                        `<option value="${m}" ${mutu === m ? "selected" : ""}>${
                          m === "Semua" ? "Semua Mutu" : m
                        }</option>`
                    )
                    .join("")}
                </select>
              </div>
              <button class="btn btn-outline" id="btn-filter-kual">Filter</button>
            </div>
            ${
              canManageMaster() && produksiList.length
                ? `<button class="btn btn-primary" id="btn-add-kual">+ Uji Kualitas</button>`
                : ""
            }
          </div>

          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Tanggal Uji</th>
                  <th>Petani &amp; Lahan</th>
                  <th>Tgl Panen</th>
                  <th>Kategori Mutu</th>
                  <th>Warna Daun</th>
                  <th>Kondisi Daun</th>
                  <th>Kadar Air</th>
                  <th>Catatan</th>
                  ${canManageMaster() ? "<th>Aksi</th>" : ""}
                </tr>
              </thead>
              <tbody>
                ${
                  rows.length
                    ? rows
                        .map(
                          (r) => `
                      <tr>
                        <td>${esc(r.tanggal_uji)}</td>
                        <td>${esc(r.nama_petani)} — ${esc(r.nama_lahan)} ${simBadge(r.is_simulasi)}</td>
                        <td>${esc(r.tanggal_panen)}</td>
                        <td>${mutuBadge(r.kategori_mutu)}</td>
                        <td>${esc(r.warna_daun)}</td>
                        <td>${esc(r.kondisi_daun)}</td>
                        <td><strong>${num(r.kadar_air, 1)}%</strong></td>
                        <td>${esc(r.catatan_mutu || "-")}</td>
                        ${
                          canManageMaster()
                            ? `<td class="actions-cell">
                                <button class="btn btn-outline btn-sm btn-edit-kual" data-id="${r.id_kualitas}">Ubah</button>
                                <button class="btn btn-danger-outline btn-sm btn-del-kual" data-id="${r.id_kualitas}">Hapus</button>
                              </td>`
                            : ""
                        }
                      </tr>`
                        )
                        .join("")
                    : `<tr><td colspan="9">Belum ada data uji kualitas.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      `;

      $("#btn-filter-kual").onclick = () => loadKualitas($("#f-kual-mutu").value);

      if (canManageMaster()) {
        if ($("#btn-add-kual")) {
          $("#btn-add-kual").onclick = () => openKualitasModal(null, produksiList);
        }
        $$(".btn-edit-kual").forEach((btn) => {
          btn.onclick = () => {
            const row = rows.find((x) => x.id_kualitas === Number(btn.dataset.id));
            openKualitasModal(row, produksiList);
          };
        });
        $$(".btn-del-kual").forEach((btn) => {
          btn.onclick = async () => {
            if (!confirm("Yakin ingin menghapus data uji kualitas ini?")) return;
            try {
              await Api.del(`/api/kualitas/${btn.dataset.id}`);
              toast("Data kualitas berhasil dihapus.");
              loadKualitas($("#f-kual-mutu").value);
            } catch (err) {
              toast(err.message, "error");
            }
          };
        });
      }
    } catch (err) {
      content.innerHTML = `<div class="alert-error">${esc(err.message)}</div>`;
    }
  }

  function openKualitasModal(row, produksiList) {
    const isEdit = Boolean(row);
    const today = new Date().toISOString().slice(0, 10);
    openModal(
      isEdit ? "Ubah Data Kualitas Tembakau" : "Tambah Uji Kualitas Tembakau",
      `
      <form id="form-kualitas" class="form-stack">
        <div class="form-grid">
          <div class="form-group full">
            <label>Data Produksi Panen *</label>
            <select id="k-prod" required>
              ${produksiList
                .map(
                  (p) =>
                    `<option value="${p.id_produksi}" ${
                      row?.id_produksi === p.id_produksi ? "selected" : ""
                    }>${esc(p.tanggal_panen)} | ${esc(p.nama_petani)} - ${esc(p.nama_lahan)} (${num(p.berat_kering_kg)} Kg)</option>`
                )
                .join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Kategori Mutu *</label>
            <select id="k-mutu" required>
              ${["Mutu A", "Mutu B", "Mutu C"]
                .map(
                  (m) =>
                    `<option value="${m}" ${row?.kategori_mutu === m ? "selected" : ""}>${m}</option>`
                )
                .join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Warna Daun *</label>
            <select id="k-warna" required>
              ${["Kuning Keemasan", "Cokelat Terang", "Cokelat Tua", "Kehijauan"]
                .map(
                  (w) =>
                    `<option value="${w}" ${row?.warna_daun === w ? "selected" : ""}>${w}</option>`
                )
                .join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Kondisi Daun *</label>
            <select id="k-kondisi" required>
              ${["Utuh & Elastis", "Cukup Baik", "Sobek/Bercak"]
                .map(
                  (c) =>
                    `<option value="${c}" ${row?.kondisi_daun === c ? "selected" : ""}>${c}</option>`
                )
                .join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Kadar Air (%) *</label>
            <input type="number" step="0.1" min="0" max="100" id="k-air" value="${row?.kadar_air ?? ""}" required />
          </div>
          <div class="form-group">
            <label>Tanggal Uji *</label>
            <input type="date" id="k-tgl" value="${esc(row?.tanggal_uji || today)}" required />
          </div>
          <div class="form-group full">
            <label>Catatan Inspeksi Mutu</label>
            <input type="text" id="k-catatan" value="${esc(row?.catatan_mutu || "")}" />
          </div>
        </div>
        <div id="form-kual-err" class="alert-error hidden"></div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" id="btn-cancel-modal">Batal</button>
          <button type="submit" class="btn btn-primary">${isEdit ? "Simpan Perubahan" : "Simpan Uji Kualitas"}</button>
        </div>
      </form>
      `
    );

    $("#btn-cancel-modal").onclick = closeModal;
    $("#form-kualitas").onsubmit = async (e) => {
      e.preventDefault();
      const errBox = $("#form-kual-err");
      errBox.classList.add("hidden");
      const payload = {
        id_produksi: Number($("#k-prod").value),
        kategori_mutu: $("#k-mutu").value,
        warna_daun: $("#k-warna").value,
        kondisi_daun: $("#k-kondisi").value,
        kadar_air: Number($("#k-air").value),
        tanggal_uji: $("#k-tgl").value,
        catatan_mutu: $("#k-catatan").value.trim(),
      };
      try {
        if (isEdit) {
          await Api.put(`/api/kualitas/${row.id_kualitas}`, payload);
          toast("Data kualitas berhasil diperbarui.");
        } else {
          await Api.post("/api/kualitas", payload);
          toast("Data kualitas berhasil ditambahkan.");
        }
        closeModal();
        loadKualitas();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove("hidden");
      }
    };
  }

  // ---------------- 6. ANALISIS PERBANDINGAN ----------------
  async function loadAnalisis() {
    setPageHeader(
      "Analisis Perbandingan Produksi",
      "Perbandingan produktivitas antarpetani dan perkembangan antarperiode panen"
    );
    const content = $("#main-content");
    content.innerHTML = `<div class="card">Memuat analisis perbandingan...</div>`;

    try {
      const q = state.analisisTahun ? `?tahun=${state.analisisTahun}` : "";
      const [data, dash] = await Promise.all([
        Api.get(`/api/analisis/perbandingan${q}`),
        Api.get("/api/dashboard"),
      ]);

      content.innerHTML = `
        <div class="card">
          <div class="filter-bar">
            <div class="filter-group">
              <label>Filter Tahun Analisis</label>
              <select id="f-an-tahun">
                <option value="">Semua Tahun</option>
                ${dash.filter_options.tahun_list
                  .map(
                    (t) =>
                      `<option value="${t}" ${
                        String(state.analisisTahun) === String(t) ? "selected" : ""
                      }>${t}</option>`
                  )
                  .join("")}
              </select>
            </div>
            <button class="btn btn-primary" id="btn-apply-an">Perbarui Analisis</button>
          </div>
        </div>

        <div class="charts-grid">
          <div class="card">
            <div class="card-header"><span class="card-title">Perbandingan Produksi &amp; Produktivitas Antarpetani</span></div>
            <div class="chart-box"><canvas id="chart-comp-petani"></canvas></div>
          </div>
          <div class="card">
            <div class="card-header"><span class="card-title">Perbandingan Produksi Antarperiode Panen</span></div>
            <div class="chart-box"><canvas id="chart-comp-periode"></canvas></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><span class="card-title">Peringkat Produktivitas Antarpetani</span></div>
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Peringkat</th>
                  <th>Petani</th>
                  <th>Kecamatan</th>
                  <th>Luas Lahan</th>
                  <th>Total Kering</th>
                  <th>Produktivitas</th>
                  <th>Mutu A</th>
                </tr>
              </thead>
              <tbody>
                ${data.antar_petani
                  .map(
                    (r, i) => `
                  <tr>
                    <td><strong>#${i + 1}</strong></td>
                    <td>${esc(r.nama_petani)} ${simBadge(r.is_simulasi)}</td>
                    <td>${esc(r.kecamatan)}</td>
                    <td>${num(r.total_lahan_ha, 2)} Ha</td>
                    <td><strong>${num(r.total_kering_kg, 0)} Kg</strong></td>
                    <td>${num(r.produktivitas_kg_ha, 2)} Kg/Ha</td>
                    <td>${num(r.persen_mutu_a, 1)}%</td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><span class="card-title">Perbandingan Antar Tahun Panen</span></div>
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Tahun</th>
                  <th>Jumlah Panen</th>
                  <th>Total Produksi Kering</th>
                  <th>Pertumbuhan vs Tahun Sebelumnya</th>
                  <th>Persentase Mutu A</th>
                </tr>
              </thead>
              <tbody>
                ${data.antar_tahun
                  .map(
                    (r) => `
                  <tr>
                    <td><strong>${r.tahun_panen}</strong></td>
                    <td>${num(r.jumlah_panen)}</td>
                    <td><strong>${num(r.total_kering_kg, 0)} Kg</strong></td>
                    <td>${
                      r.pertumbuhan_persen === null
                        ? "-"
                        : `<span class="badge ${
                            r.pertumbuhan_persen >= 0 ? "badge-mutu-a" : "badge-mutu-c"
                          }">${r.pertumbuhan_persen >= 0 ? "+" : ""}${num(r.pertumbuhan_persen, 1)}%</span>`
                    }</td>
                    <td>${num(r.persen_mutu_a, 1)}%</td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;

      MateisCharts.renderPerbandinganPetani("chart-comp-petani", data.antar_petani);
      MateisCharts.renderPerbandinganPeriode("chart-comp-periode", data.antar_periode_panen);

      $("#btn-apply-an").onclick = () => {
        state.analisisTahun = $("#f-an-tahun").value;
        loadAnalisis();
      };
    } catch (err) {
      content.innerHTML = `<div class="alert-error">${esc(err.message)}</div>`;
    }
  }

  // ---------------- 7. LAPORAN & EKSPOR PDF ----------------
  async function loadLaporan() {
    setPageHeader(
      "Laporan Produksi & Kualitas",
      "Buat laporan eksekutif dari database, cetak langsung, atau ekspor ke file PDF"
    );
    const content = $("#main-content");
    content.innerHTML = `<div class="card">Memuat modul laporan...</div>`;

    try {
      const [laporanList, dash] = await Promise.all([
        Api.get("/api/laporan"),
        Api.get("/api/dashboard"),
      ]);

      content.innerHTML = `
        <div class="card no-print">
          <div class="card-header"><span class="card-title">Buat Laporan Baru</span></div>
          <form id="form-laporan" class="filter-bar">
            <div class="filter-group" style="flex: 2; min-width: 220px;">
              <label>Judul Laporan *</label>
              <input type="text" id="lp-judul" placeholder="Misal: Laporan Panen Tembakau 2026" required />
            </div>
            <div class="filter-group">
              <label>Jenis Laporan</label>
              <select id="lp-jenis">
                <option value="Eksekutif Terpadu">Eksekutif Terpadu</option>
                <option value="Produksi">Produksi</option>
                <option value="Kualitas">Kualitas</option>
              </select>
            </div>
            <div class="filter-group">
              <label>Tahun</label>
              <select id="lp-tahun">
                <option value="">Semua Tahun</option>
                ${dash.filter_options.tahun_list
                  .map((t) => `<option value="${t}">${t}</option>`)
                  .join("")}
              </select>
            </div>
            <div class="filter-group">
              <label>Periode Panen</label>
              <select id="lp-periode">
                <option value="Semua Periode">Semua Periode</option>
                <option value="Panen Awal">Panen Awal</option>
                <option value="Panen Tengah">Panen Tengah</option>
                <option value="Panen Akhir">Panen Akhir</option>
              </select>
            </div>
            <button type="submit" class="btn btn-primary">Simpan &amp; Pratinjau</button>
          </form>
        </div>

        <div class="card no-print">
          <div class="card-header"><span class="card-title">Riwayat Laporan Tersimpan</span></div>
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Judul Laporan</th>
                  <th>Jenis</th>
                  <th>Periode / Tahun</th>
                  <th>Total Produksi</th>
                  <th>Mutu A</th>
                  <th>Pembuat</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${
                  laporanList.length
                    ? laporanList
                        .map(
                          (r) => `
                      <tr>
                        <td><strong>${esc(r.kode_laporan)}</strong></td>
                        <td>${esc(r.judul_laporan)} ${simBadge(r.is_simulasi)}</td>
                        <td>${esc(r.jenis_laporan)}</td>
                        <td>${esc(r.periode_filter)} (${r.tahun_filter || "Semua"})</td>
                        <td>${num(r.total_produksi_kg, 0)} Kg</td>
                        <td>${num(r.persen_mutu_a, 1)}%</td>
                        <td>${esc(r.pembuat)}</td>
                        <td class="actions-cell">
                          <button class="btn btn-outline btn-sm btn-view-lap" data-id="${r.id_laporan}">Pratinjau / PDF</button>
                          ${
                            canManageMaster()
                              ? `<button class="btn btn-danger-outline btn-sm btn-del-lap" data-id="${r.id_laporan}">Hapus</button>`
                              : ""
                          }
                        </td>
                      </tr>`
                        )
                        .join("")
                    : `<tr><td colspan="8">Belum ada laporan tersimpan.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>

        <div id="report-preview-container"></div>
      `;

      $("#form-laporan").onsubmit = async (e) => {
        e.preventDefault();
        try {
          const res = await Api.post("/api/laporan", {
            judul_laporan: $("#lp-judul").value.trim(),
            jenis_laporan: $("#lp-jenis").value,
            periode_filter: $("#lp-periode").value,
            tahun_filter: $("#lp-tahun").value ? Number($("#lp-tahun").value) : null,
          });
          toast("Laporan berhasil dibuat.");
          await loadLaporan();
          openReportPreview(res.id_laporan);
        } catch (err) {
          toast(err.message, "error");
        }
      };

      $$(".btn-view-lap").forEach((btn) => {
        btn.onclick = () => openReportPreview(Number(btn.dataset.id));
      });

      if (canManageMaster()) {
        $$(".btn-del-lap").forEach((btn) => {
          btn.onclick = async () => {
            if (!confirm("Hapus riwayat laporan ini?")) return;
            try {
              await Api.del(`/api/laporan/${btn.dataset.id}`);
              toast("Laporan dihapus.");
              loadLaporan();
            } catch (err) {
              toast(err.message, "error");
            }
          };
        });
      }

      if (laporanList.length > 0) {
        openReportPreview(laporanList[0].id_laporan);
      }
    } catch (err) {
      content.innerHTML = `<div class="alert-error">${esc(err.message)}</div>`;
    }
  }

  async function openReportPreview(idLaporan) {
    const container = $("#report-preview-container");
    if (!container) return;
    container.innerHTML = `<div class="card">Menyiapkan pratinjau laporan...</div>`;
    try {
      const detail = await Api.get(`/api/laporan/${idLaporan}/detail`);
      state.activeReportDetail = detail;
      const lap = detail.laporan;

      container.innerHTML = `
        <div class="report-sheet">
          <div class="report-letterhead">
            <div>
              <h3 style="color: var(--primary); font-size: 18px;">MATEIS — Kabupaten Pamekasan</h3>
              <p style="font-weight: 700; font-size: 15px; margin-top: 4px;">${esc(lap.judul_laporan)}</p>
              <p style="font-size: 12px; color: var(--text-muted);">
                Kode: ${esc(lap.kode_laporan)} | Jenis: ${esc(lap.jenis_laporan)} | Periode: ${esc(lap.periode_filter)} | Tahun: ${lap.tahun_filter || "Semua"}
              </p>
            </div>
            <div class="actions-cell no-print">
              <button class="btn btn-outline" id="btn-print-lap">Cetak Laporan</button>
              <button class="btn btn-gold" id="btn-pdf-lap">Ekspor PDF</button>
            </div>
          </div>

          <div class="kpi-grid" style="margin-bottom: 18px;">
            <div class="kpi-card"><span class="kpi-label">Total Petani</span><span class="kpi-value">${num(lap.total_petani)}</span></div>
            <div class="kpi-card"><span class="kpi-label">Luas Lahan</span><span class="kpi-value">${num(lap.total_lahan_ha, 2)} Ha</span></div>
            <div class="kpi-card gold"><span class="kpi-label">Total Produksi</span><span class="kpi-value">${num(lap.total_produksi_kg, 0)} Kg</span></div>
            <div class="kpi-card"><span class="kpi-label">Produktivitas</span><span class="kpi-value">${num(lap.produktivitas_kg_ha, 2)} Kg/Ha</span></div>
            <div class="kpi-card gold"><span class="kpi-label">Mutu A</span><span class="kpi-value">${num(lap.persen_mutu_a, 1)}%</span></div>
          </div>

          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Periode</th>
                  <th>Petani</th>
                  <th>Lahan (Kecamatan)</th>
                  <th>Varietas</th>
                  <th>Basah (Kg)</th>
                  <th>Kering (Kg)</th>
                  <th>Mutu</th>
                  <th>Kadar Air</th>
                </tr>
              </thead>
              <tbody>
                ${
                  detail.rows.length
                    ? detail.rows
                        .map(
                          (r) => `
                      <tr>
                        <td>${esc(r.tanggal_panen)}</td>
                        <td>${esc(r.periode_panen)}</td>
                        <td>${esc(r.nama_petani)}</td>
                        <td>${esc(r.nama_lahan)} (${esc(r.kecamatan)})</td>
                        <td>${esc(r.varietas)}</td>
                        <td>${num(r.berat_basah_kg, 0)}</td>
                        <td><strong>${num(r.berat_kering_kg, 0)}</strong></td>
                        <td>${mutuBadge(r.kategori_mutu)}</td>
                        <td>${r.kadar_air !== null ? `${num(r.kadar_air, 1)}%` : "-"}</td>
                      </tr>`
                        )
                        .join("")
                    : `<tr><td colspan="9">Tidak ada rincian data untuk periode laporan ini.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      `;

      $("#btn-print-lap").onclick = () => MateisPdf.printReport();
      $("#btn-pdf-lap").onclick = () => MateisPdf.exportReportPdf(state.activeReportDetail);
    } catch (err) {
      container.innerHTML = `<div class="alert-error">${esc(err.message)}</div>`;
    }
  }

  // ---------------- EVENT LISTENERS GLOBAL ----------------
  function init() {
    $$(".demo-fill").forEach((btn) => {
      btn.onclick = () => {
        $("#login-username").value = btn.dataset.user;
        $("#login-password").value = btn.dataset.pass;
      };
    });

    $("#login-form").onsubmit = async (e) => {
      e.preventDefault();
      const errBox = $("#login-error");
      errBox.classList.add("hidden");
      try {
        const res = await Api.post("/api/auth/login", {
          username: $("#login-username").value.trim(),
          password: $("#login-password").value,
        });
        Api.setSession(res.access_token, res.user);
        state.page = "dashboard";
        renderAuthOrApp();
        toast(`Selamat datang, ${res.user.nama_lengkap}`);
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove("hidden");
      }
    };

    $("#btn-logout").onclick = async () => {
      try {
        await Api.post("/api/auth/logout", {});
      } catch {
        // abaikan jika token sudah kedaluwarsa
      }
      Api.clearSession();
      renderAuthOrApp();
    };

    $$(".nav-item").forEach((btn) => {
      btn.onclick = () => navigate(btn.dataset.page);
    });

    $("#btn-toggle-sidebar").onclick = () => {
      $("#sidebar").classList.toggle("open");
      $("#sidebar-backdrop").classList.toggle("hidden");
    };
    $("#sidebar-backdrop").onclick = () => {
      $("#sidebar").classList.remove("open");
      $("#sidebar-backdrop").classList.add("hidden");
    };

    $("#modal-close").onclick = closeModal;
    $("#modal-backdrop").onclick = (e) => {
      if (e.target === $("#modal-backdrop")) closeModal();
    };

    window.addEventListener("mateis:unauthorized", () => {
      renderAuthOrApp();
      toast("Sesi berakhir, silakan masuk kembali.", "error");
    });

    renderAuthOrApp();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
