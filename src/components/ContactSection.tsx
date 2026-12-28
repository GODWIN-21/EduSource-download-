import React, { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { PageView } from "../types";
import {
  Mail,
  Phone,
  MapPin,
  Send,
  CheckCircle2,
  ChevronDown,
  AlertCircle,
  ArrowRight,
} from "lucide-react";

interface ContactSectionProps {
  setCurrentPage?: (page: PageView) => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const ContactSection: React.FC<ContactSectionProps> = ({ setCurrentPage }) => {
  const prefersReduced = useReducedMotion();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("General Inquiry");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  const faqs = [
    {
      q: "How do teachers access uploaded resources?",
      a: "Sign in as a Teacher to open the Teacher Page, where all Admin-published resources appear with dedicated front pages ready to preview or download.",
    },
    {
      q: "Can I edit the downloaded Lesson Plans and Schemes of Work?",
      a: "Editable documents uploaded in Word (.docx), PowerPoint (.pptx), or Excel formats can be customized directly for your school, and you can export custom PNG headers in the Teacher Workspace.",
    },
    {
      q: "How are resources organized by class and term?",
      a: "Admins configure each class, select its active academic term (Term 1, Term 2, or Term 3), assign subjects, and publish materials directly into each class folder.",
    },
    {
      q: "How do Admin and Teacher sign-ins work?",
      a: "Click Sign In and enter your credentials. Your account role automatically routes you to either the Admin Console or the Teacher Dashboard.",
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const resp = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, subject, message }),
      });
      const json = await resp.json().catch(() => null);
      if (!resp.ok) {
        throw new Error(json?.error || "Could not send your message right now.");
      }
      setSubmitted(true);
      setFullName("");
      setEmail("");
      setSubject("General Inquiry");
      setMessage("");
    } catch (err: any) {
      setErrorMsg(err?.message || "Could not send your message. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="py-14 sm:py-16 bg-[#F8FAFC] dark:bg-[#050C1A] min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Contact Form Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                Get in Touch
              </p>
              <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                We&apos;re Here to Help Teachers Succeed
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Have questions about school licenses, curriculum alignment, or teacher portal access? Send us a message and it goes directly to the EduSource Admin inbox.
              </p>
            </div>

            <div className="space-y-4 pt-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <a href="mailto:support@edusource.org" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">
                  support@edusource.org
                </a>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <a href="tel:+18005554321" className="font-mono hover:text-sky-600 dark:hover:text-sky-400 transition-colors">
                  +1 (800) 555-4321
                </a>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <span>Education Technology Center, Accra &amp; San Francisco</span>
              </div>
            </div>

            {setCurrentPage && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setCurrentPage("resources")}
                  className="inline-flex items-center gap-1 text-[#0B2347] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Browse Resource Library <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage("blog")}
                  className="inline-flex items-center gap-1 text-[#0B2347] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Read Journal Guides <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 shadow-lg">
            {submitted ? (
              <div className="py-12 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Message Sent!</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Thank you for contacting EduSource. Our Admin team has received your inquiry.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold">
                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 mb-1">
                      Your Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Mrs. Grace Vance"
                      className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="grace@school.edu"
                      className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1">Topic</label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="General Inquiry">General Inquiry</option>
                    <option value="School License & Bulk Access">School License &amp; Bulk Access</option>
                    <option value="Curriculum Resource Request">Curriculum Resource Request</option>
                    <option value="Teacher Account Support">Teacher Account Support</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1">Message *</label>
                  <textarea
                    rows={4}
                    required
                    minLength={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can we assist you with resources or school access?"
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-xl bg-[#0B2347] hover:bg-[#081A36] dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-[#061226] disabled:opacity-60 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {isSubmitting ? "Sending..." : "Send Message"}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Accessible Animated FAQ Accordion */}
        <div className="space-y-6 pt-10 border-t border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white text-center">
            Frequently Asked Questions
          </h2>

          <div className="max-w-3xl mx-auto space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = activeFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl bg-white dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setActiveFaq(isOpen ? null : idx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-3 font-bold text-sm text-slate-900 dark:text-white cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-sky-500" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={prefersReduced ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={prefersReduced ? undefined : { opacity: 0, height: 0 }}
                        transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {faq.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
