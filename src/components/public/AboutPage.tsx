import React, { useState, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform, useReducedMotion } from 'motion/react';
import { FloatingElement } from '../common/ParallaxEffect';
import {
  GraduationCap,
  Sparkles,
  Shield,
  Target,
  Eye,
  Award,
  BookOpen,
  Building2,
  Users,
  CheckCircle2,
  Trophy,
  Heart,
  Droplets,
  Bus,
  ShieldCheck,
  Video,
  ArrowRight,
  HelpCircle,
  ChevronDown
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface AboutPageProps {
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

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const { activeSchool } = useAuth();
  const schoolName = activeSchool?.name || 'Supreme Public School';
  const shouldReduceMotion = useReducedMotion();

  // Scroll Parallax Refs
  const headerRef = useRef<HTMLDivElement>(null);
  const visionRef = useRef<HTMLDivElement>(null);
  const facilitiesRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress: headerScroll } = useScroll({
    target: headerRef,
    offset: ['start start', 'end start']
  });
  const headerY = useTransform(headerScroll, [0, 1], [0, shouldReduceMotion ? 0 : 25]);

  const { scrollYProgress: visionScroll } = useScroll({
    target: visionRef,
    offset: ['start end', 'end start']
  });
  const visionY1 = useTransform(visionScroll, [0, 1], [shouldReduceMotion ? 0 : 20, shouldReduceMotion ? 0 : -20]);
  const visionY2 = useTransform(visionScroll, [0, 1], [shouldReduceMotion ? 0 : -15, shouldReduceMotion ? 0 : 15]);

  const { scrollYProgress: facScroll } = useScroll({
    target: facilitiesRef,
    offset: ['start end', 'end start']
  });
  const facBgY = useTransform(facScroll, [0, 1], [shouldReduceMotion ? 0 : -35, shouldReduceMotion ? 0 : 35]);

  const facilities = [
    {
      title: 'Science & Practical Laboratories',
      desc: 'Equipped with apparatus, scientific charts, microscopes, and demonstration models for BISE matriculation science experiments.',
      icon: <Building2 className="w-6 h-6 text-blue-400" />
    },
    {
      title: 'Activity Hall & Sports Grounds',
      desc: 'Dedicated grounds for cricket, badminton, athletics, annual sports galas, and character-building co-curricular events.',
      icon: <Trophy className="w-6 h-6 text-emerald-400" />
    },
    {
      title: 'Rich School Library & Reading Hub',
      desc: 'Extensive repository of reference textbooks, Islamic literature, storybooks, encyclopedias, and academic journals.',
      icon: <BookOpen className="w-6 h-6 text-amber-400" />
    },
    {
      title: 'Safe Campus & CCTV Surveillance',
      desc: '24/7 round-the-clock CCTV cameras covering corridors, entrance gates, and boundary perimeters for student security.',
      icon: <Video className="w-6 h-6 text-purple-400" />
    },
    {
      title: 'Self Transport / Pick & Drop Facility',
      desc: 'Dedicated safe parking and designated pick & drop zones for parents and self-arranged transport.',
      icon: <Bus className="w-6 h-6 text-rose-400" />
    },
    {
      title: 'Clean RO Drinking Water & Hygiene',
      desc: 'Industrial-grade Reverse Osmosis (RO) water purification plant ensuring 100% hygienic water for all children and faculty.',
      icon: <Droplets className="w-6 h-6 text-cyan-400" />
    }
  ];

  const values = [
    {
      title: 'Academic Excellence',
      desc: 'Relentless dedication to conceptual clarity, high board scores, and continuous teacher training.',
      icon: <Award className="w-5 h-5 text-amber-400" />
    },
    {
      title: 'Moral & Spiritual Integrity',
      desc: 'Instilling Islamic teachings, honesty, empathy, respect for elders, and community duty.',
      icon: <Heart className="w-5 h-5 text-rose-400" />
    },
    {
      title: 'Modern Digital Innovation',
      desc: 'Integrating cloud databases, digital report cards, and parent portals to streamline education.',
      icon: <Sparkles className="w-5 h-5 text-blue-400" />
    },
    {
      title: 'Individual Attention',
      desc: 'Healthy teacher-student ratios ensuring every child receives dedicated support and mentoring.',
      icon: <Users className="w-5 h-5 text-emerald-400" />
    }
  ];

  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const aboutFaqs = [
    {
      q: 'What is the institutional history and heritage of Supreme Public School?',
      a: 'Supreme Public School was established in 2014 in Feroz Kay Nagra, Tehsil Pasrur, District Sialkot, with the commitment to provide top-tier, affordable, and holistic education combining academic rigor with Islamic ethical values.'
    },
    {
      q: 'What is the teacher-to-student ratio and classroom environment?',
      a: 'We maintain an optimal 1:20 to 1:25 teacher-student ratio. This ensures individualized coaching, homework supervision, and personalized developmental care for every learner.'
    },
    {
      q: 'How does the school ensure safety, hygiene, and security on campus?',
      a: 'The campus features 24/7 CCTV surveillance, boundary wall security, dedicated security guards, multi-stage RO filtered mineral drinking water, and separated washroom/hygiene facilities for each wing.'
    },
    {
      q: 'What makes Supreme Public School distinctive in Pasrur Tehsil?',
      a: 'Our integrated digital management system (student/parent portal with online fee vouchers & report cards), dedicated science lab experiments, focus on spoken English proficiency, and continuous parent-teacher engagement set us apart.'
    },
    {
      q: 'How are moral training (Tarbiyah) and character building integrated?',
      a: 'Daily morning assemblies include Quran recitation with translation, Hadith reflections, moral speeches, national anthem, and character awards celebrating honesty, kindness, and punctuality.'
    }
  ];

  return (
    <div className="space-y-16 sm:space-y-20">
      {/* 1. Top Header Banner */}
      <section
        ref={headerRef}
        className="relative py-12 sm:py-16 text-center space-y-5 max-w-4xl mx-auto px-4 overflow-hidden"
      >
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ y: headerY }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-5"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/25 text-blue-400 text-xs font-semibold">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>About {schoolName}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight sm:leading-snug">
            Empowering Generations with Knowledge & Character
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-3xl mx-auto">
            Located in Freoz Kay Nagra, Tehsil Pasrur, District Sialkot, Supreme Public School has been a trusted beacon of scholastic excellence, ethical discipline, and modern pedagogical development.
          </p>
        </motion.div>
      </section>

      {/* 2. Vision & Mission Grid */}
      <section
        ref={visionRef}
        className="relative max-w-7xl mx-auto px-4 sm:px-6"
      >
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={staggerContainer}
          className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8"
        >
          {/* Mission */}
          <motion.div
            variants={fadeInUp}
            style={{ y: visionY1 }}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className="p-8 rounded-3xl bg-slate-900/70 border border-white/10 hover:border-blue-500/40 shadow-xl space-y-4 relative overflow-hidden transition-colors"
          >
            <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Target className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white">Our Mission</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              To provide a dynamic, inclusive, and technologically advanced learning ecosystem that enables students to master core academic disciplines, cultivate moral integrity, and develop the creative problem-solving skills required in a global society.
            </p>
            <ul className="space-y-2 pt-2 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-400" />
                <span>Exemplary Board & Matric Examination Performance</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-400" />
                <span>Character building infused with Islamic moral ethics</span>
              </li>
            </ul>
          </motion.div>

          {/* Vision */}
          <motion.div
            variants={fadeInUp}
            style={{ y: visionY2 }}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className="p-8 rounded-3xl bg-slate-900/70 border border-white/10 hover:border-emerald-500/40 shadow-xl space-y-4 relative overflow-hidden transition-colors"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Eye className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white">Our Vision</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              To be recognized as the premier educational center of excellence in District Sialkot, renowned for producing enlightened leaders, innovative thinkers, and compassionate individuals equipped to excel in higher education and professional life.
            </p>
            <ul className="space-y-2 pt-2 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>100% Digital Portals for Transparent Parent-Teacher Sync</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Future-ready STEM curriculum and communication mastery</span>
              </li>
            </ul>
          </motion.div>
        </motion.div>
      </section>

      {/* 3. Core Values */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-60px' }}
        variants={staggerContainer}
        className="max-w-7xl mx-auto px-4 sm:px-6"
      >
        <motion.div variants={fadeInUp} className="text-center max-w-2xl mx-auto space-y-3 mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-400">Pillars of SPS</span>
          <h2 className="text-2xl sm:text-3xl font-black text-white leading-snug">Our Guiding Values</h2>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {values.map((v, idx) => (
            <motion.div
              key={idx}
              variants={fadeInUp}
              whileHover={{ scale: 1.02, y: -2 }}
              className="p-6 rounded-2xl bg-slate-900/50 border border-white/10 space-y-3 hover:border-amber-500/40 transition-colors"
            >
              <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
                {v.icon}
              </div>
              <h4 className="text-sm font-bold text-white leading-snug">{v.title}</h4>
              <p className="text-xs text-slate-400 leading-relaxed">{v.desc}</p>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* 4. Campus Facilities Showcase */}
      <section
        ref={facilitiesRef}
        className="relative max-w-7xl mx-auto px-4 sm:px-6 overflow-hidden"
      >
        {/* Parallax Ambient Background */}
        <motion.div
          style={{ y: facBgY }}
          className="absolute -top-12 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none -z-10"
        />

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={staggerContainer}
        >
          <motion.div variants={fadeInUp} className="text-center max-w-2xl mx-auto space-y-3 mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-400">Campus Infrastructure</span>
            <h2 className="text-2xl sm:text-3xl font-black text-white leading-snug">State-of-the-Art Facilities</h2>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              A secure, modern, and stimulating physical environment built for optimal student engagement.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {facilities.map((fac, idx) => (
            <motion.div
              key={idx}
              variants={fadeInUp}
              whileHover={{ y: -4 }}
              className="p-6 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-blue-500/40 transition-colors space-y-3"
            >
              <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
                {fac.icon}
              </div>
              <h4 className="text-base font-bold text-white">{fac.title}</h4>
              <p className="text-xs text-slate-400 leading-relaxed">{fac.desc}</p>
            </motion.div>
          ))}
        </div>
        </motion.div>
      </section>

      {/* 6. About & Institutional FAQ */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-60px' }}
        variants={staggerContainer}
        className="max-w-4xl mx-auto px-4 sm:px-6"
      >
        <motion.div variants={fadeInUp} className="text-center space-y-3.5 mb-10 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Frequently Asked Questions</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-snug sm:leading-normal">
            Everything You Need to Know About {schoolName}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Insights into our heritage, teaching philosophy, campus security, and academic standards.
          </p>
        </motion.div>

        <div className="space-y-3">
          {aboutFaqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <motion.div
                key={idx}
                variants={fadeInUp}
                className={`rounded-2xl border transition-colors duration-200 overflow-hidden ${
                  isOpen
                    ? 'bg-slate-900/90 border-blue-500/40 shadow-lg shadow-blue-500/5'
                    : 'bg-slate-900/40 border-white/10 hover:border-white/20'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 focus:outline-none"
                >
                  <span className="text-xs sm:text-sm font-bold text-white leading-snug">
                    {faq.q}
                  </span>
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-300 ${
                      isOpen ? 'bg-blue-600 text-white rotate-180' : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25, ease: 'easeInOut' }}
                    >
                      <div className="px-5 pb-4 pt-1 border-t border-white/5 text-xs text-slate-300 leading-relaxed">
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

      {/* 7. CTA Banner */}
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-60px' }}
        variants={fadeInUp}
        className="max-w-7xl mx-auto px-4 sm:px-6"
      >
        <div className="p-8 sm:p-10 rounded-3xl bg-slate-900 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-xl font-bold text-white">Want to visit our campus in Pasrur?</h3>
            <p className="text-xs text-slate-400">Our admissions office is open Monday to Saturday from 8:00 AM to 2:00 PM.</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onNavigate('contact')}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2"
            >
              <span>Get Directions & Contact</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </div>
        </div>
      </motion.section>
    </div>
  );
};
