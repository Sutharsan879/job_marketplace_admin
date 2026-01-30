"use client";

import { useEffect, useState } from "react";
import { doc, getDoc, updateDoc, deleteDoc, collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useParams, useRouter } from "next/navigation";
import { format } from "date-fns";
import { ArrowLeft, MapPin, Clock, DollarSign, Calendar, AlertTriangle, User, Check, X, Trash2, Edit } from "lucide-react";
import Link from "next/link";

interface Job {
  id: string;
  title: string;
  category: string;
  description: string;
  location: string;
  budget: number;
  duration: string;
  jobDate?: Date;
  jobTime?: string;
  isUrgent: boolean;
  status: string;
  skills: string[];
  hostId: string;
  hostName: string;
  assignedTo?: string;
  assignedToName?: string;
  applicantsCount: number;
  createdAt: Date;
}

interface Application {
  id: string;
  seekerId: string;
  seekerName: string;
  status: string;
  createdAt: Date;
}

const statusColors: Record<string, string> = {
  open: "bg-blue-100 text-blue-700 border-blue-200",
  draft: "bg-gray-100 text-gray-600 border-gray-200",
  in_progress: "bg-amber-100 text-amber-700 border-amber-200",
  completed: "bg-emerald-100 text-emerald-700 border-emerald-200",
  expired: "bg-red-100 text-red-700 border-red-200",
  cancelled: "bg-red-100 text-red-700 border-red-200",
};

export default function JobDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchJob();
      fetchApplications();
    }
  }, [id]);

  async function fetchJob() {
    try {
      const docRef = doc(db, "jobs", id as string);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setJob({
          id: docSnap.id,
          title: data.title ?? "",
          category: data.category ?? "",
          description: data.description ?? "",
          location: data.location ?? "",
          budget: data.budget ?? 0,
          duration: data.duration ?? "",
          jobDate: data.jobDate?.toDate?.(),
          jobTime: data.jobTime,
          isUrgent: data.isUrgent ?? false,
          status: data.status ?? "open",
          skills: data.skills ?? [],
          hostId: data.hostId ?? "",
          hostName: data.hostName ?? "",
          assignedTo: data.assignedTo,
          assignedToName: data.assignedToName,
          applicantsCount: data.applicantsCount ?? 0,
          createdAt: data.createdAt?.toDate?.() ?? new Date(),
        });
      }
    } catch (e) {
      console.error("Failed to fetch job:", e);
    } finally {
      setLoading(false);
    }
  }

  async function fetchApplications() {
    try {
      const q = query(
        collection(db, "applications"),
        where("jobId", "==", id),
        orderBy("createdAt", "desc")
      );
      const snap = await getDocs(q);
      setApplications(
        snap.docs.map((d) => ({
          id: d.id,
          seekerId: d.data().seekerId ?? "",
          seekerName: d.data().seekerName ?? "",
          status: d.data().status ?? "pending",
          createdAt: d.data().createdAt?.toDate?.() ?? new Date(),
        }))
      );
    } catch (e) {
      console.error("Failed to fetch applications:", e);
    }
  }

  async function handleStatusChange(newStatus: string) {
    if (!job) return;
    try {
      await updateDoc(doc(db, "jobs", job.id), { status: newStatus });
      setJob({ ...job, status: newStatus });
    } catch (e) {
      console.error("Status update failed:", e);
    }
  }

  async function handleDelete() {
    if (!job || !confirm("Are you sure you want to delete this job?")) return;
    try {
      await deleteDoc(doc(db, "jobs", job.id));
      router.push("/jobs");
    } catch (e) {
      console.error("Delete failed:", e);
    }
  }

  async function handleApplicationStatus(appId: string, status: string) {
    try {
      await updateDoc(doc(db, "applications", appId), {
        status,
        respondedAt: new Date(),
      });
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status } : a))
      );
    } catch (e) {
      console.error("Application status update failed:", e);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Job not found</p>
        <Link href="/jobs" className="text-primary mt-4 inline-block">
          Back to Jobs
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link
            href="/jobs"
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft size={20} className="text-gray-600" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{job.title}</h1>
            <p className="text-gray-500">{job.category}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <Edit size={18} />
          </button>
          <button
            onClick={handleDelete}
            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="col-span-2 space-y-6">
          {/* Status & Info */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <span
                  className={`px-3 py-1.5 rounded-full text-sm font-medium border ${
                    statusColors[job.status] || "bg-gray-100 text-gray-600"
                  }`}
                >
                  {job.status.replace("_", " ").toUpperCase()}
                </span>
                {job.isUrgent && (
                  <span className="flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-700 rounded-full text-sm font-medium border border-red-200">
                    <AlertTriangle size={14} />
                    Urgent
                  </span>
                )}
              </div>
              <select
                value={job.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="open">Open</option>
                <option value="draft">Draft</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="expired">Expired</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <MapPin size={20} className="text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Location</p>
                  <p className="font-medium text-gray-900">{job.location}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <DollarSign size={20} className="text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Budget</p>
                  <p className="font-medium text-gray-900">₹{job.budget.toLocaleString()}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <Clock size={20} className="text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Duration</p>
                  <p className="font-medium text-gray-900">{job.duration || "-"}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <Calendar size={20} className="text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Posted</p>
                  <p className="font-medium text-gray-900">{format(job.createdAt, "dd MMM yyyy")}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Description</h3>
            <p className="text-gray-600 whitespace-pre-wrap">{job.description}</p>

            {job.skills.length > 0 && (
              <div className="mt-6">
                <h4 className="font-medium text-gray-900 mb-3">Required Skills</h4>
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Applications */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900">
                Applications ({applications.length})
              </h3>
            </div>
            {applications.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                No applications yet
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {applications.map((app) => (
                  <div
                    key={app.id}
                    className="flex items-center justify-between px-6 py-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-primary to-purple-400 rounded-full flex items-center justify-center text-white font-semibold">
                        {app.seekerName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{app.seekerName}</p>
                        <p className="text-sm text-gray-500">
                          Applied {format(app.createdAt, "dd MMM yyyy")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {app.status === "pending" ? (
                        <>
                          <button
                            onClick={() => handleApplicationStatus(app.id, "accepted")}
                            className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          >
                            <Check size={18} />
                          </button>
                          <button
                            onClick={() => handleApplicationStatus(app.id, "rejected")}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <X size={18} />
                          </button>
                        </>
                      ) : (
                        <span
                          className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                            app.status === "accepted"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {app.status}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Host Info */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Posted By</h3>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <User size={24} className="text-purple-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{job.hostName}</p>
                <p className="text-sm text-gray-500">Host</p>
              </div>
            </div>
          </div>

          {/* Assigned Worker */}
          {job.assignedToName && (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Assigned To</h3>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center">
                  <User size={24} className="text-teal-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">{job.assignedToName}</p>
                  <p className="text-sm text-gray-500">Seeker</p>
                </div>
              </div>
            </div>
          )}

          {/* Quick Stats */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Quick Stats</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Applicants</span>
                <span className="font-semibold text-gray-900">{job.applicantsCount}</span>
              </div>
              {job.jobDate && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Job Date</span>
                  <span className="font-semibold text-gray-900">
                    {format(job.jobDate, "dd MMM yyyy")}
                  </span>
                </div>
              )}
              {job.jobTime && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Job Time</span>
                  <span className="font-semibold text-gray-900">{job.jobTime}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
