import React, { useState } from 'react';
import { FeeVoucher, School } from '../../types';
import { Modal } from './Modal';
import { Printer, Download, CreditCard, CheckCircle2, ShieldCheck, Banknote, Receipt, Phone, Mail } from 'lucide-react';
import { api } from '../../services/api';
import confetti from 'canvas-confetti';
import { SchoolOfficialHeader } from './SchoolOfficialHeader';
import { downloadElementAsPDF } from '../../utils/pdfExport';
import { printDocument } from '../../utils/printDocument';
import { PrintableDocument } from './PrintableDocument';
import { PrintButton } from './PrintButton';

interface FeeVoucherModalProps {
  voucher: FeeVoucher | null;
  school?: School | null;
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess?: (updatedVoucher: FeeVoucher) => void;
  canRecordPayment?: boolean;
}

export const FeeVoucherModal: React.FC<FeeVoucherModalProps> = ({
  voucher,
  school,
  isOpen,
  onClose,
  onPaymentSuccess,
  canRecordPayment = true
}) => {
  const [activeCopy, setActiveCopy] = useState<'all' | 'student' | 'school' | 'bank'>('all');
  const [showPayForm, setShowPayForm] = useState(false);
  const [payAmount, setPayAmount] = useState<number>(voucher?.dueAmount || 0);
  const [payMethod, setPayMethod] = useState<'cash' | 'bank_transfer' | 'online' | 'cheque'>('online');
  const [trxRef, setTrxRef] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!voucher) return null;

  const handlePrint = () => {
    printDocument({
      targetId: 'fee-voucher-printable',
      documentTitle: `Fee_Voucher_${voucher.voucherNumber || 'SPS'}`,
      pageSize: 'A4',
      orientation: 'landscape'
    });
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (payAmount <= 0) return;
    setIsSubmitting(true);
    try {
      const updated = await api.recordPayment(voucher.id, {
        amount: Number(payAmount),
        paymentMethod: payMethod,
        transactionRef: trxRef || undefined
      });
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
      setShowPayForm(false);
      if (onPaymentSuccess) onPaymentSuccess(updated);
    } catch (err: any) {
      alert(err.message || 'Failed to record payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const schoolName = school?.name || 'Supreme Public School';
  const schoolReg = school?.regNumber || 'SPS-REG-2018-7821';
  const schoolAddress = school?.address || 'Freoz Kay Nagra, Tehsil Pasrur, District Sialkot, Punjab, Pakistan';
  const schoolPhone = school?.contactNumber || school?.phone || '03471718129';

  const renderCopySection = (copyTitle: string, badgeBg = 'bg-slate-900 text-white') => (
    <div className="bg-white border-2 border-slate-800 rounded-lg p-4 text-slate-900 font-sans shadow-sm printable-copy-block">
      {/* Header */}
      <div className="flex items-start justify-between border-b-2 border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          {/* Supreme Public School Official Logo */}
          <div className="w-12 h-12 rounded-xl overflow-hidden shadow-sm border border-slate-200 shrink-0 relative bg-white flex items-center justify-center p-0.5">
            <img
              src="/logo.jpg"
              alt="Supreme Public School Logo"
              className="w-full h-full object-contain rounded-lg"
            />
          </div>
          <div>
            <h2 className="text-base font-black uppercase tracking-tight text-[#004d30] leading-none" style={{ color: '#004d30' }}>
              SUPREME PUBLIC SCHOOL
            </h2>
            <p className="text-[10px] text-[#1e293b] font-semibold mt-0.5">Freoz Kay Nagra, Tehsil Pasrur, District Sialkot, Punjab, Pakistan</p>
            <div className="flex items-center gap-2.5 text-[9px] text-slate-700 mt-0.5">
              <span className="font-semibold text-[#1e293b] inline-flex items-center gap-0.5">
                <Phone className="w-2.5 h-2.5 fill-current" /> 03471718129
              </span>
              <span className="text-slate-600 inline-flex items-center gap-0.5">
                <Mail className="w-2.5 h-2.5 text-[#38bdf8]" /> sps.ferozkaynagra@gmail.com
              </span>
              <span>Reg #: <strong className="text-[#004d30] font-bold" style={{ color: '#004d30' }}>SPS-REG-2018-7821</strong></span>
            </div>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className={`inline-block px-2.5 py-0.5 font-bold text-[10px] uppercase tracking-wider rounded ${badgeBg}`}>
            {copyTitle}
          </div>
          <p className="text-xs font-mono font-bold mt-1 text-slate-900">{voucher.voucherNumber}</p>
          <div className="flex items-center justify-end gap-1 mt-0.5">
            <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
              voucher.status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
            }`}>
              {voucher.status}
            </span>
          </div>
        </div>
      </div>

      {/* Student & Date Info Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 py-2 border-b border-slate-200 text-[11px] bg-slate-50 px-2.5 my-2 rounded">
        <div>
          <span className="text-[9px] font-bold text-slate-500 uppercase block">Student Name</span>
          <span className="font-bold text-slate-900 truncate block">{voucher.studentName}</span>
        </div>
        <div>
          <span className="text-[9px] font-bold text-slate-500 uppercase block">Student ID / Roll #</span>
          <span className="font-bold text-slate-900">{voucher.studentId} (Roll #{voucher.rollNumber})</span>
        </div>
        <div>
          <span className="text-[9px] font-bold text-slate-500 uppercase block">Billing Month</span>
          <span className="font-bold text-indigo-900">{voucher.billingMonth}</span>
        </div>
        <div>
          <span className="text-[9px] font-bold text-slate-500 uppercase block">Due Date</span>
          <span className="font-bold text-rose-700">{voucher.dueDate}</span>
        </div>
      </div>

      {/* Fee Itemization Table */}
      <table className="w-full text-[11px] text-left my-2 border border-slate-300">
        <thead className="bg-slate-100 text-slate-700 uppercase text-[9px] font-bold border-b border-slate-300">
          <tr>
            <th className="py-1 px-2 w-8">Sr</th>
            <th className="py-1 px-2">Fee Particulars & Account Head</th>
            <th className="py-1 px-2 text-right w-28">Amount (PKR)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 text-slate-800">
          <tr>
            <td className="py-1 px-2 text-slate-500">01</td>
            <td className="py-1 px-2 font-medium">Monthly Tuition & Instruction Fee</td>
            <td className="py-1 px-2 text-right font-mono font-semibold">{(voucher.breakdown?.tuitionFee || 0).toLocaleString()}</td>
          </tr>
          {(voucher.breakdown?.examFee || 0) > 0 && (
            <tr>
              <td className="py-1 px-2 text-slate-500">02</td>
              <td className="py-1 px-2 font-medium">Examination & Printing Fund</td>
              <td className="py-1 px-2 text-right font-mono font-semibold">{(voucher.breakdown?.examFee || 0).toLocaleString()}</td>
            </tr>
          )}
          {(voucher.breakdown?.labFee || 0) > 0 && (
            <tr>
              <td className="py-1 px-2 text-slate-500">03</td>
              <td className="py-1 px-2 font-medium">Science & Computer Lab Charges</td>
              <td className="py-1 px-2 text-right font-mono font-semibold">{(voucher.breakdown?.labFee || 0).toLocaleString()}</td>
            </tr>
          )}
          {(voucher.breakdown?.libraryFee || 0) > 0 && (
            <tr>
              <td className="py-1 px-2 text-slate-500">04</td>
              <td className="py-1 px-2 font-medium">Library & Digital Resources</td>
              <td className="py-1 px-2 text-right font-mono font-semibold">{(voucher.breakdown?.libraryFee || 0).toLocaleString()}</td>
            </tr>
          )}
          {(voucher.breakdown?.transportFee || 0) > 0 && (
            <tr>
              <td className="py-1 px-2 text-slate-500">05</td>
              <td className="py-1 px-2 font-medium">School Dedicated Transport Service</td>
              <td className="py-1 px-2 text-right font-mono font-semibold">{(voucher.breakdown?.transportFee || 0).toLocaleString()}</td>
            </tr>
          )}
          {(voucher.breakdown?.otherCharges || 0) > 0 && (
            <tr>
              <td className="py-1 px-2 text-slate-500">06</td>
              <td className="py-1 px-2 font-medium">Utility & Co-Curricular Fund</td>
              <td className="py-1 px-2 text-right font-mono font-semibold">{(voucher.breakdown?.otherCharges || 0).toLocaleString()}</td>
            </tr>
          )}
          {(voucher.breakdown?.fine || 0) > 0 && (
            <tr className="bg-rose-50 text-rose-800 font-semibold">
              <td className="py-1 px-2 text-rose-500">07</td>
              <td className="py-1 px-2">Late Payment Surcharge / Penalty</td>
              <td className="py-1 px-2 text-right font-mono">{(voucher.breakdown?.fine || 0).toLocaleString()}</td>
            </tr>
          )}
        </tbody>
        <tfoot className="border-t-2 border-slate-800 bg-slate-50 font-bold text-[11px]">
          <tr>
            <td colSpan={2} className="py-1 px-2 text-right uppercase">Total Amount Payable:</td>
            <td className="py-1 px-2 text-right font-mono font-bold text-slate-900">PKR {(voucher.totalAmount || 0).toLocaleString()}</td>
          </tr>
          {(voucher.paidAmount || 0) > 0 && (
            <tr className="text-emerald-700 bg-emerald-50">
              <td colSpan={2} className="py-1 px-2 text-right uppercase">Amount Paid:</td>
              <td className="py-1 px-2 text-right font-mono">- PKR {(voucher.paidAmount || 0).toLocaleString()}</td>
            </tr>
          )}
          <tr className="bg-slate-200 text-slate-900 font-black text-xs">
            <td colSpan={2} className="py-1 px-2 text-right uppercase">Net Balance Due:</td>
            <td className="py-1 px-2 text-right font-mono text-indigo-950">PKR {(voucher.dueAmount || 0).toLocaleString()}</td>
          </tr>
        </tfoot>
      </table>

      {/* Stamp & Signature Footer */}
      <div className="grid grid-cols-3 gap-2 pt-3 mt-1.5 border-t border-slate-300 text-center text-[9px] text-slate-600">
        <div>
          <div className="h-5 border-b border-dashed border-slate-400 mx-2" />
          <span className="block mt-0.5">Depositor / Parent</span>
        </div>
        <div>
          <div className="h-5 border-b border-dashed border-slate-400 mx-2" />
          <span className="block mt-0.5 font-medium">Bank / Receiving Officer</span>
        </div>
        <div>
          <div className="h-5 border-b border-dashed border-slate-400 mx-2" />
          <span className="font-bold text-slate-800 block mt-0.5">Accounts Officer Stamp</span>
        </div>
      </div>

      {/* Developer Signature Credit */}
      <div className="mt-1.5 pt-1 border-t border-slate-200 text-center text-[7.5px] text-slate-500 font-medium">
        Developed & Designed by <a href="https://muhammadzohaibshahzad.site" target="_blank" rel="noopener noreferrer" className="font-bold text-slate-700 underline">Muhammad Zohaib Shahzad</a> (muhammadzohaibshahzad.site)
      </div>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Fee Voucher — ${voucher.voucherNumber}`}
      subtitle={`Billing Month: ${voucher.billingMonth} | Status: ${voucher.status.toUpperCase()}`}
      maxWidth="4xl"
    >
      <div className="space-y-4 print:m-0 print:p-0">
        {/* Actions Bar (hidden during print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 glass-panel p-3 rounded-xl print:hidden">
          <div className="flex items-center gap-2">
            {canRecordPayment && voucher.status !== 'paid' && (
              <button
                id="record-payment-toggle-button"
                onClick={() => {
                  setPayAmount(voucher.dueAmount);
                  setShowPayForm(!showPayForm);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-emerald-500/20 transition-all"
              >
                <Banknote className="w-4 h-4" />
                <span>Record Payment</span>
              </button>
            )}

            <button
              id="download-voucher-pdf-button"
              onClick={() => downloadElementAsPDF('fee-voucher-printable', `Fee_Voucher_${voucher.voucherNumber || 'SPS'}.pdf`)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-blue-500/20 transition-all border border-blue-400/30 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF</span>
            </button>

            <PrintButton
              id="print-voucher-button"
              targetId="fee-voucher-printable"
              documentTitle={`Fee_Voucher_${voucher.voucherNumber || 'SPS'}`}
              pageSize="A4"
              orientation="landscape"
              label="Print A4 Voucher"
              variant="indigo"
            />
          </div>
        </div>

        {/* Record Payment Form Accordion */}
        {showPayForm && (
          <form onSubmit={handleRecordPayment} className="p-4 glass-panel border border-emerald-500/30 rounded-2xl space-y-3 print:hidden">
            <h4 className="text-xs font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-emerald-400" />
              <span>Record Fee Payment Transaction</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">Amount to Pay (PKR)</label>
                <input
                  type="number"
                  max={voucher.dueAmount}
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  required
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white focus:ring-1 focus:ring-emerald-400 focus:outline-none backdrop-blur-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">Payment Method</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                >
                  <option value="online" className="bg-slate-900 text-white">Online Banking / 1Link</option>
                  <option value="bank_transfer" className="bg-slate-900 text-white">Direct Bank Transfer</option>
                  <option value="cash" className="bg-slate-900 text-white">Cash at School Bursar Desk</option>
                  <option value="cheque" className="bg-slate-900 text-white">Bank Demand Draft / Cheque</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">Transaction Ref / Cheque #</label>
                <input
                  type="text"
                  placeholder="e.g. HBL-FT-994411"
                  value={trxRef}
                  onChange={(e) => setTrxRef(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:ring-1 focus:ring-emerald-400 focus:outline-none backdrop-blur-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowPayForm(false)}
                className="px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition-colors shadow-lg shadow-emerald-500/20"
              >
                {isSubmitting ? 'Recording...' : 'Confirm Payment Receipt'}
              </button>
            </div>
          </form>
        )}

        {/* Payment History / Audit Ledger snippet if any payments exist */}
        {voucher.payments && voucher.payments.length > 0 && (
          <div className="p-3.5 bg-slate-900/80 rounded-xl border border-emerald-500/30 text-xs print:hidden space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs uppercase text-emerald-400 flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-emerald-400" />
                <span>Verified Fee Payment History & Ledger</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {voucher.payments.length} Transaction Record(s)
              </span>
            </div>
            <div className="space-y-1.5">
              {voucher.payments.map((p, i) => (
                <div key={p.paymentId || i} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] bg-white/5 p-2 rounded-lg border border-white/10 text-slate-200">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-white">{p.paymentDate}</span>
                      <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        {p.paymentMethod === 'online' ? '1Link / Online' :
                         p.paymentMethod === 'bank_transfer' ? 'Bank Transfer' :
                         p.paymentMethod === 'cheque' ? 'Cheque / DD' : 'Cash Desk'}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400">
                      Ref #: <span className="font-mono text-slate-200">{p.transactionRef || 'N/A'}</span> | Received By: <span className="text-slate-200">{p.receivedByUserName || 'Accounts Desk'}</span>
                    </p>
                  </div>
                  <span className="font-mono font-bold text-emerald-400 text-xs sm:text-right">
                    + PKR {(p.amount || 0).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Printable A4 Voucher Sheet Container */}
        <PrintableDocument id="fee-voucher-printable" pageSize="A4" orientation="landscape" className="print-container bg-slate-100 p-3 sm:p-5 rounded-xl border border-white/20">
          
          {/* Active copy mode: 'all' displays STUDENT COPY on top & SCHOOL COPY on bottom */}
          {(activeCopy === 'all' || activeCopy === 'student') && (
            <div>
              {renderCopySection('STUDENT COPY', 'bg-blue-900 text-white')}
            </div>
          )}

          {activeCopy === 'all' && (
            <div className="my-3 flex items-center gap-2 text-slate-500 font-mono text-[10px] select-none text-center">
              <div className="flex-1 border-t-2 border-dashed border-slate-400"></div>
              <span className="bg-slate-200 px-3 py-0.5 rounded-full border border-slate-300 font-bold text-slate-700">
                ✂ CUT HERE — (STUDENT COPY / SCHOOL COPY PERFORATED LINE) ✂
              </span>
              <div className="flex-1 border-t-2 border-dashed border-slate-400"></div>
            </div>
          )}

          {(activeCopy === 'all' || activeCopy === 'school') && (
            <div>
              {renderCopySection('SCHOOL COPY', 'bg-emerald-900 text-white')}
            </div>
          )}

          {activeCopy === 'bank' && (
            <div>
              {renderCopySection('BANK COPY', 'bg-purple-900 text-white')}
            </div>
          )}

          <p className="text-[10px] text-slate-500 text-center mt-3 font-medium">
            * Supreme Public School Fee Management System — Challan / 1Link Prefix: 100984. Fee once paid is non-refundable.
          </p>
        </PrintableDocument>

      </div>
    </Modal>
  );
};
