import React, { useState, useMemo } from 'react';
import {
  Student,
  FeeVoucher,
  AttendanceRecord,
  ExamMark,
  Teacher,
  ClassItem
} from '../../types';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Filter,
  CheckSquare,
  Square,
  RefreshCw,
  Search,
  Sparkles,
  Sliders
} from 'lucide-react';

interface Props {
  students: Student[];
  vouchers: FeeVoucher[];
  attendance: AttendanceRecord[];
  marks: ExamMark[];
  teachers: Teacher[];
  classes: ClassItem[];
  onOpenPrintModal: (title: string, data: any[], columns: { key: string; label: string }[]) => void;
}

type EntityType = 'students' | 'vouchers' | 'attendance' | 'marks' | 'teachers';

export const CustomReportBuilder: React.FC<Props> = ({
  students,
  vouchers,
  attendance,
  marks,
  teachers,
  classes,
  onOpenPrintModal
}) => {
  const [selectedEntity, setSelectedEntity] = useState<EntityType>('students');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterClass, setFilterClass] = useState('all');

  // Fields definition per entity
  const entityFields: Record<EntityType, { key: string; label: string }[]> = {
    students: [
      { key: 'code', label: 'Student Code / Roll' },
      { key: 'name', label: 'Student Full Name' },
      { key: 'father', label: 'Father Name' },
      { key: 'class', label: 'Class / Grade' },
      { key: 'gender', label: 'Gender' },
      { key: 'bloodGroup', label: 'Blood Group' },
      { key: 'phone', label: 'Contact Phone' },
      { key: 'status', label: 'Enrollment Status' },
    ],
    vouchers: [
      { key: 'voucherNumber', label: 'Voucher Number' },
      { key: 'studentName', label: 'Student Name' },
      { key: 'billingMonth', label: 'Billing Month' },
      { key: 'totalAmount', label: 'Invoiced Amount (PKR)' },
      { key: 'paidAmount', label: 'Paid Amount (PKR)' },
      { key: 'dueAmount', label: 'Due Balance (PKR)' },
      { key: 'dueDate', label: 'Due Date' },
      { key: 'status', label: 'Payment Status' },
    ],
    attendance: [
      { key: 'studentId', label: 'Student ID' },
      { key: 'date', label: 'Date' },
      { key: 'classId', label: 'Class' },
      { key: 'status', label: 'Attendance Status' },
      { key: 'remarks', label: 'Remarks / Reason' },
    ],
    marks: [
      { key: 'studentId', label: 'Student ID' },
      { key: 'examId', label: 'Exam' },
      { key: 'subjectId', label: 'Subject' },
      { key: 'percentage', label: 'Percentage (%)' },
      { key: 'grade', label: 'Assigned Grade' },
      { key: 'passStatus', label: 'Pass / Fail' },
    ],
    teachers: [
      { key: 'name', label: 'Faculty Name' },
      { key: 'designation', label: 'Designation' },
      { key: 'department', label: 'Department' },
      { key: 'qualification', label: 'Qualification' },
      { key: 'phone', label: 'Phone' },
      { key: 'status', label: 'Status' },
    ]
  };

  // Selected Columns State
  const [selectedColumns, setSelectedColumns] = useState<string[]>([
    'code', 'name', 'father', 'class', 'gender', 'phone', 'status'
  ]);

  const handleEntityChange = (newEntity: EntityType) => {
    setSelectedEntity(newEntity);
    setSelectedColumns(entityFields[newEntity].map(f => f.key));
  };

  const toggleColumn = (key: string) => {
    if (selectedColumns.includes(key)) {
      if (selectedColumns.length > 1) {
        setSelectedColumns(selectedColumns.filter(c => c !== key));
      }
    } else {
      setSelectedColumns([...selectedColumns, key]);
    }
  };

  // Normalized dataset based on entity
  const rawData = useMemo(() => {
    if (selectedEntity === 'students') {
      return students.map(s => {
        const cls = classes.find(c => c.id === s.classId)?.name || s.classId || '-';
        return {
          code: s.studentCode || s.registrationNumber || s.rollNumber || s.id.slice(0, 6),
          name: s.fullName || `${s.firstName || ''} ${s.lastName || ''}`,
          father: s.fatherName || '-',
          class: cls,
          classId: s.classId,
          gender: s.gender || '-',
          bloodGroup: s.bloodGroup || '-',
          phone: s.contactNumber || s.fatherPhone || '-',
          status: s.status || 'Active'
        };
      });
    }

    if (selectedEntity === 'vouchers') {
      return vouchers.map(v => ({
        voucherNumber: v.voucherNumber || v.id.slice(0, 8),
        studentName: v.studentName || '-',
        billingMonth: v.billingMonth || '-',
        totalAmount: v.totalAmount?.toLocaleString() || '0',
        paidAmount: v.paidAmount?.toLocaleString() || '0',
        dueAmount: v.dueAmount?.toLocaleString() || '0',
        dueDate: v.dueDate || '-',
        status: v.status || 'due',
        classId: v.classId
      }));
    }

    if (selectedEntity === 'attendance') {
      return attendance.map(a => {
        const student = students.find(s => s.id === a.studentId);
        const cls = classes.find(c => c.id === a.classId)?.name || a.classId || '-';
        return {
          studentId: student ? (student.fullName || student.studentCode || a.studentId) : a.studentId,
          date: a.date || '-',
          classId: cls,
          status: a.status?.toUpperCase() || 'PRESENT',
          remarks: a.remarks || '-'
        };
      });
    }

    if (selectedEntity === 'marks') {
      return marks.map(m => {
        const student = students.find(s => s.id === m.studentId);
        return {
          studentId: student ? (student.fullName || student.studentCode || m.studentId) : m.studentId,
          examId: m.examId || 'Annual 2025-26',
          subjectId: m.subjectId || 'Core Subject',
          percentage: `${m.percentage || 0}%`,
          grade: m.grade || 'A',
          passStatus: (m.passStatus || (m.percentage >= 40 ? 'PASS' : 'FAIL')).toUpperCase(),
          classId: m.classId
        };
      });
    }

    if (selectedEntity === 'teachers') {
      return teachers.map(t => ({
        name: t.fullName || `${t.firstName || ''} ${t.lastName || ''}`,
        designation: t.designation || 'Teacher',
        department: t.department || 'Academics',
        qualification: t.qualification || 'Master / B.Ed',
        phone: t.phone || '-',
        status: t.status || 'Active'
      }));
    }

    return [];
  }, [selectedEntity, students, vouchers, attendance, marks, teachers, classes]);

  // Apply filters & search
  const filteredData = useMemo(() => {
    return rawData.filter(item => {
      if (filterClass !== 'all' && (item as any).classId && (item as any).classId !== filterClass) {
        return false;
      }
      if (searchTerm.trim() === '') return true;
      return Object.values(item).some(val =>
        String(val).toLowerCase().includes(searchTerm.toLowerCase())
      );
    });
  }, [rawData, filterClass, searchTerm]);

  // CSV Exporter
  const exportCustomCSV = () => {
    const activeCols = entityFields[selectedEntity].filter(f => selectedColumns.includes(f.key));
    const headers = activeCols.map(c => `"${c.label}"`);
    const rows = filteredData.map(row =>
      activeCols.map(col => `"${(row as any)[col.key] || ''}"`).join(',')
    );

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `custom_${selectedEntity}_report_${new Date().toISOString().slice(0, 10)}.csv`);
    void import('../../utils/driveArchiveHelper').then(({ archiveCsvToDrive }) => archiveCsvToDrive({ fileName: `custom_${selectedEntity}_report_${new Date().toISOString().slice(0, 10)}.csv`, csvContent: csvContent, driveCategory: 'Executive Reports', scope: 'school' }));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    const activeCols = entityFields[selectedEntity].filter(f => selectedColumns.includes(f.key));
    const title = `Official ${selectedEntity.toUpperCase()} Analytical Dossier`;
    onOpenPrintModal(title, filteredData, activeCols);
  };

  return (
    <div className="space-y-6">
      {/* Entity Selection Tabs */}
      <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/80">
        <div className="flex items-center gap-2 mb-4">
          <Sliders className="w-4 h-4 text-indigo-400" />
          <h3 className="text-sm font-bold text-white">Custom Query & Report Engine</h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {(['students', 'vouchers', 'attendance', 'marks', 'teachers'] as EntityType[]).map((ent) => (
            <button
              key={ent}
              onClick={() => handleEntityChange(ent)}
              className={`p-3 rounded-xl text-xs font-bold capitalize transition-all border ${
                selectedEntity === ent
                  ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20'
                  : 'bg-slate-900/60 border-slate-700/60 text-slate-400 hover:text-white hover:bg-slate-700/40'
              }`}
            >
              {ent === 'vouchers' ? 'Fee Vouchers' : ent === 'marks' ? 'Exam Marks' : ent}
            </button>
          ))}
        </div>

        {/* Column Selectors */}
        <div className="mt-5 pt-4 border-t border-slate-700/60">
          <p className="text-xs font-semibold text-slate-300 mb-3">Included Data Fields & Columns:</p>
          <div className="flex flex-wrap gap-2">
            {entityFields[selectedEntity].map((field) => {
              const isSelected = selectedColumns.includes(field.key);
              return (
                <button
                  key={field.key}
                  onClick={() => toggleColumn(field.key)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                    isSelected
                      ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300'
                      : 'bg-slate-900/40 border-slate-800 text-slate-500 hover:text-slate-400'
                  }`}
                >
                  {isSelected ? <CheckSquare className="w-3.5 h-3.5 text-indigo-400" /> : <Square className="w-3.5 h-3.5" />}
                  <span>{field.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filter and Action Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-800/60 p-4 rounded-2xl border border-slate-700/60">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search filtered dataset..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-xs text-white rounded-xl pl-9 pr-3 py-2 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {(selectedEntity === 'students' || selectedEntity === 'vouchers' || selectedEntity === 'attendance' || selectedEntity === 'marks') && (
            <select
              value={filterClass}
              onChange={e => setFilterClass(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
            >
              <option value="all">All Classes</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            onClick={exportCustomCSV}
            className="flex items-center gap-2 px-3.5 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 rounded-xl text-xs font-semibold transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV ({filteredData.length})
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/20 transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Official PDF
          </button>
        </div>
      </div>

      {/* Real-Time Preview Table */}
      <div className="bg-slate-800/80 rounded-2xl border border-slate-700/80 overflow-hidden">
        <div className="p-4 border-b border-slate-700/80 flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Live Preview ({filteredData.length} Records)
          </h4>
          <span className="text-[11px] text-slate-400">
            Showing {selectedColumns.length} fields
          </span>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 sticky top-0 border-b border-slate-700/80">
              <tr>
                {entityFields[selectedEntity]
                  .filter(f => selectedColumns.includes(f.key))
                  .map(col => (
                    <th key={col.key} className="p-3 whitespace-nowrap font-bold">
                      {col.label}
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50 text-slate-300">
              {filteredData.slice(0, 25).map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-700/30 transition-colors">
                  {entityFields[selectedEntity]
                    .filter(f => selectedColumns.includes(f.key))
                    .map(col => (
                      <td key={col.key} className="p-3 whitespace-nowrap">
                        {(row as any)[col.key] || '-'}
                      </td>
                    ))}
                </tr>
              ))}
              {filteredData.length === 0 && (
                <tr>
                  <td colSpan={selectedColumns.length} className="p-8 text-center text-slate-400">
                    No matching records found for the applied criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
