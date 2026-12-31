import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform, useReducedMotion } from 'motion/react';
import {
  GraduationCap,
  Sparkles,
  BookOpen,
  Users,
  ShieldCheck,
  Building2,
  Calendar,
  CheckCircle2,
  ArrowRight,
  MessageCircle,
  FileText,
  FlaskConical,
  HeartHandshake,
  HelpCircle,
  ChevronDown,
  TrendingUp,
  Check,
  Lock
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Announcement } from '../../types';

interface HomePageProps {
  onNavigate: (tab: 'home' | 'about' | 'contact' | 'portal') => void;
}

// Staggered & Fade-in Motion Variants
const fadeInUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.05
    }
  }
};

// Reusable Animated Counter Component
const AnimatedNumber: React.FC<{ value: number; suffix?: string; duration?: number }> = ({
  value,
  suffix = '',
  duration = 1800
}) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    let animationFrameId: number;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(easeOut * value));

      if (progress < 1) {
        animationFrameId = window.requestAnimationFrame(step);
      } else {
        setCount(value);
      }
    };

    animationFrameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(animationFrameId);
  }, [value, duration]);

  return (
    <span>
      {count.toLocaleString()}{suffix}
    </span>
  );
};

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const { activeSchool } = useAuth();
  const currentPrincipalName = activeSchool?.principalName || 'Prof. Dr. Haris Mahmood';
  const currentPrincipalPhoto =
    activeSchool?.principalPhoto ||
    activeSchool?.principalImage ||
    'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=300&auto=format&fit=crop&q=80';

  const [liveStats, setLiveStats] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    totalClasses: 0,
    passRate: 100
  });
  const [dynamicAnnouncements, setDynamicAnnouncements] = useState<Announcement[]>([]);
  const [, setIsLoading] = useState(true);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isDesktop, setIsDesktop] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  // Scroll target refs for section-by-section parallax
  const heroRef = useRef<HTMLDivElement>(null);
  const academicRef = useRef<HTMLDivElement>(null);
  const principalRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  // 1. Scroll Parallax Transforms
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start']
  });
  const heroBgY1 = useTransform(heroScroll, [0, 1], [0, shouldReduceMotion ? 0 : 120]);
  const heroBgY2 = useTransform(heroScroll, [0, 1], [0, shouldReduceMotion ? 0 : -80]);
  const heroContentY = useTransform(heroScroll, [0, 1], [0, shouldReduceMotion ? 0 : 30]);
  const heroParallaxLayer1 = useTransform(heroScroll, [0, 1], [0, shouldReduceMotion ? 0 : -150]);
  const heroParallaxLayer2 = useTransform(heroScroll, [0, 1], [0, shouldReduceMotion ? 0 : 100]);
  const heroParallaxLayer3 = useTransform(heroScroll, [0, 1], [0, shouldReduceMotion ? 0 : -220]);

  useEffect(() => {
    const checkDesktop = () => {
      const hasFinePointer = window.matchMedia('(pointer: fine)').matches;
      const isWideScreen = window.innerWidth >= 768;
      setIsDesktop(hasFinePointer && isWideScreen);
    };
    checkDesktop();
    window.addEventListener('resize', checkDesktop);
    return () => window.removeEventListener('resize', checkDesktop);
  }, []);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDesktop || shouldReduceMotion) return;
    const { clientX, clientY } = e;
    const x = (clientX / (window.innerWidth || 1) - 0.5) * 20;
    const y = (clientY / (window.innerHeight || 1) - 0.5) * 20;
    setMousePos({ x, y });
  };

  const schoolPhone = activeSchool?.contactNumber || activeSchool?.phone || '03471718129';

  // Load dynamic statistics and announcements
  useEffect(() => {
    let isMounted = true;
    const fetchDynamicData = async () => {
      try {
        const [statsData, announcementsData, classesData] = await Promise.allSettled([
          api.getStats(),
          api.getAnnouncements(),
          api.getClasses()
        ]);

        if (!isMounted) return;

        let studentsCount = 0;
        let teachersCount = 0;
        let classesCount = 0;

        if (statsData.status === 'fulfilled' && statsData.value) {
          if (typeof statsData.value.totalStudents === 'number') studentsCount = statsData.value.totalStudents;
          if (typeof statsData.value.totalTeachers === 'number') teachersCount = statsData.value.totalTeachers;
          if (typeof statsData.value.totalClasses === 'number') classesCount = statsData.value.totalClasses;
        }
        if (classesData.status === 'fulfilled' && Array.isArray(classesData.value)) {
          classesCount = Math.max(classesCount, classesData.value.length);
        }

        setLiveStats({
          totalStudents: studentsCount,
          totalTeachers: teachersCount,
          totalClasses: classesCount,
          passRate: 100
        });

        if (announcementsData.status === 'fulfilled' && Array.isArray(announcementsData.value) && announcementsData.value.length > 0) {
          setDynamicAnnouncements(announcementsData.value.slice(0, 3));
        }
      } catch (err) {
        console.error("Error loading dynamic data for public home:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchDynamicData();
    return () => {
      isMounted = false;
    };
  }, []);

  // -------------------------------------------------------------
  // STATIC CONFIGURATIONS
  // -------------------------------------------------------------
  const stats = [
    {
      label: 'Active Students',
      num: liveStats.totalStudents > 0 ? liveStats.totalStudents : 380,
      suffix: '+',
      icon: <Users className="w-5 h-5 text-blue-400" />,
      sub: 'Playgroup to Matric'
    },
    {
      label: 'Dedicated Teachers',
      num: liveStats.totalTeachers > 0 ? liveStats.totalTeachers : 28,
      suffix: '+',
      icon: <GraduationCap className="w-5 h-5 text-emerald-400" />,
      sub: 'Trained Faculty'
    },
    {
      label: 'Board Success Rate',
      num: 100,
      suffix: '%',
      icon: <TrendingUp className="w-5 h-5 text-amber-400" />,
      sub: 'Guaranteed Pass Track'
    },
    {
      label: 'Academic Classrooms',
      num: liveStats.totalClasses > 0 ? liveStats.totalClasses : 18,
      suffix: '+',
      icon: <Building2 className="w-5 h-5 text-purple-400" />,
      sub: 'Airy & Well-Equipped'
    }
  ];

  const featuresBento = [
    {
      title: 'Practical Science Lab & STEAM',
      desc: 'Equipped with board-specified physics, chemistry, and biology apparatus. Students perform live practicals under trained educators to master complex concepts.',
      icon: <FlaskConical className="w-6 h-6 text-blue-400" />,
      tag: 'Academic Mastery',
      bgGlow: 'bg-blue-500/10 border-blue-500/20'
    },
    {
      title: 'Islamic Values & Moral Character Tarbiyah',
      desc: 'Integrating standard Punjab curriculum with daily Nazra Quran, moral etiquettes (Adaab), civic duty coaching, and character awards.',
      icon: <HeartHandshake className="w-6 h-6 text-emerald-400" />,
      tag: 'Spiritual upbringing',
      bgGlow: 'bg-emerald-500/10 border-emerald-500/20'
    },
    {
      title: 'Digital ERP Parent Dashboard tracking',
      desc: 'Complete 24/7 online transparency. Parents log in securely on any phone to check live attendance records, syllabus coverage, exam card sheets, and automated fee slip status.',
      icon: <ShieldCheck className="w-6 h-6 text-amber-400" />,
      tag: 'Sovereign Transparency',
      bgGlow: 'bg-amber-500/10 border-amber-500/20'
    }
  ];

  const recentNotices = [
    {
      date: 'Aug 2026',
      title: 'Admissions Open for Academic Session 2026-2027',
      category: 'Admissions',
      desc: 'Registration forms are available online and at the school campus counter from 8:00 AM to 2:00 PM.'
    },
    {
      date: 'Aug 2026',
      title: 'Mid-Term Examinations Timetable & Syllabus',
      category: 'Exams',
      desc: 'Date sheet for Middle and High school assessments uploaded to the Student Portal.'
    },
    {
      date: 'Sep 2026',
      title: 'Annual Science & Robotic Exhibition 2026',
      category: 'Events',
      desc: 'Students will showcase working science models and robotics projects in the campus auditorium.'
    }
  ];

  const homeFaqs = [
    {
      q: 'What is the procedure for new student admissions for session 2026-2027?',
      a: 'Admissions are open with main intakes in Spring and Summer. Parents can visit our admissions office in Feroz Kay Nagra, Pasrur with child\'s basic documents (B-Form, birth certificate, previous school certificate if any) for assessment and seat confirmation.'
    },
    {
      q: 'Which academic wings and board curriculum do you offer?',
      a: 'We offer full-spectrum schooling from Early Years (Playgroup, Nursery, Prep), Primary Wing (Grades 1 to 5), Middle Wing (Grades 6 to 8), and Secondary Matric Wing (Grade 9 & 10 Science & Arts wings) following Punjab BISE board curriculum.'
    },
    {
      q: 'How can parents track their child\'s daily attendance and performance?',
      a: 'Every parent gets a secure login password for our 24/7 Student-Parent Cloud Portal. On this portal, you can view your child\'s live daily attendance status, teacher diary, test score records, final date sheets, and download online pay vouchers instantly.'
    },
    {
      q: 'Do you offer sibling discounts or merit scholarships?',
      a: 'Yes, we have strict support policies for our local community. We offer substantial sibling discounts (second child gets 20% tuition fee off, third child gets 50% off). deservings orphans study completely free of charge. We also award cash medals and full merit scholarship sponsorships to board toppers.'
    }
  ];

  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [selectedCurriculumTab, setSelectedCurriculumTab] = useState<'preschool' | 'primary' | 'middle' | 'matric'>('primary');
  const [activePrincipalTab, setActivePrincipalTab] = useState<'message' | 'vision' | 'standards'>('message');

  const curriculums = [
    {
      id: 'preschool',
      wingName: 'Early Years / Pre-School',
      target: 'Playgroup to Prep (Ages 3-5)',
      description: 'A loving, playful, and secure first step into education. We focus on developing foundational phonics, cognitive motor skills, basic numeracy, and initial Islamic manners.',
      color: 'from-pink-500/15 via-rose-500/5 to-transparent border-rose-500/30 text-rose-400',
      subjects: ['English Phonics & Vocabulary', 'Basic Math Concepts & Shapes', 'Urdu Reading & Handwriting', 'Nazra Quran & Daily Supplications (Duas)', 'Drawing, Coloring & Clay Play', 'Motor Skills & Physical Coordination'],
      highlights: ['Individual loving attention', 'Weekly audio-visual learning sessions', 'Safe playroom activities', 'Basic ethical training (Adaab)']
    },
    {
      id: 'primary',
      wingName: 'Primary Academic Wing',
      target: 'Grade 1 to Grade 5 (Ages 6-10)',
      description: 'Building deep cognitive foundations across languages, basic sciences, and moral duties. We combine standard Punjab curriculum with supplementary materials for premium English-speaking skills.',
      color: 'from-blue-500/15 via-indigo-500/5 to-transparent border-blue-500/30 text-blue-400',
      subjects: ['English Grammar & Reading', 'Mathematics (Mental Arithmetic)', 'General Science (Experiments)', 'Urdu Literature & Composition', 'Islamic Studies (Hifz Surahs)', 'Social Studies & World Map Basics'],
      highlights: ['Monthly parent-teacher conferences', 'Daily classroom homework diary tracking', 'Computer basics introductory modules', 'Weekly quiz contests']
    },
    {
      id: 'middle',
      wingName: 'Middle High School Wing',
      target: 'Grade 6 to Grade 8 (Ages 11-13)',
      description: 'Transitioning students from general knowledge to critical scientific thinking. We introduce elementary coding logic, robotic assemblies, advanced English compositions, and deep character Tarbiyah.',
      color: 'from-purple-500/15 via-violet-500/5 to-transparent border-purple-500/30 text-purple-400',
      subjects: ['Advanced Algebra & Geometry', 'General Science (Physics/Chemistry)', 'English Creative Writing & Grammar', 'Computer Programming (Scratch/Blockly)', 'History & Geography of Pakistan', 'Arabic Language & Quran Translation'],
      highlights: ['STEAM Robotics Lab workshops', 'Bi-weekly laboratory practical demos', 'Spoken English speech contests', 'Ethical and civic duty orientation']
    },
    {
      id: 'matric',
      wingName: 'Secondary Matric Wing',
      target: 'Grade 9 to Grade 10 (Ages 14-16)',
      description: 'Fully focused on high board examination results. We offer both Science and Arts groups registered with the BISE Board, backed by intensive test sessions, paper-solving drills, and continuous mentoring.',
      color: 'from-emerald-500/15 via-teal-500/5 to-transparent border-emerald-500/30 text-emerald-400',
      subjects: ['Physics (Theory & Practical)', 'Chemistry (Theory & Practical)', 'Biology or Computer Science', 'Core Board Mathematics', 'English Board Composition', 'Urdu Literature, Pakistan Studies & Islamiat'],
      highlights: ['100% board examination pass guarantee', 'Daily mock papers and correction sessions', 'Free evening prep classes for weaker students', 'Individual mentoring by Board Examiners']
    }
  ];

  // -------------------------------------------------------------
  // RENDER COMPONENT
  // -------------------------------------------------------------
  return (
    <div className="space-y-16 sm:space-y-24 bg-[#0D1117]">
      
      {/* 1. HERO SECTION - FULL PAGE HEIGHT WITH SCROLL PARALLAX & LUXURY GLASS BADGES */}
      <section
        ref={heroRef}
        onMouseMove={handleMouseMove}
        className="relative min-h-[92vh] sm:min-h-screen flex flex-col justify-center items-center overflow-hidden px-4 pt-24 pb-20"
      >
        {/* Subtle Tech Grid Background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_80%,transparent_100%)] pointer-events-none -z-20" />

        {/* Glowing Abstract Backdrop (Mouse-Interactive & Scroll-Parallaxed) */}
        <motion.div
          animate={{
            scale: [1, 1.08, 1],
            opacity: [0.2, 0.3, 0.2]
          }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            y: heroBgY1,
            transform: `translate3d(${-mousePos.x * 1.5}px, ${-mousePos.y * 1.5}px, 0)`,
            willChange: 'transform'
          }}
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[750px] h-[400px] bg-gradient-to-r from-blue-600/30 to-indigo-600/20 rounded-full blur-[110px] pointer-events-none -z-10"
        />
        <motion.div
          animate={{
            scale: [1, 1.15, 1],
            opacity: [0.15, 0.25, 0.15]
          }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            y: heroBgY2,
            transform: `translate3d(${mousePos.x * 1.8}px, ${mousePos.y * 1.8}px, 0)`,
            willChange: 'transform'
          }}
          className="absolute bottom-10 right-10 w-96 h-96 bg-emerald-500/15 rounded-full blur-[120px] pointer-events-none -z-10"
        />

        {/* Parallax Floating Element 1 - Top Left Floating Badge (2xl+ only to keep hero clean) */}
        <motion.div
          style={{ y: heroParallaxLayer1 }}
          className="absolute left-8 top-28 pointer-events-none hidden 2xl:flex items-center gap-2 px-3 py-2 rounded-2xl bg-slate-900/80 border border-white/10 backdrop-blur-xl shadow-2xl"
        >
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[11px] font-extrabold text-white tracking-wide uppercase">Punjab Syllabus</div>
            <div className="text-[11px] text-slate-400">Board Registered</div>
          </div>
        </motion.div>

        {/* Parallax Floating Element 2 - Mid Right Floating Badge */}
        <motion.div
          style={{ y: heroParallaxLayer2 }}
          className="absolute right-8 top-1/3 pointer-events-none hidden 2xl:flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-slate-900/85 border border-white/10 backdrop-blur-xl shadow-2xl"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Sparkles className="w-4.5 h-4.5" />
          </div>
          <div>
            <div className="text-[11px] font-extrabold text-emerald-300 tracking-wide uppercase">Digital LMS</div>
            <div className="text-[11px] text-slate-400">Instant Sync & Reports</div>
          </div>
        </motion.div>

        {/* Parallax Floating Element 3 - Bottom Left Floating Badge */}
        <motion.div
          style={{ y: heroParallaxLayer3 }}
          className="absolute left-10 bottom-28 pointer-events-none hidden 2xl:flex items-center gap-2 px-3 py-2 rounded-2xl bg-slate-900/80 border border-white/10 backdrop-blur-xl shadow-2xl"
        >
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <GraduationCap className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[11px] font-extrabold text-white tracking-wide uppercase">100% Success</div>
            <div className="text-[11px] text-slate-400">Pasrur Board Toppers</div>
          </div>
        </motion.div>

        <motion.div style={{ y: heroContentY }} className="max-w-7xl mx-auto px-4 sm:px-6 w-full relative z-10">
          <div className="max-w-4xl mx-auto text-center space-y-7">
            
            {/* Center Column: Vision & Brand Identity */}
            <motion.div
              initial="hidden"
              animate="visible"
              variants={staggerContainer}
              className="space-y-6"
            >
              <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/25 text-blue-300 text-xs font-bold shadow-md">
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                </span>
                <span>BISE Affiliated • Admission Open 2026-2027</span>
              </motion.div>
              
              <motion.h1 variants={fadeInUp} className="text-4xl sm:text-5xl lg:text-7xl font-black text-white tracking-tight leading-[1.08] select-none">
                Inspiring Minds.{' '}
                <span className="bg-gradient-to-r from-blue-400 via-indigo-200 to-emerald-400 bg-clip-text text-transparent block sm:inline">
                  Shaping Futures.
                </span>
              </motion.h1>

              <motion.p variants={fadeInUp} className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
                Supreme Public School delivers premium, interactive English-medium schooling in Pasrur. We integrate board-centric academic mastery with robust practical labs, Islamic character training, and 100% digital portal visibility for parents.
              </motion.p>

              {/* Action Buttons */}
              <motion.div variants={fadeInUp} className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onNavigate('portal')}
                  className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-xl shadow-blue-500/20 flex items-center gap-2 transition-all border border-blue-400/30"
                >
                  <Lock className="w-4 h-4 text-blue-200" />
                  <span>Student & Staff Cloud Portal</span>
                  <ArrowRight className="w-4 h-4 text-blue-200" />
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onNavigate('contact')}
                  className="px-6 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs border border-white/15 hover:border-white/30 flex items-center gap-2 transition-all"
                >
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span>Online Admission Query</span>
                </motion.button>

                <motion.a
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  href={`https://wa.me/92${schoolPhone.replace(/^0/, '')}?text=Assalam%20o%20Alaikum,%20I%20want%20to%20inquire%20about%20Admissions%20at%20Supreme%20Public%20School.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-3.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 font-bold text-xs border border-emerald-500/20 flex items-center gap-1.5 transition-all"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  <span>WhatsApp Desk</span>
                </motion.a>
              </motion.div>

              {/* USP Highlights with verified Icons */}
              <motion.div variants={fadeInUp} className="pt-4 flex flex-wrap items-center justify-center gap-5 text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
                <div className="flex items-center gap-1.5 bg-slate-900/60 border border-white/5 px-3 py-1.5 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>100% Matric Pass Rate</span>
                </div>
                <div className="flex items-center gap-1.5 bg-slate-900/60 border border-white/5 px-3 py-1.5 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Practical Science Labs</span>
                </div>
                <div className="flex items-center gap-1.5 bg-slate-900/60 border border-white/5 px-3 py-1.5 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Nazra Quran & Ethics</span>
                </div>
              </motion.div>
            </motion.div>

          </div>
        </motion.div>

        {/* Animated Scroll Indicator */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 pointer-events-none opacity-60">
          <span className="text-[11px] uppercase tracking-widest font-mono text-slate-500">Scroll down</span>
          <div className="w-5 h-8 rounded-full border border-slate-600 flex justify-center p-1">
            <motion.div
              animate={{
                y: [0, 8, 0],
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="w-1 h-2 rounded-full bg-blue-400"
            />
          </div>
        </div>
      </section>

      {/* 2. DYNAMIC REAL-TIME CAMPUS ANALYTICS STRIP */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="p-1 rounded-3xl bg-gradient-to-r from-blue-500/20 via-indigo-500/10 to-emerald-500/20 border border-white/10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-950/90 rounded-[22px] p-6 sm:p-8">
            {stats.map((stat, idx) => (
              <div key={idx} className="text-center space-y-1 p-3 border-r border-white/5 last:border-0 max-lg:odd:border-r-0 max-lg:even:border-r-0 max-lg:[nth-child(1)]:border-b max-lg:[nth-child(2)]:border-b max-lg:border-b-white/5">
                <div className="flex items-center justify-center gap-1.5 text-white">
                  <div className="p-1 rounded bg-white/5 text-xs text-blue-400">
                    {stat.icon}
                  </div>
                  <span className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                    <AnimatedNumber value={stat.num} suffix={stat.suffix} />
                  </span>
                </div>
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wide pt-1">
                  {stat.label}
                </h4>
                <p className="text-[11px] text-slate-500 italic">
                  {stat.sub}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE CAMPUS FACILITIES SHOWCASE */}
      <section
        ref={academicRef}
        className="max-w-7xl mx-auto px-4 sm:px-6"
      >
        <div className="space-y-12">
          
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-widest text-blue-400 bg-blue-500/10 px-3 py-1 rounded-full">
              🏛️ School Campus Facilities
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Explore Our Comprehensive Campus Facilities
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              From science labs equipped with high-grade equipment to student safety perimeters, character Tarbiyah, and digital portal visibility.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuresBento.map((feat, idx) => (
              <motion.div
                key={idx}
                whileHover={{ y: -6, scale: 1.01 }}
                className={`p-6 sm:p-8 rounded-3xl border transition-all duration-300 hover:shadow-2xl flex flex-col justify-between space-y-6 ${feat.bgGlow}`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold tracking-widest uppercase text-blue-400 font-mono">
                      {feat.tag}
                    </span>
                    <div className="p-2 rounded-xl bg-slate-950/40 border border-white/5 text-slate-200">
                      {feat.icon}
                    </div>
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-white leading-tight">
                    {feat.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {feat.desc}
                  </p>
                </div>

                <div className="flex justify-between items-center text-[11px] text-slate-400 pt-2 border-t border-white/5">
                  <span className="font-semibold text-white">Full On-Campus Facility</span>
                  <span className="font-mono text-blue-400 font-bold">SPS Pasrur</span>
                </div>
              </motion.div>
            ))}
          </div>

        </div>
      </section>

      {/* 4. INTERACTIVE CURRICULUM ROADMAP EXPLORER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-slate-900/30 border border-white/5 rounded-[32px] p-6 sm:p-10 space-y-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none -z-10" />

          <div className="text-center max-w-3xl mx-auto space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full">
              📖 Academic Roadmaps
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Interactive Curriculum & Syllabus Roadmap
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Each academic stage is custom-engineered to foster academic rigor and robust ethical growth. Choose an educational wing to explore its core goals, subjects, and unique features.
            </p>
          </div>

          {/* Tab buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {curriculums.map((curr) => (
              <button
                key={curr.id}
                type="button"
                onClick={() => setSelectedCurriculumTab(curr.id as any)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all border ${
                  selectedCurriculumTab === curr.id
                    ? 'bg-blue-600/20 border-blue-500 text-blue-300 shadow-lg shadow-blue-500/10'
                    : 'bg-black/30 border-white/5 text-slate-400 hover:border-white/10 hover:text-white'
                }`}
              >
                {curr.wingName}
              </button>
            ))}
          </div>

          {/* Active Tab Content */}
          <AnimatePresence mode="wait">
            {curriculums.map((curr) => {
              if (curr.id !== selectedCurriculumTab) return null;
              return (
                <motion.div
                  key={curr.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.3 }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-4"
                >
                  <div className="lg:col-span-5 space-y-4">
                    <div className="space-y-1">
                      <span className="text-[11px] font-black uppercase text-blue-400 font-mono tracking-widest">STAGE DEFINITION</span>
                      <h3 className="text-xl sm:text-2xl font-black text-white leading-tight">
                        {curr.wingName}
                      </h3>
                      <p className="text-xs text-slate-400 font-medium font-mono">{curr.target}</p>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {curr.description}
                    </p>

                    <div className="p-4 bg-slate-950/60 rounded-2xl border border-white/5 space-y-2.5">
                      <span className="text-[11px] font-extrabold uppercase text-emerald-400 tracking-wider block">KEY COGNITIVE OUTCOMES</span>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-300 font-semibold">
                        {curr.highlights.map((hl, i) => (
                          <li key={i} className="flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>{hl}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="lg:col-span-7 bg-slate-950/40 border border-white/5 p-6 rounded-2xl space-y-4">
                    <span className="text-[11px] font-extrabold uppercase text-blue-400 tracking-wider block">CORE COURSES & EXPERIENTIAL WORK</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {curr.subjects.map((sub, i) => (
                        <div key={i} className="flex items-start gap-2 p-3 rounded-xl bg-black/20 border border-white/5 hover:border-white/10 transition-colors">
                          <div className="w-5 h-5 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center font-mono text-[11px] font-bold shrink-0 mt-0.5">
                            {i + 1}
                          </div>
                          <span className="text-xs font-bold text-slate-200 leading-snug">{sub}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </section>

      {/* 5. DYNAMIC NOTICE BOARD & LEADERSHIP DESK */}
      <section
        ref={principalRef}
        className="max-w-7xl mx-auto px-4 sm:px-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Principal Desk Message */}
          <div className="lg:col-span-7 bg-slate-900/60 border border-white/10 p-6 sm:p-8 rounded-[32px] flex flex-col justify-between space-y-6 hover:border-blue-500/20 transition-all duration-300 shadow-2xl relative group overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl pointer-events-none group-hover:bg-blue-500/10 transition-colors" />

            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-5">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-emerald-400 p-0.5 shadow-lg group-hover:scale-105 transition-transform duration-300 overflow-hidden">
                      <img
                        src={currentPrincipalPhoto}
                        alt={currentPrincipalName}
                        className="w-full h-full object-cover rounded-[14px] border border-slate-950"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="absolute -bottom-1.5 -right-1.5 p-1 rounded-lg bg-blue-600 text-white shadow-md border border-slate-950">
                      <GraduationCap className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-blue-400 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      Principal Desk
                    </span>
                    <h3 className="text-lg font-bold text-white">{currentPrincipalName}</h3>
                    <p className="text-xs text-slate-400">Principal — {activeSchool?.name || 'Supreme Public School'}</p>
                  </div>
                </div>

                {/* Sub-tabs for higher interactive value */}
                <div className="flex gap-1 bg-black/40 p-1 rounded-xl border border-white/5 self-start sm:self-auto">
                  {[
                    { id: 'message', label: 'Message' },
                    { id: 'vision', label: 'Vision' },
                    { id: 'standards', label: 'Standards' }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActivePrincipalTab(tab.id as any)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                        activePrincipalTab === tab.id
                          ? 'bg-blue-600/30 border border-blue-500/40 text-blue-300 shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Content depending on Selected Tab */}
              <AnimatePresence mode="wait">
                {activePrincipalTab === 'message' && (
                  <motion.div
                    key="message"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <blockquote className="text-xs sm:text-sm text-slate-300 italic leading-relaxed border-l-2 border-blue-500 pl-4 py-1.5">
                      "Our school is not merely a place of rote learning. We wake up every single morning with one mission: to deliver premium conceptual mastery alongside Islamic moral values. At Supreme Public School, we guarantee that every single student receives individual mentorship from qualified faculty to discover their full potential."
                    </blockquote>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-semibold">
                      ✨ Focusing on deep English-medium board preparation, digital visibility, and practical science labs.
                    </p>
                  </motion.div>
                )}

                {activePrincipalTab === 'vision' && (
                  <motion.div
                    key="vision"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-3"
                  >
                    <h4 className="text-xs font-black uppercase text-blue-400 tracking-wider font-mono">Our Core Educational Vision</h4>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-semibold text-slate-300">
                      <li className="flex items-center gap-2 p-2 bg-slate-950/40 border border-white/5 rounded-lg">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>Mefhoom-based (Conceptual) Study</span>
                      </li>
                      <li className="flex items-center gap-2 p-2 bg-slate-950/40 border border-white/5 rounded-lg">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>High-Quality Islamic Tarbiyah</span>
                      </li>
                      <li className="flex items-center gap-2 p-2 bg-slate-950/40 border border-white/5 rounded-lg">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>Full Digital Progress Transparency</span>
                      </li>
                      <li className="flex items-center gap-2 p-2 bg-slate-950/40 border border-white/5 rounded-lg">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>100% Board Matric Selection</span>
                      </li>
                    </ul>
                  </motion.div>
                )}

                {activePrincipalTab === 'standards' && (
                  <motion.div
                    key="standards"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-3"
                  >
                    <h4 className="text-xs font-black uppercase text-blue-400 tracking-wider font-mono">Administrative Assurances</h4>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      We offer strict standards to protect your child's security, education quality, and financial convenience:
                    </p>
                    <div className="grid grid-cols-1 gap-2.5">
                      <div className="text-[11px] text-slate-300 bg-slate-950/60 p-2.5 rounded-xl border border-white/5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                          <span>Sibling tuition discount</span>
                        </div>
                        <span className="text-blue-300 font-bold font-mono">20% to 50% Off</span>
                      </div>
                      <div className="text-[11px] text-slate-300 bg-slate-950/60 p-2.5 rounded-xl border border-white/5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                          <span>Deserving orphan sponsorship</span>
                        </div>
                        <span className="text-emerald-400 font-bold">100% Free Tuition</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="p-3.5 bg-slate-950 rounded-xl border border-white/5 text-[11px] text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="font-bold text-white flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-blue-400" />
                Office Contact Desk:
              </span>
              <span className="font-mono text-emerald-400 font-bold">{schoolPhone}</span>
            </div>

          </div>

          {/* Dynamic Notice Board */}
          <div className="lg:col-span-5 bg-slate-900/60 border border-white/10 p-6 sm:p-8 rounded-[32px] space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-blue-400" />
                  <h3 className="text-sm font-bold text-white">Digital School Notice Board</h3>
                </div>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-bold uppercase">
                  Live
                </span>
              </div>

              <div className="space-y-3">
                {dynamicAnnouncements.length > 0 ? (
                  dynamicAnnouncements.map((notice, idx) => (
                    <div key={idx} className="p-3 bg-black/40 rounded-xl border border-white/5 space-y-1 hover:border-blue-500/20 transition-colors">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-black text-blue-400 font-mono text-[11px] uppercase">{notice.category || 'Announcement'}</span>
                        <span className="text-slate-500 font-mono text-[11px]">{notice.publishedAt ? new Date(notice.publishedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'Recent'}</span>
                      </div>
                      <h4 className="text-xs font-bold text-white line-clamp-1">{notice.title}</h4>
                      <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">{notice.content}</p>
                    </div>
                  ))
                ) : (
                  recentNotices.map((notice, idx) => (
                    <div key={idx} className="p-3 bg-black/40 rounded-xl border border-white/5 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-black text-blue-400 text-[11px] uppercase">{notice.category}</span>
                        <span className="text-slate-500 font-mono text-[11px]">{notice.date}</span>
                      </div>
                      <h4 className="text-xs font-bold text-white leading-tight">{notice.title}</h4>
                      <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">{notice.desc}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <button
              onClick={() => onNavigate('contact')}
              className="w-full py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 rounded-xl text-xs font-bold transition-all"
            >
              Request Syllabus & Notice Copy
            </button>
          </div>

        </div>
      </section>

      {/* 6. PARENT TESTIMONIAL CAROUSEL */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="bg-gradient-to-r from-blue-950/40 via-indigo-950/20 to-slate-900/60 p-6 sm:p-10 rounded-[32px] border border-white/5 space-y-8 relative overflow-hidden">
          
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="text-xs font-extrabold uppercase text-indigo-400 tracking-wider">
              💖 Community Trust & Feedback
            </span>
            <h2 className="text-xl sm:text-3xl font-black text-white">
              What Sialkot & Pasrur Parents Say
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                text: "SPS transformed my child completely. Before, he was weak in conceptual math. After 1 year in their middle wing, he got 100% full marks in math exams and is now teaching his siblings! The digital parent portal attendance tracking keeps me so relaxed.",
                author: "Tariq Mahmood Butt (Merchant in Pasrur)",
                tag: "Parent of Grade 7 student"
              },
              {
                text: "What I love most is their Tarbiyah values. Along with BISE Matric science preparations, they teach proper ethical values, daily morning Hadith, and moral respect. This combination is missing in Sialkot's big commercial school chains.",
                author: "Anila Shahzadi (Govt School Educator)",
                tag: "Parent of Grade 9 student"
              }
            ].map((test, idx) => (
              <div key={idx} className="p-5 rounded-2xl bg-black/40 border border-white/5 space-y-3 relative flex flex-col justify-between">
                <span className="text-3xl font-serif text-blue-500 absolute top-2 right-4 opacity-30">“</span>
                <p className="text-xs text-slate-300 leading-relaxed italic z-10 relative">
                  "{test.text}"
                </p>
                <div className="pt-3 border-t border-white/5">
                  <h4 className="text-xs font-black text-white leading-tight">{test.author}</h4>
                  <p className="text-[11px] text-slate-500">{test.tag}</p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* 7. SCHOOL INSTITUTIONAL FAQs ACCORDION */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="space-y-8">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <span className="text-xs font-extrabold uppercase tracking-widest text-blue-400 bg-blue-500/10 px-3 py-1 rounded-full inline-block">
              <HelpCircle className="w-3.5 h-3.5 inline mr-1" /> Help Desk FAQ
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Clear answers to parents\' common questions about syllabus, board results, fees, and transport networks.
            </p>
          </div>

          <div className="space-y-3">
            {homeFaqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                    isOpen
                      ? 'bg-slate-900 border-blue-500/40 shadow-lg shadow-blue-500/5'
                      : 'bg-slate-900/40 border-white/5 hover:border-white/10'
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
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all duration-300 ${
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
                        transition={{ duration: 0.2, ease: 'easeInOut' }}
                      >
                        <div className="px-5 pb-4 pt-1 border-t border-white/5 text-xs text-slate-300 leading-relaxed">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. FINAL CALL TO ACTION / ADMISSION FORM LINK */}
      <section
        ref={ctaRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 overflow-hidden"
      >
        <div className="relative rounded-3xl bg-gradient-to-r from-blue-900/60 via-indigo-950/60 to-slate-900 border border-blue-500/30 p-8 sm:p-12 shadow-2xl overflow-hidden text-center space-y-6">
          
          <div className="absolute -bottom-10 right-10 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

          <div className="max-w-2xl mx-auto space-y-3">
            <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold inline-block">
              Registration Open for Year 2026-2027
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Ready to Give Your Child the Supreme Advantage?
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Deserving orphans study completely free. Submit an admissions query or log in to the Student Portal.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onNavigate('contact')}
              className="px-6 py-3 rounded-xl bg-white text-slate-950 hover:bg-slate-100 font-bold text-xs shadow-lg transition-all flex items-center gap-1.5"
            >
              <FileText className="w-4 h-4 text-blue-600" />
              <span>Submit Admission Inquiry Form</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onNavigate('portal')}
              className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg transition-all flex items-center gap-1.5"
            >
              <GraduationCap className="w-4 h-4 text-blue-200" />
              <span>Login Student Portal</span>
            </motion.button>
          </div>
        </div>
      </section>
    </div>
  );
};
