import React, { useState, useEffect } from 'react';
import { FeeVoucher, Student, ClassItem, Section, School } from '../../types';
import { api } from '../../services/api';
import {
  CreditCard,
  Search,
  Plus,
  Trash2,
  Printer,
  Sparkles,
  Send,
  X,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  Calendar,
  FileText,
  DollarSign,
  Calculator,
  MessageSquare
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface DynamicFeeHead {
  id: string;
  headName: string;
  amount: number;
  discount: number;
}

interface FeeVoucherFormModalProps {
  onClose: () => void;
  onVoucherSaved: (voucher: FeeVoucher) => void;
  onPrintPreview?: (voucher: FeeVoucher) => void;
  initialStudentId?: string;
  existingVoucher?: FeeVoucher | null;
}

export const FeeVoucherFormModal: React.FC<FeeVoucherFormModalProps> = ({
  onClose,
  onVoucherSaved,
  onPrintPreview,
  initialStudentId,
  existingVoucher
}) => {
  // 1. Student Search & Auto Info
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [sections, setSections] = useState<Section[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [showStudentSearch, setShowStudentSearch] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const [studentIdInput, setStudentIdInput] = useState(initialStudentId || existingVoucher?.studentId || '');
  const [academicSession, setAcademicSession] = useState('2025-2026');
  const [feePeriod, setFeePeriod] = useState('August 2026');

  // 2. Fee Details Table
  const [feeHeads, setFeeHeads] = useState<DynamicFeeHead[]>([
    { id: 'fh-1', headName: 'Admission Fee', amount: 0, discount: 0 },
    { id: 'fh-2', headName: 'Tuition Fee', amount: 4500, discount: 0 },
    { id: 'fh-3', headName: 'Exam Fee', amount: 500, discount: 0 },
    { id: 'fh-4', headName: 'Computer Fee', amount: 300, discount: 0 },
    { id: 'fh-5', headName: 'Transport Fee', amount: 1200, discount: 0 },
    { id: 'fh-6', headName: 'Other Fee', amount: 200, discount: 0 }
  ]);

  // 3. Adjustments
  const [previousBalance, setPreviousBalance] = useState<number>(0);
  const [overallDiscount, setOverallDiscount] = useState<number>(0);
  const [fineAmount, setFineAmount] = useState<number>(0);
  const [otherCharges, setOtherCharges] = useState<number>(0);

  // 4. Payment Information
  const [paymentStatus, setPaymentStatus] = useState<'due' | 'paid' | 'partial' | 'overdue'>('due');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank_transfer' | 'online' | 'cheque'>('cash');
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [transactionRef, setTransactionRef] = useState<string>('');
  const [paymentRemarks, setPaymentRemarks] = useState<string>('');

  const [saving, setSaving] = useState(false);
  const [savedVoucher, setSavedVoucher] = useState<FeeVoucher | null>(existingVoucher || null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [stus, cls, secs] = await Promise.all([
        api.getStudents(),
        api.getClasses(),
        api.getSections()
      ]);
      setStudents(Array.isArray(stus) ? stus : []);
      setClasses(Array.isArray(cls) ? cls : []);
      setSections(Array.isArray(secs) ? secs : []);

      // If existing voucher passed
      if (existingVoucher) {
        const found = (stus || []).find(s => s.id === existingVoucher.studentId || s.studentCode === existingVoucher.studentId);
        if (found) setSelectedStudent(found);
        setStudentIdInput(existingVoucher.studentId);
        setFeePeriod(existingVoucher.billingMonth);
        setPaidAmount(existingVoucher.paidAmount || 0);
        setPaymentStatus(existingVoucher.status);
        if (existingVoucher.breakdown) {
          setFeeHeads([
            { id: 'fh-1', headName: 'Admission Fee', amount: existingVoucher.breakdown.admissionFee || 0, discount: 0 },
            { id: 'fh-2', headName: 'Tuition Fee', amount: existingVoucher.breakdown.tuitionFee || 0, discount: 0 },
            { id: 'fh-3', headName: 'Exam Fee', amount: existingVoucher.breakdown.examFee || 0, discount: 0 },
            { id: 'fh-4', headName: 'Computer Fee', amount: 0, discount: 0 },
            { id: 'fh-5', headName: 'Transport Fee', amount: existingVoucher.breakdown.transportFee || 0, discount: 0 },
            { id: 'fh-6', headName: 'Other Fee', amount: existingVoucher.breakdown.otherCharges || 0, discount: 0 }
          ]);
          setFineAmount(existingVoucher.breakdown.fine || 0);
        }
      } else if (initialStudentId) {
        const found = (stus || []).find(s => s.id === initialStudentId || s.studentCode === initialStudentId);
        if (found) {
          setSelectedStudent(found);
          setStudentIdInput(found.studentCode || found.id);
        }
      } else if (Array.isArray(stus) && stus.length > 0) {
        // default select first student
        setSelectedStudent(stus[0]);
        setStudentIdInput(stus[0].studentCode || stus[0].id);
      }
    } catch (e) {
      console.error('Error loading student data:', e);
    }
  };

  const handleSelectStudent = (stu: Student) => {
    setSelectedStudent(stu);
    setStudentIdInput(stu.studentCode || stu.id);
    setShowStudentSearch(false);
  };

  const handleSearchClick = () => {
    if (!studentIdInput.trim()) {
      setShowStudentSearch(true);
      return;
    }
    const found = students.find(
      s => (s.studentCode || '').toLowerCase() === studentIdInput.trim().toLowerCase() ||
           (s.id || '').toLowerCase() === studentIdInput.trim().toLowerCase() ||
           (s.rollNumber || '') === studentIdInput.trim() ||
           (s.fullName || '').toLowerCase().includes(studentIdInput.trim().toLowerCase())
    );
    if (found) {
      setSelectedStudent(found);
    } else {
      setShowStudentSearch(true);
    }
  };

  // Calculations
  const addFeeHeadRow = () => {
    const newRow: DynamicFeeHead = {
      id: `fh-${Date.now()}`,
      headName: 'Custom Fee Head',
      amount: 0,
      discount: 0
    };
    setFeeHeads([...feeHeads, newRow]);
  };

  const updateFeeHead = (id: string, field: keyof DynamicFeeHead, val: any) => {
    setFeeHeads(feeHeads.map(fh => fh.id === id ? { ...fh, [field]: val } : fh));
  };

  const removeFeeHead = (id: string) => {
    setFeeHeads(feeHeads.filter(fh => fh.id !== id));
  };

  // Table Sums
  const feeHeadsGrossTotal = feeHeads.reduce((acc, fh) => acc + (Number(fh.amount) || 0), 0);
  const feeHeadsDiscountTotal = feeHeads.reduce((acc, fh) => acc + (Number(fh.discount) || 0), 0);
  const feeHeadsNetTotal = feeHeads.reduce((acc, fh) => acc + Math.max(0, (Number(fh.amount) || 0) - (Number(fh.discount) || 0)), 0);

  // Voucher Summary Totals
  const totalFee = feeHeadsNetTotal; // Base total fee
  const totalDiscount = feeHeadsDiscountTotal + (Number(overallDiscount) || 0);
  const fine = Number(fineAmount) || 0;
  const prevBalance = Number(previousBalance) || 0;
  const otherChg = Number(otherCharges) || 0;

  // Net Payable = Total Fee + Fine + Previous Balance + Other Charges - Overall Discount
  const netPayable = Math.max(0, totalFee + fine + prevBalance + otherChg - (Number(overallDiscount) || 0));

  // Quick Action: Receive Payment
  const handleQuickReceivePayment = () => {
    setPaidAmount(netPayable);
    setPaymentStatus('paid');
    if (!transactionRef) {
      setTransactionRef(`TRX-${Math.floor(100000 + Math.random() * 900000)}`);
    }
  };

  // Generate / Save Voucher
  const handleGenerateVoucher = async () => {
    if (!selectedStudent) {
      alert('Please select a valid student first!');
      return;
    }

    setSaving(true);
    try {
      // Find breakdown mapping
      const tuitionFee = feeHeads.find(f => (f.headName || '').toLowerCase().includes('tuition'))?.amount || 0;
      const admissionFee = feeHeads.find(f => (f.headName || '').toLowerCase().includes('admission'))?.amount || 0;
      const examFee = feeHeads.find(f => (f.headName || '').toLowerCase().includes('exam'))?.amount || 0;
      const transportFee = feeHeads.find(f => (f.headName || '').toLowerCase().includes('transport'))?.amount || 0;
      const computerFee = feeHeads.find(f => (f.headName || '').toLowerCase().includes('computer'))?.amount || 0;
      const otherFeeSum = feeHeads
        .filter(f => !['tuition', 'admission', 'exam', 'transport'].some(k => (f.headName || '').toLowerCase().includes(k)))
        .reduce((acc, f) => acc + f.amount, 0) + otherChg;

      const effectivePaid = Number(paidAmount) || 0;
      const dueAmount = Math.max(0, netPayable - effectivePaid);

      let computedStatus: 'paid' | 'partial' | 'due' | 'overdue' = paymentStatus;
      if (dueAmount === 0 && netPayable > 0) computedStatus = 'paid';
      else if (effectivePaid > 0 && dueAmount > 0) computedStatus = 'partial';
      else if (paymentStatus === 'due' || paymentStatus === 'overdue') computedStatus = paymentStatus;

      const voucherPayload: Partial<FeeVoucher> = {
        id: existingVoucher?.id,
        voucherNumber: existingVoucher?.voucherNumber || `VCH-${new Date().getFullYear()}-${(new Date().getMonth() + 1).toString().padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`,
        studentId: selectedStudent.id,
        studentName: selectedStudent.fullName,
        classId: selectedStudent.classId,
        sectionId: selectedStudent.sectionId,
        rollNumber: selectedStudent.rollNumber,
        billingMonth: feePeriod,
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        breakdown: {
          tuitionFee,
          admissionFee,
          examFee,
          transportFee,
          libraryFee: computerFee,
          labFee: 0,
          otherCharges: otherFeeSum,
          fine
        },
        totalAmount: netPayable,
        paidAmount: effectivePaid,
        dueAmount,
        status: computedStatus,
        payments: effectivePaid > 0 ? [{
          paymentId: `pay-${Date.now().toString().slice(-5)}`,
          amount: effectivePaid,
          paymentDate: paymentDate || new Date().toISOString().slice(0, 10),
          paymentMethod,
          transactionRef: transactionRef || `TRX-${Math.floor(100000 + Math.random() * 900000)}`,
          receivedByUserName: 'Accounts Bursar'
        }] : [],
        notes: paymentRemarks || `Academic Session: ${academicSession}. Prev Balance: Rs. ${prevBalance}, Discount: Rs. ${totalDiscount}`
      };

      const saved = await api.saveFeeVoucher(voucherPayload);
      setSavedVoucher(saved);
      onVoucherSaved(saved);

      // Automatically register voucher in Cloud Center (DB + Drive queue + 7-day offline safe)
      void Promise.all([
        import('../../services/cloudCenterService'),
        import('../../utils/driveFolderPath')
      ]).then(([{ cloudCenterService }, { buildDriveFolderSegments, normalizeSessionLabel }]) => {
        const sessionLabel = normalizeSessionLabel(academicSession || '2026-2027');
        const classLabel = (saved as any).className || (selectedStudent as any)?.className || saved.classId || 'General Class';
        const sectionLabel = (saved as any).sectionName || (selectedStudent as any)?.sectionName || 'All Sections';
        return cloudCenterService.syncArtifact({
          category: 'fee_voucher',
          title: `Fee Voucher ${saved.voucherNumber} — ${saved.studentName}`,
          fileName: `VCH_${saved.voucherNumber}_${String(saved.studentName || 'Student').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`,
          studentId: saved.studentId,
          classId: saved.classId,
          sessionName: sessionLabel,
          className: classLabel,
          sectionName: sectionLabel,
          folderSegments: buildDriveFolderSegments({
            session: sessionLabel,
            className: classLabel,
            sectionName: sectionLabel,
            category: 'Fee Vouchers',
            scope: 'class'
          }),
          visibility: 'student',
          uploadedBy: 'Accounts Bursar',
          metadata: {
            voucherNumber: saved.voucherNumber,
            billingMonth: saved.billingMonth,
            totalAmount: saved.totalAmount,
            dueAmount: saved.dueAmount
          }
        });
      }).catch(() => {});

      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
    } catch (e: any) {
      alert('Failed to save fee voucher: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  // WhatsApp Message
  const handleSendWhatsApp = () => {
    if (!selectedStudent) return;
    const phone = selectedStudent.fatherPhone || selectedStudent.contactNumber || '923471718129';
    const cleanPhone = phone.replace(/[^0-9]/g, '');

    const message = `*FEE VOUCHER NOTICE - SUPREME PUBLIC SCHOOL* 🎓\n\n` +
      `*Student Name:* ${selectedStudent.fullName}\n` +
      `*Admission / Roll #:* ${selectedStudent.rollNumber} (${selectedStudent.studentCode})\n` +
      `*Class:* ${classes.find(c => c.id === selectedStudent.classId)?.name || 'Class'}\n` +
      `*Fee Period:* ${feePeriod}\n\n` +
      `----------------------------------------\n` +
      `*Total Fee:* PKR ${totalFee.toLocaleString()}\n` +
      `*Discount:* PKR ${totalDiscount.toLocaleString()}\n` +
      `*Fine / Late Charges:* PKR ${fine.toLocaleString()}\n` +
      `*Previous Arrears:* PKR ${prevBalance.toLocaleString()}\n` +
      `----------------------------------------\n` +
      `*NET PAYABLE:* PKR ${netPayable.toLocaleString()}\n` +
      `*Paid Amount:* PKR ${paidAmount.toLocaleString()}\n` +
      `*Status:* ${paymentStatus.toUpperCase()}\n\n` +
      `Please pay before due date to avoid late fee penalties. Bank: Allied Bank / EasyPaisa.\n` +
      `Thank you!\n_Accounts Office, Supreme Public School_`;

    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  // Print Action
  const handlePrint = () => {
    if (savedVoucher && onPrintPreview) {
      onPrintPreview(savedVoucher);
    } else {
      // Create temporary print view or alert to generate first
      handleGenerateVoucher().then(() => {
        if (onPrintPreview && savedVoucher) {
          onPrintPreview(savedVoucher);
        }
      });
    }
  };

  const getClassName = (cid: string) => classes.find(c => c.id === cid)?.name || 'Class 9';
  const getSectionName = (sid: string) => sections.find(s => s.id === sid)?.name || 'Section A';

  const filteredStudents = students.filter(
    s => (s.fullName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
         (s.studentCode || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
         (s.fatherName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
         (s.rollNumber || '').includes(searchQuery)
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-white/15 rounded-2xl w-full max-w-5xl my-auto shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header Toolbar */}
        <div className="p-4 bg-slate-900/90 border-b border-white/10 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-600/20 text-rose-400 border border-rose-500/30 rounded-xl">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>Fee Voucher Form & Financial Bursar</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  {existingVoucher ? 'EDIT VOUCHER' : 'NEW VOUCHER'}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Generate student fee vouchers, calculate discounts/arrears, and process fee collections
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body Scrollable */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1 text-slate-200">
          
          {/* SECTION 1: Student Information */}
          <div className="glass-panel p-4 sm:p-5 rounded-2xl border border-white/10 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-rose-400" />
                <span>1. Student Information</span>
              </h3>
              <span className="text-[11px] text-slate-400">Auto-lookup student records</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {/* Student ID / Admission No. with Lookup */}
              <div className="relative">
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Student ID / Admission No. <span className="text-rose-400">*</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={studentIdInput}
                    onChange={(e) => setStudentIdInput(e.target.value)}
                    placeholder="Enter Student ID / Roll #"
                    className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-rose-400"
                  />
                  <button
                    type="button"
                    onClick={handleSearchClick}
                    className="p-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl transition-all shadow-md flex items-center justify-center shrink-0"
                    title="Search Student"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Student Name (Auto) */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Student Name (Auto)
                </label>
                <input
                  type="text"
                  readOnly
                  value={selectedStudent?.fullName || 'Select Student'}
                  className="w-full px-3 py-2 text-xs bg-white/10 border border-white/10 rounded-xl text-white font-bold cursor-not-allowed"
                />
              </div>

              {/* Father / Guardian Name (Auto) */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Father / Guardian Name (Auto)
                </label>
                <input
                  type="text"
                  readOnly
                  value={selectedStudent?.fatherName || selectedStudent?.guardian?.name || '-'}
                  className="w-full px-3 py-2 text-xs bg-white/10 border border-white/10 rounded-xl text-slate-300 cursor-not-allowed"
                />
              </div>

              {/* Class (Auto) */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Class (Auto)
                </label>
                <input
                  type="text"
                  readOnly
                  value={selectedStudent ? getClassName(selectedStudent.classId) : '-'}
                  className="w-full px-3 py-2 text-xs bg-white/10 border border-white/10 rounded-xl text-slate-300 cursor-not-allowed"
                />
              </div>

              {/* Section (Auto) */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Section (Auto)
                </label>
                <input
                  type="text"
                  readOnly
                  value={selectedStudent ? getSectionName(selectedStudent.sectionId) : '-'}
                  className="w-full px-3 py-2 text-xs bg-white/10 border border-white/10 rounded-xl text-slate-300 cursor-not-allowed"
                />
              </div>

              {/* Academic Session * */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Academic Session <span className="text-rose-400">*</span>
                </label>
                <select
                  value={academicSession}
                  onChange={(e) => setAcademicSession(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-800 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-rose-400"
                >
                  <option value="2024-2025">2024 - 2025</option>
                  <option value="2025-2026">2025 - 2026</option>
                  <option value="2026-2027">2026 - 2027</option>
                </select>
              </div>

              {/* Month / Fee Period * */}
              <div className="sm:col-span-2 md:col-span-1">
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Month / Fee Period <span className="text-rose-400">*</span>
                </label>
                <select
                  value={feePeriod}
                  onChange={(e) => setFeePeriod(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-800 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-rose-400"
                >
                  <option value="January 2026">January 2026</option>
                  <option value="February 2026">February 2026</option>
                  <option value="March 2026">March 2026</option>
                  <option value="April 2026">April 2026</option>
                  <option value="May 2026">May 2026</option>
                  <option value="June 2026">June 2026</option>
                  <option value="July 2026">July 2026</option>
                  <option value="August 2026">August 2026</option>
                  <option value="September 2026">September 2026</option>
                  <option value="October 2026">October 2026</option>
                  <option value="November 2026">November 2026</option>
                  <option value="December 2026">December 2026</option>
                </select>
              </div>
            </div>
          </div>

          {/* SECTION 2: Fee Details (Dynamic Table) */}
          <div className="glass-panel p-4 sm:p-5 rounded-2xl border border-white/10 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-rose-400" />
                  <span>2. Fee Details</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Itemized fee heads breakdown and discounts</p>
              </div>

              <button
                type="button"
                onClick={addFeeHeadRow}
                className="px-3 py-1.5 bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white rounded-xl text-xs font-semibold border border-rose-500/30 transition-all flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Fee Head</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-white/5 text-slate-300 uppercase text-[10px] font-bold border-b border-white/10">
                  <tr>
                    <th className="py-2.5 px-3">Fee Head Name</th>
                    <th className="py-2.5 px-3 text-right">Amount (PKR)</th>
                    <th className="py-2.5 px-3 text-right">Discount (PKR)</th>
                    <th className="py-2.5 px-3 text-right font-bold">Net Amount (PKR)</th>
                    <th className="py-2.5 px-2 text-center w-12">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {feeHeads.map((fh) => {
                    const net = Math.max(0, (Number(fh.amount) || 0) - (Number(fh.discount) || 0));
                    return (
                      <tr key={fh.id} className="hover:bg-white/5 transition-colors">
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={fh.headName}
                            onChange={(e) => updateFeeHead(fh.id, 'headName', e.target.value)}
                            className="w-full px-2.5 py-1 text-xs bg-white/5 border border-white/15 rounded-lg text-white font-medium focus:outline-none focus:ring-1 focus:ring-rose-400"
                          />
                        </td>
                        <td className="py-2 px-3 text-right">
                          <input
                            type="number"
                            min="0"
                            value={fh.amount}
                            onChange={(e) => updateFeeHead(fh.id, 'amount', Number(e.target.value))}
                            className="w-32 ml-auto px-2.5 py-1 text-xs font-mono text-right bg-white/5 border border-white/15 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-rose-400"
                          />
                        </td>
                        <td className="py-2 px-3 text-right">
                          <input
                            type="number"
                            min="0"
                            value={fh.discount}
                            onChange={(e) => updateFeeHead(fh.id, 'discount', Number(e.target.value))}
                            className="w-28 ml-auto px-2.5 py-1 text-xs font-mono text-right bg-white/5 border border-white/15 rounded-lg text-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-400"
                          />
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-emerald-300">
                          PKR {net.toLocaleString()}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => removeFeeHead(fh.id)}
                            className="p-1 text-rose-400 hover:text-rose-200 hover:bg-rose-500/20 rounded-lg transition-colors"
                            title="Remove Head"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-white/5 font-bold border-t border-white/10 text-white">
                  <tr>
                    <td className="py-2.5 px-3">Gross Fee Heads Total</td>
                    <td className="py-2.5 px-3 text-right font-mono">PKR {feeHeadsGrossTotal.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-amber-300">- PKR {feeHeadsDiscountTotal.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-300">PKR {feeHeadsNetTotal.toLocaleString()}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* SECTION 3 & 4: Adjustments & Voucher Summary Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* 3. Adjustments */}
            <div className="glass-panel p-4 sm:p-5 rounded-2xl border border-white/10 space-y-4">
              <div className="border-b border-white/10 pb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-amber-400" />
                  <span>3. Adjustments & Arrears</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Previous dues, late fines & additional concessions</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Previous Balance / Arrears (PKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={previousBalance}
                    onChange={(e) => setPreviousBalance(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono bg-white/5 border border-white/15 rounded-xl text-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Fine / Late Fee (PKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={fineAmount}
                    onChange={(e) => setFineAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono bg-white/5 border border-white/15 rounded-xl text-rose-300 focus:outline-none focus:ring-1 focus:ring-rose-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Overall Concession / Discount (PKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={overallDiscount}
                    onChange={(e) => setOverallDiscount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono bg-white/5 border border-white/15 rounded-xl text-emerald-300 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Other / Miscellaneous Charges (PKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={otherCharges}
                    onChange={(e) => setOtherCharges(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono bg-white/5 border border-white/15 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-rose-400"
                  />
                </div>
              </div>
            </div>

            {/* 4. Voucher Summary Card */}
            <div className="bg-slate-950/70 p-5 rounded-2xl border border-rose-500/20 shadow-xl space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-rose-400" />
                    <span>4. Voucher Summary</span>
                  </h3>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    Calculated Live
                  </span>
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between items-center py-1 border-b border-dashed border-white/10">
                    <span className="text-slate-400">Total Base Fee:</span>
                    <span className="font-mono font-semibold text-white">Rs. {totalFee.toLocaleString()}</span>
                  </div>

                  <div className="flex justify-between items-center py-1 border-b border-dashed border-white/10">
                    <span className="text-slate-400">Total Discount / Concessions:</span>
                    <span className="font-mono font-semibold text-amber-300">- Rs. {totalDiscount.toLocaleString()}</span>
                  </div>

                  <div className="flex justify-between items-center py-1 border-b border-dashed border-white/10">
                    <span className="text-slate-400">Fine / Late Charges:</span>
                    <span className="font-mono font-semibold text-rose-300">+ Rs. {fine.toLocaleString()}</span>
                  </div>

                  <div className="flex justify-between items-center py-1 border-b border-dashed border-white/10">
                    <span className="text-slate-400">Previous Arrears / Balance:</span>
                    <span className="font-mono font-semibold text-amber-300">+ Rs. {prevBalance.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-white/15 bg-rose-950/30 p-3 rounded-xl border border-rose-500/30 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase text-slate-300 block">Net Payable Amount</span>
                  <span className="text-[11px] text-rose-300 font-medium">Final amount invoiced to student</span>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-extrabold font-mono text-emerald-300">
                    Rs. {netPayable.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 5: Payment Information */}
          <div className="glass-panel p-4 sm:p-5 rounded-2xl border border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-400" />
                  <span>5. Payment Information & Collection Counter</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Record immediate or partial fee collections</p>
              </div>

              <button
                type="button"
                onClick={handleQuickReceivePayment}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-emerald-600/20 transition-all flex items-center gap-1.5 shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Full Payment Received (Rs. {netPayable.toLocaleString()})</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {/* Payment Status */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Payment Status
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs bg-slate-800 border border-white/15 rounded-xl text-white font-bold focus:outline-none focus:ring-1 focus:ring-rose-400"
                >
                  <option value="due">Unpaid / Due</option>
                  <option value="partial">Partially Paid</option>
                  <option value="paid">Paid</option>
                  <option value="overdue">Overdue</option>
                </select>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs bg-slate-800 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-rose-400"
                >
                  <option value="cash">Cash (Bursar Office)</option>
                  <option value="bank_transfer">Bank Deposit (Allied Bank)</option>
                  <option value="online">Online App (EasyPaisa / JazzCash)</option>
                  <option value="cheque">Cheque / Pay Order</option>
                </select>
              </div>

              {/* Paid Amount */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Paid Amount (PKR)
                </label>
                <input
                  type="number"
                  min="0"
                  value={paidAmount}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setPaidAmount(val);
                    if (val >= netPayable && netPayable > 0) setPaymentStatus('paid');
                    else if (val > 0) setPaymentStatus('partial');
                    else setPaymentStatus('due');
                  }}
                  className="w-full px-3 py-2 text-xs font-mono font-bold bg-white/5 border border-white/15 rounded-xl text-emerald-300 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>

              {/* Payment Date */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Payment Date
                </label>
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-800 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-rose-400"
                />
              </div>

              {/* Transaction / Receipt No. */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Transaction / Receipt No.
                </label>
                <input
                  type="text"
                  placeholder="e.g. TRX-984210 or Bank Deposit Ref #"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-rose-400"
                />
              </div>

              {/* Payment Remarks */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Payment Remarks / Notes
                </label>
                <input
                  type="text"
                  placeholder="Optional remarks regarding concessions or fee policy"
                  value={paymentRemarks}
                  onChange={(e) => setPaymentRemarks(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-rose-400"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="p-4 bg-slate-900/95 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sticky bottom-0 z-20">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-rose-400" />
            <span>Supreme Public School Bursar & Accounts Desk</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              id="cancel-fee-form-button"
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs border border-white/10 transition-colors"
            >
              Cancel
            </button>

            {/* Receive Payment Quick Action */}
            <button
              id="receive-payment-button"
              type="button"
              onClick={() => {
                handleQuickReceivePayment();
                handleGenerateVoucher();
              }}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-emerald-600/20 transition-all flex items-center gap-1.5"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>💳 Receive Payment</span>
            </button>

            {/* Send WhatsApp */}
            <button
              id="send-whatsapp-fee-button"
              type="button"
              onClick={handleSendWhatsApp}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-semibold rounded-xl text-xs shadow-lg shadow-emerald-700/20 transition-all flex items-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>📱 Send WhatsApp</span>
            </button>

            {/* Print Voucher */}
            <button
              id="print-fee-voucher-button"
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-purple-600/20 transition-all flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>🖨️ Print Voucher</span>
            </button>

            {/* Generate / Save Voucher */}
            <button
              id="generate-save-fee-voucher-button"
              type="button"
              disabled={saving}
              onClick={handleGenerateVoucher}
              className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-rose-600/20 transition-all flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>{saving ? 'Generating...' : '💾 Generate Voucher'}</span>
            </button>
          </div>
        </div>

        {/* Student Search Modal Popup */}
        {showStudentSearch && (
          <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-white/20 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden p-4 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Search className="w-4 h-4 text-rose-400" />
                  <span>Select Student for Fee Voucher</span>
                </h3>
                <button
                  onClick={() => setShowStudentSearch(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Type student name, Roll #, or ID (e.g. STD-001)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-rose-400"
                />
              </div>

              <div className="max-h-64 overflow-y-auto space-y-1 divide-y divide-white/5">
                {filteredStudents.length === 0 ? (
                  <div className="p-4 text-center text-slate-400 text-xs">No students match search query</div>
                ) : (
                  filteredStudents.map((stu) => (
                    <button
                      key={stu.id}
                      onClick={() => handleSelectStudent(stu)}
                      className="w-full p-2.5 text-left hover:bg-white/10 rounded-xl transition-colors flex items-center justify-between group"
                    >
                      <div>
                        <span className="font-bold text-white block text-xs group-hover:text-rose-300 transition-colors">
                          {stu.fullName}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          ID: {stu.studentCode} | Father: {stu.fatherName} | Roll #{stu.rollNumber}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-slate-300 border border-white/10">
                        {getClassName(stu.classId)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
