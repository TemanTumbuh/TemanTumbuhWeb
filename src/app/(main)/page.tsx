"use client";

import Image from "next/image";
import Link from "next/link";
import { Users, Sparkles, Quote, ArrowRight } from "lucide-react";
import { motion, Variants } from "framer-motion";
import FaqSection from "@/components/home/FaqSection";

// Helper animation variants
const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } },
};

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2,
    },
  },
};

const slideInLeft: Variants = {
  hidden: { opacity: 0, x: -50 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.6, ease: "easeOut" } },
};

const slideInRight: Variants = {
  hidden: { opacity: 0, x: 50 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.6, ease: "easeOut" } },
};

export default function Home() {
  return (
    <div className="overflow-hidden">
      {/* Hero Section */}
      <section className="relative w-full max-w-360 mx-auto px-6 md:px-12 pt-24 pb-16 md:pt-40 md:pb-24 flex flex-col md:flex-row items-center justify-between gap-12 lg:gap-20">
        {/* Hero pakai animasi CSS (.enter di globals.css), bukan framer
            initial: tetap terlihat walau JavaScript belum selesai dimuat. */}
        <div className="flex-1 max-w-2xl z-10 w-full flex flex-col text-center md:text-left">
          <h1 className="enter enter-up text-4xl sm:text-5xl lg:text-6xl xl:text-[76px] font-bold text-brand-900 leading-[1.1] mb-6 tracking-tight"
          >
            Lingkungan yang tepat <br className="hidden lg:block" />
            bisa mengubah segalanya
          </h1>
          <p className="enter enter-up [--enter-delay:0.2s] text-[#657668] text-[16px] xl:text-[18px] max-w-115 mx-auto md:mx-0 mb-10 leading-relaxed font-medium"
          >
            Temukan komunitas yang mendukung pertumbuhan karaktermu. Kami
            percaya kamu adalah benih, dan komunitas adalah tanah yang subur.
          </p>
          <div className="enter enter-up [--enter-delay:0.4s]">
            <Link href="/register">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="bg-brand-600 text-white px-8 py-3.5 rounded-full font-semibold inline-flex items-center gap-2 shadow-[0_10px_30px_-10px_rgba(58,90,64,0.5)] text-lg"
              >
                Gabung Komunitas <ArrowRight size={20} />
              </motion.button>
            </Link>
          </div>
        </div>

        <div className="enter enter-scale [--enter-duration:0.8s] flex-1 relative w-full flex justify-center md:justify-end"
        >
          <div className="relative w-full max-w-125 aspect-4/5 rounded-[48px] overflow-visible">
            <Image
              src="/images/hero.png"
              alt="Ilustrasi Teman Tumbuh"
              fill
              sizes="(max-width: 768px) 100vw, 500px"
              className="object-contain lg:object-cover rounded-[48px] z-0"
              priority
            />
            {/* 12k Member Badge with continuous float */}
            <motion.div
              animate={{ y: [0, -15, 0], rotate: [-12, -8, -12] }}
              transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
              className="absolute -bottom-8 -left-8 md:bottom-12 md:-left-12 lg:bottom-16 lg:-left-16 bg-accent-peach rounded-full w-[130px] h-[130px] flex flex-col justify-center items-center shadow-2xl z-20"
            >
              <span className="text-2xl font-extrabold text-[#523824] -rotate-[10deg]">
                12k+
              </span>
              <span className="text-[11px] font-bold tracking-wider text-[#7a5940] mt-1 -rotate-[10deg]">
                MEMBER
              </span>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Tentang Kami Section */}
      <section
        id="tentang-kami"
        className="w-full max-w-[1440px] mx-auto px-6 md:px-12 py-20 lg:py-28"
      >
        <motion.h2
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={fadeInUp}
          className="text-4xl lg:text-5xl font-bold text-center text-brand-900 mb-16 lg:mb-20 tracking-tight"
        >
          Tentang Kami
        </motion.h2>
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-24 items-center overflow-hidden">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={slideInLeft}
            className="flex-1 text-sage-600 text-[15px] lg:text-[17px] leading-relaxed font-medium"
          >
            <p>
              Komunitas Teman Tumbuh adalah komunitas yang menjadi wadah
              pertemuan antar individu yang memiliki warna yang sama, baik itu
              dari tujuan dan arah, background dan kesamaan hobi. Komunitas ini
              akan menciptakan lingkungan yang positif yang saling menguatkan
              dan bertumbuh berkembang bersama.
            </p>
          </motion.div>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={slideInRight}
            className="flex-1 w-full relative"
          >
            <motion.div
              whileHover={{ scale: 1.02, rotate: 1 }}
              transition={{ type: "spring", stiffness: 300 }}
              className="bg-[#3a4d3e] rounded-[32px] p-10 lg:p-14 relative flex flex-col items-center justify-center text-center shadow-2xl min-h-[300px]"
            >
              <div className="absolute top-8 right-10 text-white/20">
                <Quote size={80} className="transform rotate-180" />
              </div>
              <p className="text-[#d8ebd] text-white text-[18px] lg:text-[20px] font-medium leading-relaxed max-w-[400px] z-10 mx-auto">
                &quot;Kami percaya bahwa setiap benih memiliki potensi luar
                biasa, hanya jika diberikan tanah yang subur dan sinar matahari
                yang cukup.&quot;
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Visi & Misi Section */}
      <section
        id="visi-misi"
        className="w-full max-w-[1440px] mx-auto px-6 md:px-12 py-10 lg:py-20"
      >
        <motion.h2
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={fadeInUp}
          className="text-4xl lg:text-5xl font-bold text-center text-brand-600 mb-16 xl:mb-24 tracking-tight"
        >
          Visi & Misi
        </motion.h2>
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-24 items-start overflow-hidden">
          {/* Left Column: Visi and Misi List */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={staggerContainer}
            className="flex-1 w-full flex flex-col gap-12 lg:gap-14"
          >
            {/* Visi */}
            <motion.div variants={fadeInUp}>
              <h3 className="text-2xl font-bold text-brand-900 mb-6 tracking-tight">
                Visi
              </h3>
              <div className="flex items-start gap-5 lg:gap-6 group">
                <motion.div
                  whileHover={{ rotate: 15, scale: 1.1 }}
                  className="bg-brand-200 text-brand-600 w-14 h-14 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 group-hover:shadow-[0_0_15px_rgba(194,228,201,0.8)]"
                >
                  <Users size={24} />
                </motion.div>
                <p className="text-sage-600 text-[15px] lg:text-[16px] leading-relaxed font-medium mt-1">
                  Menjadi ekosistem pembelajaran yang inklusif dan berkelanjutan
                  dalam mengembangkan potensi individu melalui pendidikan
                  non-formal, pembentukan mindset produktif, serta kolaborasi
                  yang luas untuk menciptakan masa depan yang lebih baik.
                </p>
              </div>
            </motion.div>

            {/* Misi */}
            <motion.div variants={fadeInUp}>
              <h3 className="text-2xl font-bold text-brand-900 mb-6 tracking-tight">
                Misi
              </h3>
              <ul className="flex flex-col gap-6 lg:gap-8">
                {[
                  "Menyediakan ruang belajar non-formal yang inklusif, aman, dan menyenangkan.",
                  "Mendorong pengembangan skill, pola pikir, dan potensi diri anggota secara berkelanjutan.",
                  "Membangun komunitas yang suportif melalui interaksi, diskusi, dan kolaborasi positif.",
                  "Mempersiapkan anggota menjadi individu yang produktif, mandiri, dan siap menghadapi dunia kerja.",
                  "Menghadirkan program dan kegiatan yang relevan serta berdampak nyata bagi perkembangan anggota.",
                  "Memperluas jaringan dan kemitraan untuk mendukung pertumbuhan komunitas",
                ].map((item, index) => (
                  <motion.li
                    key={index}
                    variants={fadeInUp}
                    className="flex items-start gap-4 lg:gap-5 group"
                  >
                    <motion.div
                      whileHover={{ scale: 1.2, rotate: 90 }}
                      className="bg-[#815c44] text-[#ffd6a5] w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-md group-hover:bg-[#a37659] transition-colors"
                    >
                      <Sparkles size={18} />
                    </motion.div>
                    <p className="text-sage-600 text-[14px] lg:text-[15px] leading-relaxed font-medium mt-0.5 group-hover:text-[#2c382f] transition-colors">
                      {item}
                    </p>
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          </motion.div>

          {/* Right Column: Quote Highlight */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={slideInRight}
            className="lg:w-[480px] w-full shrink-0"
          >
            <motion.div
              whileHover={{
                y: -10,
                boxShadow: "0 25px 50px -12px rgba(250,220,108,0.4)",
              }}
              className="bg-[#fadc6c] rounded-[32px] p-10 lg:p-14 min-h-[460px] flex flex-col items-center justify-center text-center shadow-md relative"
            >
              <motion.div
                animate={{ rotate: [0, 5, -5, 0] }}
                transition={{ repeat: Infinity, duration: 2, repeatDelay: 3 }}
                className="mb-8 bg-[#8e6041] p-4 rounded-full text-[#ffd6a5] shadow-lg"
              >
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                </svg>
              </motion.div>
              <p className="text-[#6d4d38] text-[20px] lg:text-[23px] font-bold leading-snug tracking-tight">
                &quot;Tumbuh bukan tentang seberapa cepat, tapi seberapa dalam
                akar kita menghujam.&quot;
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* FAQ Section */}
      <FaqSection />

      {/* CTA Section */}
      <section className="w-full px-6 md:px-12 py-24 mb-16 relative">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={{
            hidden: { opacity: 0, scale: 0.9 },
            visible: {
              opacity: 1,
              scale: 1,
              transition: { duration: 0.7, ease: "easeOut" },
            },
          }}
          className="max-w-275 mx-auto rounded-[40px] bg-linear-to-br from-[#405c45] to-[#283e2c] px-8 py-20 lg:py-24 text-center text-white relative shadow-2xl overflow-hidden flex flex-col justify-center items-center"
        >
          <motion.h2
            variants={fadeInUp}
            className="text-3xl md:text-5xl lg:text-[54px] font-medium leading-[1.2] mb-10 tracking-tight z-10 max-w-200 text-[#e0e8e2]"
          >
            Siap untuk tumbuh <br />
            <span className="font-bold italic text-white flex items-center justify-center gap-3 mt-1">
              bersama kami?
            </span>
          </motion.h2>
          <motion.div variants={fadeInUp} className="z-10 w-full max-w-105">
            <Link href="/register" className="w-full block">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="w-full bg-white text-[#2a4030] py-4 lg:py-4 rounded-full font-bold text-lg lg:text-[20px] shadow-[0_15px_30px_-10px_rgba(255,255,255,0.4)]"
              >
                Gabung Sekarang!
              </motion.button>
            </Link>
          </motion.div>

          {/* Avatar Icon continuously bobbing & spinning slightly */}
          <motion.div
            animate={{
              y: [0, -20, 0],
              rotate: [-5, 5, -5],
            }}
            transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
            className="absolute right-8 md:right-32 bottom-20 md:bottom-28 bg-[#526487] text-white rounded-full w-20 h-20 flex items-center justify-center text-4xl font-semibold shadow-2xl border-4 border-[#3a5240]"
          >
            M
          </motion.div>

          {/* Decorative blur elements for the background */}
          <div className="absolute top-[-50%] left-[-20%] w-[80%] h-[150%] bg-[#537c59] blur-[120px] opacity-40 rounded-full z-0"></div>
          <div className="absolute bottom-[-50%] right-[-10%] w-[60%] h-full bg-[#213525] blur-[100px] opacity-60 rounded-full z-0"></div>
        </motion.div>
      </section>
    </div>
  );
}
