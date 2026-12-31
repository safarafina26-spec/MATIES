const MateisCharts = (() => {
  const instances = {};

  function destroy(key) {
    if (instances[key]) {
      instances[key].destroy();
      delete instances[key];
    }
  }

  function renderProduksiBulanan(canvasId, data) {
    destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx || typeof Chart === "undefined") return;

    instances[canvasId] = new Chart(ctx, {
      type: "bar",
      data: {
        labels: data.map((d) => d.nama_bulan.slice(0, 3)),
        datasets: [
          {
            label: "Berat Kering (Kg)",
            data: data.map((d) => d.total_kering_kg),
            backgroundColor: "rgba(20, 83, 60, 0.85)",
            borderRadius: 6,
          },
          {
            label: "Berat Basah (Kg)",
            data: data.map((d) => d.total_basah_kg),
            backgroundColor: "rgba(201, 138, 44, 0.55)",
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "top" },
        },
        scales: {
          y: { beginAtZero: true },
        },
      },
    });
  }

  function renderProduksiTahunan(canvasId, data) {
    destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx || typeof Chart === "undefined") return;

    instances[canvasId] = new Chart(ctx, {
      type: "line",
      data: {
        labels: data.map((d) => String(d.tahun_panen)),
        datasets: [
          {
            label: "Total Produksi Kering (Kg)",
            data: data.map((d) => d.total_kering_kg),
            borderColor: "#14533c",
            backgroundColor: "rgba(20, 83, 60, 0.14)",
            fill: true,
            tension: 0.3,
            pointRadius: 5,
          },
          {
            label: "Total Produksi Basah (Kg)",
            data: data.map((d) => d.total_basah_kg),
            borderColor: "#c98a2c",
            backgroundColor: "rgba(201, 138, 44, 0.1)",
            fill: false,
            tension: 0.3,
            pointRadius: 5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "top" } },
        scales: { y: { beginAtZero: true } },
      },
    });
  }

  function renderDistribusiKualitas(canvasId, data) {
    destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx || typeof Chart === "undefined") return;

    const colorMap = {
      "Mutu A": "#1b7f4c",
      "Mutu B": "#c98a2c",
      "Mutu C": "#c0392b",
    };

    instances[canvasId] = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: data.map((d) => `${d.kategori_mutu} (${d.persentase}%)`),
        datasets: [
          {
            data: data.map((d) => d.jumlah),
            backgroundColor: data.map((d) => colorMap[d.kategori_mutu] || "#5a6d65"),
            borderWidth: 2,
            borderColor: "#ffffff",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "bottom" },
        },
      },
    });
  }

  function renderPerbandinganPetani(canvasId, data) {
    destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx || typeof Chart === "undefined") return;

    instances[canvasId] = new Chart(ctx, {
      type: "bar",
      data: {
        labels: data.map((d) => d.nama_petani.replace(" [SIMULASI]", "")),
        datasets: [
          {
            label: "Total Produksi Kering (Kg)",
            data: data.map((d) => d.total_kering_kg),
            backgroundColor: "rgba(20, 83, 60, 0.85)",
            borderRadius: 6,
          },
          {
            label: "Produktivitas (Kg/Ha)",
            data: data.map((d) => d.produktivitas_kg_ha),
            backgroundColor: "rgba(201, 138, 44, 0.85)",
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "top" } },
        scales: { y: { beginAtZero: true } },
      },
    });
  }

  function renderPerbandinganPeriode(canvasId, data) {
    destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx || typeof Chart === "undefined") return;

    instances[canvasId] = new Chart(ctx, {
      type: "bar",
      data: {
        labels: data.map((d) => d.periode_panen),
        datasets: [
          {
            label: "Total Produksi Kering (Kg)",
            data: data.map((d) => d.total_kering_kg),
            backgroundColor: ["#1b7f4c", "#14533c", "#c98a2c"],
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "top" } },
        scales: { y: { beginAtZero: true } },
      },
    });
  }

  return {
    renderProduksiBulanan,
    renderProduksiTahunan,
    renderDistribusiKualitas,
    renderPerbandinganPetani,
    renderPerbandinganPeriode,
  };
})();
