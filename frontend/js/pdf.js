const MateisPdf = (() => {
  function printReport() {
    window.print();
  }

  function exportReportPdf(detail) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      alert("Pustaka PDF tidak tersedia (offline). Gunakan dialog Cetak browser dan pilih 'Simpan sebagai PDF'.");
      window.print();
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const lap = detail.laporan;
    const rows = detail.rows || [];

    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text("MATEIS — Madura Tobacco Executive Information System", 14, 16);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Judul Laporan : ${lap.judul_laporan}`, 14, 23);
    doc.text(
      `Kode: ${lap.kode_laporan}  |  Jenis: ${lap.jenis_laporan}  |  Periode: ${lap.periode_filter}  |  Tahun: ${lap.tahun_filter || "Semua"}`,
      14,
      29
    );
    doc.text(
      `Dibuat oleh: ${lap.pembuat}  |  Tanggal: ${lap.created_at}`,
      14,
      35
    );

    doc.setFont("helvetica", "bold");
    doc.text(
      `Ringkasan KPI: Petani=${lap.total_petani}  |  Lahan=${lap.total_lahan_ha} Ha  |  Produksi=${lap.total_produksi_kg} Kg  |  Produktivitas=${lap.produktivitas_kg_ha} Kg/Ha  |  Mutu A=${lap.persen_mutu_a}%`,
      14,
      43
    );

    const bodyRows = rows.map((r, i) => [
      i + 1,
      r.tanggal_panen,
      r.periode_panen,
      r.nama_petani,
      r.nama_lahan,
      r.kecamatan,
      r.varietas,
      r.berat_basah_kg.toLocaleString("id-ID"),
      r.berat_kering_kg.toLocaleString("id-ID"),
      r.kategori_mutu,
      r.kadar_air !== null ? `${r.kadar_air}%` : "-",
    ]);

    doc.autoTable({
      startY: 48,
      head: [
        [
          "No",
          "Tanggal",
          "Periode",
          "Petani",
          "Lahan",
          "Kecamatan",
          "Varietas",
          "Basah (Kg)",
          "Kering (Kg)",
          "Mutu",
          "Kadar Air",
        ],
      ],
      body: bodyRows,
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [20, 83, 60] },
    });

    doc.save(`${lap.kode_laporan}.pdf`);
  }

  return { printReport, exportReportPdf };
})();
