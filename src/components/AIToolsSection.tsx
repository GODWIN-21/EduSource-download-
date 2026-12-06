import React, { useState } from "react";
import { SUBJECTS } from "../data/subjects";
import { GradeLevel, CurriculumType } from "../types";
import {
  Sparkles,
  BookOpen,
  CheckCircle2,
  FileSpreadsheet,
  HelpCircle,
  Bot,
  Copy,
  Check,
  Download,
  Printer,
  Loader2,
  RefreshCw,
  Send,
} from "lucide-react";

export const AIToolsSection: React.FC = () => {
  const [activeTool, setActiveTool] = useState<"lesson-plan" | "assessment" | "worksheet" | "quiz" | "assistant">("lesson-plan");
  
  // Inputs
  const [topic, setTopic] = useState("Introduction to Fractions & Equivalent Values");
  const [subject, setSubject] = useState("Mathematics");
  const [grade, setGrade] = useState<GradeLevel>("Grade 7-9 (Junior High)");
  const [curriculum, setCurriculum] = useState<CurriculumType>("National Curriculum (GES/WAEC)");

  // State
  const [isGenerating, setIsGenerating] = useState(false);
  const [outputResult, setOutputResult] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!topic.trim()) return;

    setIsGenerating(true);
    setOutputResult(null);

    try {
      const response = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toolType: activeTool,
          topic,
          subject,
          grade,
          curriculum,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setOutputResult(data.data);
      } else {
        setOutputResult("An error occurred while generating the content. Please try again.");
      }
    } catch (err) {
      console.error(err);
      setOutputResult("Network request failed. Generating fallback preview...");
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = () => {
    if (outputResult) {
      navigator.clipboard.writeText(outputResult);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadOutput = () => {
    if (!outputResult) return;
    const blob = new Blob([outputResult], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `edusource_ai_${activeTool}_${topic.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const toolsList = [
    {
      id: "lesson-plan" as const,
      label: "AI Lesson Plan Generator",
      icon: BookOpen,
      desc: "Generate a complete 60-minute lesson plan with warm-ups, direct instruction, activities, and exit tickets.",
    },
    {
      id: "assessment" as const,
      label: "AI Assessment Generator",
      icon: CheckCircle2,
      desc: "Build test papers with multiple choice, short answers, essay rubrics, and full answer key.",
    },
    {
      id: "worksheet" as const,
      label: "AI Worksheet Generator",
      icon: FileSpreadsheet,
      desc: "Create print-ready practice sheets, vocabulary warm-ups, and extension challenges.",
    },
    {
      id: "quiz" as const,
      label: "AI Quiz Generator",
      icon: HelpCircle,
      desc: "Formulate 10-question formative assessment quizzes with answer explanations.",
    },
    {
      id: "assistant" as const,
      label: "AI Classroom Assistant",
      icon: Bot,
      desc: "Get expert pedagogical advice, differentiation strategies, and classroom management techniques.",
    },
  ];

  return (
    <section className="py-20 bg-white dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800" id="ai-teaching-tools-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-amber-500" /> Powered by Gemini AI
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            EduSource AI Suite for Teachers
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm">
            Generate custom, curriculum-aligned lesson plans, assessments, workbooks, and quizzes in seconds.
          </p>
        </div>

        {/* Tool Select Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-10">
          {toolsList.map((t) => {
            const Icon = t.icon;
            const isActive = activeTool === t.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setActiveTool(t.id);
                  setOutputResult(null);
                }}
                id={`ai-tool-tab-${t.id}`}
                className={`p-4 rounded-2xl border text-left transition-all duration-200 flex flex-col justify-between ${
                  isActive
                    ? "bg-blue-600 text-white border-blue-600 shadow-xl shadow-blue-500/20 scale-[1.02]"
                    : "bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-blue-400"
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <Icon className={`w-6 h-6 ${isActive ? "text-white" : "text-blue-600 dark:text-sky-400"}`} />
                  {isActive && <Sparkles className="w-4 h-4 text-amber-300" />}
                </div>
                <span className="text-xs font-bold leading-snug">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* AI Generator Form & Output Side-by-Side */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Form Panel */}
          <div className="lg:col-span-5 p-6 sm:p-8 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-5">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span>Configure AI Generator</span>
            </h3>

            <form onSubmit={handleGenerate} className="space-y-4">
              {/* Topic Input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Lesson Topic / Concept / Prompt *
                </label>
                <textarea
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Photosynthesis lab experiment, Quadratic Equations, Creative Essay Writing..."
                  rows={3}
                  required
                  id="ai-topic-textarea"
                  className="w-full p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Subject Select */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Subject
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  id="ai-subject-select"
                  className="w-full p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Grade Level Select */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Grade Level
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value as GradeLevel)}
                  id="ai-grade-select"
                  className="w-full p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="Kindergarten">Kindergarten</option>
                  <option value="Grade 1-3 (Primary)">Grade 1-3 (Primary)</option>
                  <option value="Grade 4-6 (Upper Primary)">Grade 4-6 (Upper Primary)</option>
                  <option value="Grade 7-9 (Junior High)">Grade 7-9 (Junior High)</option>
                  <option value="Grade 10-12 (Senior High)">Grade 10-12 (Senior High)</option>
                </select>
              </div>

              {/* Curriculum Select */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Curriculum Alignment
                </label>
                <select
                  value={curriculum}
                  onChange={(e) => setCurriculum(e.target.value as CurriculumType)}
                  id="ai-curriculum-select"
                  className="w-full p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="National Curriculum (GES/WAEC)">National Curriculum (GES/WAEC)</option>
                  <option value="Cambridge International">Cambridge International</option>
                  <option value="US Common Core">US Common Core</option>
                  <option value="IB (International Baccalaureate)">IB (International Baccalaureate)</option>
                  <option value="Australian Curriculum">Australian Curriculum</option>
                </select>
              </div>

              {/* Action Button */}
              <button
                type="submit"
                disabled={isGenerating}
                id="ai-generate-submit-btn"
                className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-sm shadow-xl shadow-blue-500/25 transition-all flex items-center justify-center gap-2"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Generating with AI...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" /> Generate {activeTool.replace("-", " ")}
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Result Output Panel */}
          <div className="lg:col-span-7 p-6 sm:p-8 rounded-3xl bg-slate-900 text-slate-100 border border-slate-800 shadow-2xl min-h-[480px] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                  <Bot className="w-4 h-4" /> AI Generated Output
                </span>

                {outputResult && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={copyToClipboard}
                      id="ai-output-copy-btn"
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-colors"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? "Copied" : "Copy"}</span>
                    </button>

                    <button
                      onClick={handleDownloadOutput}
                      id="ai-output-download-btn"
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" /> Save .MD
                    </button>
                  </div>
                )}
              </div>

              {/* Body Content */}
              {isGenerating ? (
                <div className="py-20 text-center space-y-4">
                  <Loader2 className="w-10 h-10 text-sky-400 animate-spin mx-auto" />
                  <p className="text-sm font-semibold text-slate-300">
                    EduSource AI is drafting your {activeTool.replace("-", " ")}...
                  </p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Aligning learning objectives, step-by-step procedures, differentiation strategies, and assessment rubrics.
                  </p>
                </div>
              ) : outputResult ? (
                <div className="prose prose-invert max-w-none text-xs sm:text-sm font-sans space-y-3 leading-relaxed max-h-[500px] overflow-y-auto pr-2">
                  <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-slate-200 bg-slate-950 p-4 rounded-2xl border border-slate-800">
                    {outputResult}
                  </pre>
                </div>
              ) : (
                <div className="py-20 text-center space-y-3">
                  <Sparkles className="w-12 h-12 text-slate-700 mx-auto" />
                  <h4 className="text-base font-bold text-slate-300">Ready to Generate</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    Fill in your topic and grade parameters on the left, then click "Generate" to craft instant teaching resources.
                  </p>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
              <span>Status: {isGenerating ? "Processing..." : outputResult ? "Complete" : "Ready"}</span>
              <span>Curriculum AI Workspace</span>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
