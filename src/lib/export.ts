/**
 * Export Utilities - تصدير PDF و Excel
 * يعمل على Client Side فقط (browser APIs)
 */

// ===== Excel Export =====
export async function exportToExcel(data: Record<string, unknown>[], filename: string, sheetName = "ورقة 1") {
  const XLSX = await import("xlsx");
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  // ضبط RTL واتجاه الورقة
  if (!wb.Workbook) wb.Workbook = {};
  if (!wb.Workbook.Sheets) wb.Workbook.Sheets = [];
  (wb.Workbook.Sheets as any[]).push({ RTL: true });

  XLSX.writeFile(wb, `${filename}.xlsx`);
}

// ===== PDF Export =====
export async function exportToPDF(options: {
  title: string;
  subtitle?: string;
  headers: string[];
  rows: (string | number)[][];
  filename: string;
}) {
  const jsPDF = (await import("jspdf")).default;
  const autoTable = (await import("jspdf-autotable")).default;

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(options.title, doc.internal.pageSize.width / 2, 20, { align: "center" });

  if (options.subtitle) {
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text(options.subtitle, doc.internal.pageSize.width / 2, 28, { align: "center" });
  }

  doc.setFontSize(9);
  doc.text(`تاريخ التصدير: ${new Date().toLocaleDateString("ar-DZ")}`, 14, 36);

  autoTable(doc, {
    startY: 42,
    head: [options.headers],
    body: options.rows,
    styles: { font: "helvetica", fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [15, 81, 50], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [245, 250, 247] },
    margin: { top: 42, right: 14, bottom: 20, left: 14 },
  });

  // Footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.text(
      `منصة الاجتماعيات الرقمية - المقاطعة الأولى ورقلة | صفحة ${i} من ${pageCount}`,
      doc.internal.pageSize.width / 2,
      doc.internal.pageSize.height - 10,
      { align: "center" }
    );
  }

  doc.save(`${options.filename}.pdf`);
}
