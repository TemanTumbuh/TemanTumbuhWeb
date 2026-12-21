"use client";

import Link from "next/link";
import { ChevronDown, ArrowRight } from "lucide-react";
import { motion, type Variants } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { PUBLIC_FAQ, type FaqItem } from "@/config/faqConfig";
import { listFaqs } from "@/services/faqService";

const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } },
};

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

/**
 * FAQ di Beranda, tepat sebelum ajakan bergabung — menjawab keraguan calon
 * member sebelum mereka mendaftar.
 *
 * Memakai <details>/<summary> bawaan browser: bisa dibuka dengan keyboard dan
 * dibaca screen reader tanpa JavaScript tambahan.
 *
 * Warna tautan ditaruh di <span> dalam <Link>, bukan di <Link>-nya: aturan
 * global `a { color: inherit }` (di luar @layer) selalu mengalahkan kelas
 * warna Tailwind yang dipasang langsung di <a>.
 */
export default function FaqSection() {
  // FAQ dari admin (N9). Bila gagal (server lama membatasi untuk admin) atau
  // masih kosong, tetap tampilkan FAQ statis supaya section tidak hilang.
  const faqQuery = useQuery({
    queryKey: ["faqs", "public"],
    queryFn: ({ signal }) => listFaqs(signal),
    retry: false,
    staleTime: 5 * 60_000,
  });
  const apiFaqs: FaqItem[] | null = faqQuery.data?.items.length
    ? faqQuery.data.items.map(({ id, question, answer }) => ({ id, question, answer }))
    : null;
  const faqs = apiFaqs ?? PUBLIC_FAQ;

  return (
    <section
      id="faq"
      className="w-full max-w-[1440px] mx-auto px-6 md:px-12 py-20 lg:py-28 scroll-mt-24"
    >
      <motion.h2
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        variants={fadeInUp}
        className="text-4xl lg:text-5xl font-bold text-center text-brand-900 mb-6 tracking-tight"
      >
        Pertanyaan Umum
      </motion.h2>
      <motion.p
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        variants={fadeInUp}
        className="text-center text-[#657668] text-[15px] lg:text-[16px] font-medium leading-relaxed max-w-lg mx-auto mb-12 lg:mb-16"
      >
        Hal-hal yang sering ditanyakan sebelum bergabung.
      </motion.p>

      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        variants={staggerContainer}
        className="max-w-3xl mx-auto flex flex-col gap-4"
      >
        {faqs.map((faq) => (
          <motion.details
            key={faq.id}
            variants={fadeInUp}
            className="group bg-white rounded-[24px] border border-sage-100 shadow-sm transition-shadow open:shadow-[0_20px_40px_-15px_rgba(52,81,58,0.2)]"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-[24px] px-6 py-5 lg:px-7 [&::-webkit-details-marker]:hidden">
              <span className="text-[17px] lg:text-[18px] font-semibold text-[#25362a]">
                {faq.question}
              </span>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f1f4ef] text-brand-600 transition-transform duration-300 group-open:rotate-180">
                <ChevronDown size={18} aria-hidden="true" />
              </span>
            </summary>
            <div className="px-6 pb-6 lg:px-7">
              <p className="text-sage-600 text-[15px] leading-relaxed font-medium">
                {faq.answer}
              </p>
              {faq.link && (
                <Link href={faq.link.href} className="group/link mt-3 inline-flex">
                  <span className="inline-flex items-center gap-1.5 text-[14px] font-bold text-brand-600 hover:text-brand-700">
                    {faq.link.label}
                    <ArrowRight
                      size={16}
                      aria-hidden="true"
                      className="transition-transform group-hover/link:translate-x-1"
                    />
                  </span>
                </Link>
              )}
            </div>
          </motion.details>
        ))}
      </motion.div>
    </section>
  );
}
