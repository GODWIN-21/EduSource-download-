import React, { useState } from "react";
import { Mail, Phone, MapPin, Send, CheckCircle2, HelpCircle, ChevronDown } from "lucide-react";

export const ContactSection: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  const faqs = [
    {
      q: "Are all resources on EduSource free to download?",
      a: "We offer both free community resources and Pro Teacher resources. Free accounts receive 5 downloads per month, while Pro members receive unlimited downloads.",
    },
    {
      q: "Can I edit the downloaded Lesson Plans and Schemes of Work?",
      a: "Yes! All Pro resources are delivered in fully editable Microsoft Word (.docx), PowerPoint (.pptx), or Excel formats so you can customize them for your school.",
    },
    {
      q: "How are resources organized by class and term?",
      a: "Admins configure each class, select its active academic term (Term 1, Term 2, or Term 3), assign subjects, and publish materials with dedicated front pages.",
    },
    {
      q: "How do teachers sign in to the Teacher Page?",
      a: "Click Sign In and enter your registered teacher email and password, or create a free Teacher account to access Admin-published materials.",
    },
  ];

  return (
    <div className="py-20 bg-white dark:bg-slate-950 min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        
        {/* Contact Form Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-6">
            <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-sky-400">
              Get in Touch
            </span>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
              We're Here to Help Teachers Succeed
            </h1>
            <p className="text-xs text-slate-500 leading-relaxed">
              Have questions about school licenses, curriculum alignment, or teacher portal access? Send us a message and our support team will respond within 2 hours.
            </p>

            <div className="space-y-4 pt-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-blue-600" />
                <span>support@edusource.org</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-blue-600" />
                <span>+1 (800) 555-4321</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-blue-600" />
                <span>Education Technology Center, Accra & San Francisco</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 p-8 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl">
            {submitted ? (
              <div className="py-12 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Message Sent!</h3>
                <p className="text-xs text-slate-500">Thank you for contacting EduSource. We will get back to you shortly.</p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSubmitted(true);
                }}
                className="space-y-4 text-xs font-semibold"
              >
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1">Your Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mrs. Grace Vance"
                    className="w-full p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="grace@school.edu"
                    className="w-full p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1">Message *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="How can we assist you with resources or school access?"
                    className="w-full p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" /> Send Message
                </button>
              </form>
            )}
          </div>
        </div>

        {/* FAQ Accordion */}
        <div className="space-y-6 pt-10 border-t border-slate-200 dark:border-slate-800">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white text-center">
            Frequently Asked Questions
          </h2>

          <div className="max-w-3xl mx-auto space-y-3">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer"
                onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
              >
                <div className="flex items-center justify-between font-bold text-sm text-slate-900 dark:text-white">
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${activeFaq === idx ? "rotate-180" : ""}`} />
                </div>
                {activeFaq === idx && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 leading-relaxed">
                    {faq.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};
