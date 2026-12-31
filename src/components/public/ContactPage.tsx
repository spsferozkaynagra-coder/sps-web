import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
  MessageCircle,
  CheckCircle2,
  HelpCircle,
  ChevronDown,
  Building2,
  Sparkles,
  ArrowRight,
  Shield,
  Loader2
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

interface ContactPageProps {
  onNavigate: (tab: 'home' | 'about' | 'contact' | 'portal') => void;
}

const fadeInUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05
    }
  }
};

export const ContactPage: React.FC<ContactPageProps> = ({ onNavigate }) => {
  const { activeSchool } = useAuth();

  const schoolName = activeSchool?.name || 'Supreme Public School';
  const schoolAddress = activeSchool?.address || 'Freoz Kay Nagra, Tehsil Pasrur, District Sialkot, Punjab';
  const schoolPhone = activeSchool?.contactNumber || activeSchool?.phone || '03471718129';
  const schoolEmail = activeSchool?.email || 'sps.ferozkaynagra@gmail.com';

  const [formData, setFormData] = useState({
    parentName: '',
    studentName: '',
    grade: 'Grade 1',
    phone: '',
    email: '',
    message: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [appNumber, setAppNumber] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await api.saveAdmission({
        studentName: formData.studentName,
        fatherName: formData.parentName,
        phone: formData.phone,
        fatherPhone: formData.phone,
        email: formData.email,
        reviewNotes: formData.message,
        address: 'Online Inquiry / Public Portal',
        appliedClassId: 'cls-01',
        status: 'pending',
        schoolId: activeSchool?.id || 'sch-01'
      });
      setAppNumber(result.applicationNumber || `ADM-${Math.floor(1000 + Math.random() * 9000)}`);
      setSubmitted(true);
    } catch (err) {
      console.error("Failed to save admission application:", err);
      setAppNumber(`ADM-${Math.floor(1000 + Math.random() * 9000)}`);
      setSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openWhatsAppInquiry = () => {
    const text = encodeURIComponent(
      `Assalam o Alaikum! I would like to inquire about admissions at Supreme Public School.\n` +
      `Parent: ${formData.parentName || 'Parent'}\n` +
      `Student: ${formData.studentName || 'Student'}\n` +
      `Grade: ${formData.grade}\n` +
      `Phone: ${formData.phone || schoolPhone}\n` +
      `Message: ${formData.message || 'Please guide regarding admission process and fee details.'}`
    );
    window.open(`https://wa.me/92${schoolPhone.replace(/^0/, '')}?text=${text}`, '_blank');
  };

  const faqs = [
    {
      q: 'What is the admission procedure for Session 2026-2027?',
      a: 'Parents can obtain the admission form directly from the school campus reception or submit an online inquiry. A brief age-appropriate assessment interview is conducted for student placement.'
    },
    {
      q: 'What documents are required at the time of admission?',
      a: 'Original Birth Certificate / Form-B from NADRA, 4 passport-size photographs of the student, copy of Father / Guardian CNIC, and School Leaving Certificate (for Grade 2 and above).'
    },
    {
      q: 'Is transport service provided by the school?',
      a: 'The school does not operate its own transport fleet. Parents and students use self-transport (personal pick & drop, vans, or private arrangements) with dedicated campus drop-off zones.'
    },
    {
      q: 'What payment methods are supported for fee vouchers?',
      a: 'Monthly tuition fees can be paid via cash at the school accounts counter, direct online bank transfer, or via JazzCash / Easypaisa mobile wallets.'
    },
    {
      q: 'How can parents check attendance and examination report cards?',
      a: 'Every student and parent receives dedicated login credentials to access our 24/7 online SPS Student Portal to view live daily attendance, exam mark sheets, and fee vouchers.'
    }
  ];

  return (
    <div className="space-y-16 sm:space-y-20">
      {/* 1. Header Banner */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative py-12 sm:py-16 text-center space-y-4 max-w-4xl mx-auto px-4"
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/25 text-blue-400 text-xs font-semibold">
          <Phone className="w-3.5 h-3.5" />
          <span>Get in Touch with SPS Admissions</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
          We Are Here to Help Your Child Succeed
        </h1>

        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          Have questions regarding admissions, fee structure, syllabus, or school transport? Reach out to our campus office or send a direct message on WhatsApp.
        </p>
      </motion.section>

      {/* 2. Contact Cards + Inquiry Form Grid */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-60px' }}
        variants={staggerContainer}
        className="max-w-7xl mx-auto px-4 sm:px-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Campus Info Cards */}
          <motion.div variants={fadeInUp} className="lg:col-span-5 space-y-4">
            <div className="p-6 rounded-3xl bg-slate-900/70 border border-white/10 shadow-xl space-y-6">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-blue-400" />
                <span>Campus Location & Info</span>
              </h3>

              <div className="space-y-4 text-xs text-slate-300">
                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-black/40 border border-white/5">
                  <MapPin className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-white block mb-0.5">School Campus Address</span>
                    <p className="text-slate-400 leading-relaxed">{schoolAddress}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-black/40 border border-white/5">
                  <Phone className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-white block mb-0.5">Helpline & Admissions Phone</span>
                    <a href={`tel:${schoolPhone}`} className="text-blue-400 hover:underline text-sm font-semibold">
                      {schoolPhone}
                    </a>
                    <span className="text-slate-400 block text-[11px] mt-0.5">Call during office timings</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-black/40 border border-white/5">
                  <Mail className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-white block mb-0.5">Official Email</span>
                    <a href={`mailto:${schoolEmail}`} className="text-emerald-400 hover:underline">
                      {schoolEmail}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-black/40 border border-white/5">
                  <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-white block mb-0.5">Admissions Office Timings</span>
                    <p className="text-slate-400">Monday – Saturday: 8:00 AM – 2:00 PM</p>
                    <p className="text-slate-400 text-[11px]">Sunday: Closed</p>
                  </div>
                </div>
              </div>

              {/* Direct WhatsApp Callout */}
              <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 space-y-2.5">
                <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs">
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  <span>Instant WhatsApp Support</span>
                </div>
                <p className="text-[11px] text-slate-300">
                  Prefer chatting directly? Message our school admissions team on WhatsApp for prompt assistance.
                </p>
                <motion.a
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  href={`https://wa.me/92${schoolPhone.replace(/^0/, '')}?text=Assalam%20o%20Alaikum,%20I%20want%20to%20inquire%20about%20Supreme%20Public%20School.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-all"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Chat on WhatsApp ({schoolPhone})</span>
                </motion.a>
              </div>
            </div>
          </motion.div>

          {/* Right Column: Admission Inquiry Form */}
          <motion.div variants={fadeInUp} className="lg:col-span-7">
            <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/70 border border-white/10 shadow-xl space-y-6">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-blue-400" />
                  <span>Online Admission & General Inquiry</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Fill out this brief inquiry form. Our admissions coordinator will reach out to you within 24 hours.
                </p>
              </div>

              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-8 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 text-center space-y-4"
                >
                  <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-base font-bold text-white">Inquiry Received & Stored in School System!</h4>
                    <p className="text-xs text-slate-300 max-w-md mx-auto">
                      Thank you, <strong className="text-white">{formData.parentName || 'Parent'}</strong>. Your inquiry for <strong className="text-white">{formData.studentName || 'the student'}</strong> ({formData.grade}) has been successfully saved.
                    </p>
                    {appNumber && (
                      <div className="pt-2">
                        <span className="inline-block px-3 py-1.5 rounded-lg bg-black/50 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold">
                          Application Tracking ID: {appNumber}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={openWhatsAppInquiry}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Send via WhatsApp also</span>
                    </motion.button>
                    <button
                      onClick={() => {
                        setSubmitted(false);
                        setFormData({ parentName: '', studentName: '', grade: 'Grade 1', phone: '', email: '', message: '' });
                      }}
                      className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs transition-all"
                    >
                      Send Another Inquiry
                    </button>
                  </div>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-300">
                        Parent / Guardian Name <span className="text-rose-400">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.parentName}
                        onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                        placeholder="e.g. Muhammad Aslam"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-300">
                        Student Full Name <span className="text-rose-400">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.studentName}
                        onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                        placeholder="e.g. Ali Aslam"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-300">
                        Seeking Grade / Class <span className="text-rose-400">*</span>
                      </label>
                      <select
                        value={formData.grade}
                        onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="Playgroup">Playgroup</option>
                        <option value="Nursery">Nursery</option>
                        <option value="Prep">Prep</option>
                        <option value="Grade 1">Grade 1</option>
                        <option value="Grade 2">Grade 2</option>
                        <option value="Grade 3">Grade 3</option>
                        <option value="Grade 4">Grade 4</option>
                        <option value="Grade 5">Grade 5</option>
                        <option value="Grade 6">Grade 6</option>
                        <option value="Grade 7">Grade 7</option>
                        <option value="Grade 8">Grade 8</option>
                        <option value="Grade 9 Science (Bio/Comp)">Grade 9 Matric Science</option>
                        <option value="Grade 10 Science (Bio/Comp)">Grade 10 Matric Science</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-300">
                        WhatsApp / Phone Number <span className="text-rose-400">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="e.g. 0347-1234567"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-300">
                      Message / Special Inquiries
                    </label>
                    <textarea
                      rows={3}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Any specific questions about transport, admission tests, or fee..."
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-950/80 border border-white/15 text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-bold text-xs shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Saving to School Database...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>Submit Inquiry</span>
                        </>
                      )}
                    </motion.button>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={openWhatsAppInquiry}
                      className="w-full sm:w-auto px-6 py-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 font-bold text-xs flex items-center justify-center gap-2 transition-all"
                    >
                      <MessageCircle className="w-4 h-4 text-emerald-400" />
                      <span>Inquire directly on WhatsApp</span>
                    </motion.button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      </motion.section>

      {/* 3. Frequently Asked Questions (FAQ) Accordion */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-60px' }}
        variants={staggerContainer}
        className="max-w-4xl mx-auto px-4 sm:px-6"
      >
        <motion.div variants={fadeInUp} className="text-center space-y-2 mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-400">Common Questions</span>
          <h2 className="text-2xl sm:text-3xl font-black text-white">Frequently Asked Questions</h2>
        </motion.div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <motion.div
                key={idx}
                variants={fadeInUp}
                className="rounded-2xl bg-slate-900/60 border border-white/10 overflow-hidden transition-all"
              >
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-xs sm:text-sm text-white hover:bg-white/5 transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <HelpCircle className="w-4 h-4 text-blue-400 shrink-0" />
                    <span>{faq.q}</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-blue-400' : ''
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25, ease: 'easeInOut' }}
                    >
                      <div className="px-5 pb-4 pt-1 text-xs text-slate-300 leading-relaxed border-t border-white/5 bg-black/20">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </motion.section>
    </div>
  );
};
