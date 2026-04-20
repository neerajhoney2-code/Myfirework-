import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Business, Party, Transaction } from './supabase';
import { formatINR, formatDate } from './format';

export function exportPartyStatementPdf({
  business,
  party,
  txns,
}: {
  business: Business;
  party: Party;
  txns: Transaction[];
}) {
  const doc = new jsPDF();
  const sorted = [...txns].sort(
    (a, b) => new Date(a.txn_date).getTime() - new Date(b.txn_date).getTime(),
  );

  doc.setFontSize(18);
  doc.text(business.name, 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(100);
  const bizLines = [
    business.gstin ? `GSTIN: ${business.gstin}` : null,
    business.phone,
    business.address,
  ].filter(Boolean) as string[];
  doc.text(bizLines, 14, 24);

  doc.setFontSize(13);
  doc.setTextColor(20);
  doc.text('Account Statement', 14, 44);

  doc.setFontSize(10);
  doc.setTextColor(60);
  doc.text(`Party: ${party.name}`, 14, 52);
  if (party.phone) doc.text(`Phone: ${party.phone}`, 14, 57);
  if (party.gstin) doc.text(`GSTIN: ${party.gstin}`, 14, 62);
  doc.text(`Generated: ${formatDate(new Date().toISOString())}`, 140, 52);

  let running = 0;
  const rows = sorted.map((t) => {
    const isGave = t.entry_type === 'gave';
    running += isGave ? Number(t.amount) : -Number(t.amount);
    return [
      formatDate(t.txn_date),
      t.note ?? '',
      isGave ? formatINR(Number(t.amount)) : '',
      !isGave ? formatINR(Number(t.amount)) : '',
      formatINR(running),
    ];
  });

  autoTable(doc, {
    startY: 70,
    head: [['Date', 'Note', 'You Gave', 'You Got', 'Balance']],
    body: rows,
    styles: { fontSize: 9 },
    headStyles: { fillColor: [47, 111, 235] },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
    },
  });

  const endY = (doc as any).lastAutoTable?.finalY ?? 80;
  doc.setFontSize(11);
  doc.setTextColor(20);
  doc.text(
    `Net balance: ${formatINR(Math.abs(running))} ${
      running > 0 ? '(to receive)' : running < 0 ? '(to pay)' : '(settled)'
    }`,
    14,
    endY + 10,
  );

  doc.save(`${party.name.replace(/[^a-z0-9]+/gi, '_')}_statement.pdf`);
}
