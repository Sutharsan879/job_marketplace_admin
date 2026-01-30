"use client";

import { useState } from "react";
import { collection, addDoc, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Briefcase, MapPin, IndianRupee, Clock, Calendar, AlertTriangle, CheckCircle, FileText, User } from "lucide-react";
import Link from "next/link";

const categories = [
  "Plumbing",
  "Electrical",
  "Cleaning",
  "Carpentry",
  "Painting",
  "AC Repair",
  "Gardening",
  "Moving",
  "Driving",
  "Cooking",
  "Security",
  "Other",
];

const durations = [
  "Half Day (4 hours)",
  "Full Day (8 hours)",
  "Multiple Days",
  "Weekly",
  "Monthly",
];

export default function NewJobPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  
  const [formData, setFormData] = useState({
    title: "",
    category: "",
    description: "",
    location: "",
    budget: "",
    duration: "",
    jobDate: "",
    jobTime: "",
    isUrgent: false,
    skills: "",
    hostName: "Admin",
    status: "open",
  });

  const steps = [
    { title: "Basic Info", icon: FileText },
    { title: "Details", icon: MapPin },
    { title: "Review", icon: CheckCircle },
  ];

  function validateStep(step: number): boolean {
    const newErrors: string[] = [];
    
    if (step === 0) {
      if (!formData.title.trim()) newErrors.push("Job title is required");
      if (!formData.category) newErrors.push("Category is required");
      if (!formData.description.trim()) newErrors.push("Description is required");
    } else if (step === 1) {
      if (!formData.location.trim()) newErrors.push("Location is required");
      if (!formData.budget) newErrors.push("Budget is required");
      if (!formData.duration) newErrors.push("Duration is required");
    }
    
    setErrors(newErrors);
    return newErrors.length === 0;
  }

  function nextStep() {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, 2));
    }
  }

  function prevStep() {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  }

  async function handleSubmit() {
    if (!validateStep(currentStep)) return;

    setLoading(true);
    setErrors([]);

    try {
      const skillsArray = formData.skills
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      await addDoc(collection(db, "jobs"), {
        title: formData.title,
        category: formData.category,
        description: formData.description,
        location: formData.location,
        budget: parseFloat(formData.budget) || 0,
        duration: formData.duration,
        jobDate: formData.jobDate ? Timestamp.fromDate(new Date(formData.jobDate)) : null,
        jobTime: formData.jobTime || null,
        isUrgent: formData.isUrgent,
        skills: skillsArray,
        hostId: "admin",
        hostName: formData.hostName,
        status: formData.status,
        applicantsCount: 0,
        assignedTo: null,
        assignedToName: null,
        createdAt: Timestamp.now(),
        completedAt: null,
      });

      setSuccess(true);
      setTimeout(() => {
      router.push("/jobs");
      }, 2000);
    } catch (error) {
      console.error("Failed to create job:", error);
      setErrors(["Failed to create job. Please try again."]);
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={40} className="text-emerald-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Job Created Successfully!</h2>
          <p className="text-gray-500 mb-6">
            Your job has been posted. Redirecting to jobs list...
          </p>
          <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin mx-auto" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/jobs" className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <ArrowLeft size={20} className="text-gray-600" />
      </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Create New Job</h1>
          <p className="text-gray-500">Fill in the details to post a new job</p>
        </div>
      </div>

      {/* Step Indicator */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isCompleted = index < currentStep;
            const isActive = index === currentStep;
            
            return (
              <div key={step.title} className="flex items-center flex-1">
                <div className="flex flex-col items-center flex-1">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                      isCompleted
                        ? "bg-primary text-white"
                        : isActive
                        ? "bg-primary text-white"
                        : "bg-gray-100 text-gray-400"
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle size={24} />
                    ) : (
                      <Icon size={24} />
                    )}
                  </div>
                  <span
                    className={`mt-2 text-sm font-medium ${
                      isActive ? "text-primary" : "text-gray-500"
                    }`}
                  >
                    {step.title}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`h-1 flex-1 mx-4 rounded ${
                      isCompleted ? "bg-primary" : "bg-gray-200"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Error Messages */}
      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
          <ul className="list-disc list-inside text-red-600 text-sm space-y-1">
            {errors.map((error, i) => (
              <li key={i}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Form Content */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        {/* Step 1: Basic Info */}
        {currentStep === 0 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Job Title *
              </label>
              <div className="relative">
                <Briefcase size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Plumber Required for Bathroom Repair"
                  className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category *
              </label>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFormData({ ...formData, category: cat })}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      formData.category === cat
                        ? "bg-primary text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
        </div>

        <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description *
              </label>
          <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the work to be done in detail..."
                rows={5}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
          />
        </div>
          </div>
        )}

        {/* Step 2: Details */}
        {currentStep === 1 && (
          <div className="space-y-6">
        <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location *
              </label>
              <div className="relative">
                <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="e.g., Chennai, Tamil Nadu"
                  className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Budget (₹) *
                </label>
                <div className="relative">
                  <IndianRupee size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="number"
                    value={formData.budget}
                    onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                    placeholder="5000"
                    min="0"
                    className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>
          </div>
          <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Duration *
                </label>
                <div className="relative">
                  <Clock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <select
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all appearance-none"
                  >
                    <option value="">Select duration</option>
                    {durations.map((dur) => (
                      <option key={dur} value={dur}>
                        {dur}
                      </option>
              ))}
            </select>
                </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Job Date
                </label>
                <div className="relative">
                  <Calendar size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="date"
                    value={formData.jobDate}
                    onChange={(e) => setFormData({ ...formData, jobDate: e.target.value })}
                    className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>
          </div>
          <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Job Time
                </label>
            <input
              type="time"
                  value={formData.jobTime}
                  onChange={(e) => setFormData({ ...formData, jobTime: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>
        </div>

        <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Host Name *
              </label>
              <div className="relative">
                <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={formData.hostName}
                  onChange={(e) => setFormData({ ...formData, hostName: e.target.value })}
                  placeholder="Company or Host name"
                  className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>
        </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Required Skills
        </label>
            <input
              type="text"
                value={formData.skills}
                onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                placeholder="e.g., Pipe fitting, Welding, Problem solving (comma separated)"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
              <p className="text-xs text-gray-500 mt-1">Separate multiple skills with commas</p>
            </div>
          </div>
        )}

        {/* Step 3: Review */}
        {currentStep === 2 && (
          <div className="space-y-6">
            {/* Urgent Toggle */}
            <label className="flex items-center justify-between p-4 bg-amber-50 border border-amber-200 rounded-xl cursor-pointer">
              <div className="flex items-center gap-3">
                <AlertTriangle size={20} className="text-amber-600" />
                <div>
                  <p className="font-medium text-gray-900">Mark as Urgent</p>
                  <p className="text-sm text-gray-500">Get faster responses from workers</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={formData.isUrgent}
                onChange={(e) => setFormData({ ...formData, isUrgent: e.target.checked })}
                className="w-5 h-5 text-amber-600 rounded focus:ring-amber-500"
              />
            </label>

            {/* Status */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              >
                <option value="open">Open (Visible to workers)</option>
                <option value="draft">Draft (Save for later)</option>
              </select>
            </div>

            {/* Summary */}
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">Job Summary</h3>
              </div>
              <div className="divide-y divide-gray-100">
                <SummaryRow label="Title" value={formData.title || "-"} />
                <SummaryRow label="Category" value={formData.category || "-"} />
                <SummaryRow label="Location" value={formData.location || "-"} />
                <SummaryRow label="Budget" value={formData.budget ? `₹${formData.budget}` : "-"} />
                <SummaryRow label="Duration" value={formData.duration || "-"} />
                <SummaryRow label="Host" value={formData.hostName || "-"} />
                {formData.jobDate && (
                  <SummaryRow label="Date" value={new Date(formData.jobDate).toLocaleDateString()} />
                )}
                {formData.jobTime && (
                  <SummaryRow label="Time" value={formData.jobTime} />
                )}
                {formData.skills && (
                  <SummaryRow label="Skills" value={formData.skills} />
                )}
                {formData.isUrgent && (
                  <div className="px-4 py-3 flex items-center gap-2">
                    <AlertTriangle size={16} className="text-amber-500" />
                    <span className="text-amber-600 font-medium">Urgent Job</span>
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
              <p className="text-sm text-blue-700">
                <strong>Note:</strong> Once posted, this job will be visible to all workers in the app. 
                You can edit or close the job at any time from the Jobs list.
              </p>
            </div>
            </div>
          )}
        </div>

      {/* Navigation Buttons */}
      <div className="flex gap-4 mt-6">
        {currentStep > 0 ? (
          <button
            type="button"
            onClick={prevStep}
            className="flex-1 py-3 px-4 border border-gray-200 text-gray-600 font-medium rounded-xl hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
          >
            <ArrowLeft size={18} />
            Previous
          </button>
        ) : (
          <Link
            href="/jobs"
            className="flex-1 py-3 px-4 border border-gray-200 text-gray-600 font-medium rounded-xl hover:bg-gray-50 transition-colors text-center"
          >
            Cancel
          </Link>
        )}
        
        {currentStep < 2 ? (
          <button
            type="button"
            onClick={nextStep}
            className="flex-1 py-3 px-4 bg-primary text-white font-medium rounded-xl hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
          >
            Continue
            <ArrowRight size={18} />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 py-3 px-4 bg-primary text-white font-medium rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <CheckCircle size={18} />
                Create Job
              </>
            )}
          </button>
        )}
      </div>
        </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-4 py-3 flex justify-between">
      <span className="text-gray-500 text-sm">{label}</span>
      <span className="text-gray-900 font-medium text-sm text-right max-w-[60%] truncate">
        {value}
      </span>
    </div>
  );
}
