"use client";

import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  updateDoc,
  doc,
  getDoc,
  orderBy,
  query,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { format } from "date-fns";
import { Check, X, Search, Clock, CheckCircle, XCircle, RefreshCw } from "lucide-react";

interface Application {
  id: string;
  jobId: string;
  jobTitle: string;
  seekerId: string;
  seekerName: string;
  status: string;
  coverLetter?: string;
  createdAt: Date;
  respondedAt?: Date;
}

const statusConfig: Record<string, { color: string; icon: React.ElementType }> = {
  pending: { color: "bg-amber-100 text-amber-700", icon: Clock },
  accepted: { color: "bg-emerald-100 text-emerald-700", icon: CheckCircle },
  rejected: { color: "bg-red-100 text-red-700", icon: XCircle },
  withdrawn: { color: "bg-gray-100 text-gray-600", icon: XCircle },
};

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  useEffect(() => {
    fetchApplications();
  }, []);

  async function fetchApplications() {
    setLoading(true);
    try {
      const q = query(collection(db, "applications"), orderBy("appliedAt", "desc"));
      const snapshot = await getDocs(q);
      
      const apps: Application[] = [];
      
      for (const docSnap of snapshot.docs) {
        const raw = docSnap.data();
        
        // Fetch job title
        let jobTitle = raw.jobTitle || "";
        if (!jobTitle && raw.jobId) {
          try {
            const jobDoc = await getDoc(doc(db, "jobs", raw.jobId));
            if (jobDoc.exists()) {
              jobTitle = jobDoc.data().title || "Unknown Job";
            }
          } catch {
            jobTitle = "Unknown Job";
          }
        }
        
        apps.push({
          id: docSnap.id,
          jobId: raw.jobId ?? "",
          jobTitle,
          seekerId: raw.seekerId ?? "",
          seekerName: raw.seekerName ?? "",
          status: raw.status ?? "pending",
          coverLetter: raw.coverLetter,
          createdAt: raw.appliedAt?.toDate?.() ?? raw.createdAt?.toDate?.() ?? new Date(),
          respondedAt: raw.respondedAt?.toDate?.(),
        });
      }
      
      setApplications(apps);
    } catch (e) {
      console.error("Failed to fetch applications:", e);
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusUpdate(id: string, newStatus: string) {
    try {
      await updateDoc(doc(db, "applications", id), {
        status: newStatus,
        respondedAt: Timestamp.now(),
      });
      setApplications((prev) =>
        prev.map((a) =>
          a.id === id ? { ...a, status: newStatus, respondedAt: new Date() } : a
        )
      );
    } catch (e) {
      console.error("Status update failed:", e);
    }
  }

  const filtered = applications.filter((a) => {
    const matchSearch =
      a.jobTitle.toLowerCase().includes(search.toLowerCase()) ||
      a.seekerName.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "all" || a.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const stats = {
    total: applications.length,
    pending: applications.filter((a) => a.status === "pending").length,
    accepted: applications.filter((a) => a.status === "accepted").length,
    rejected: applications.filter((a) => a.status === "rejected").length,
  };

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Applications</h1>
        <button
          onClick={fetchApplications}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <p className="text-sm text-gray-500">Total</p>
          <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
        </div>
        <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
          <p className="text-sm text-amber-600">Pending</p>
          <p className="text-2xl font-bold text-amber-700">{stats.pending}</p>
        </div>
        <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-200">
          <p className="text-sm text-emerald-600">Accepted</p>
          <p className="text-2xl font-bold text-emerald-700">{stats.accepted}</p>
        </div>
        <div className="bg-red-50 rounded-xl p-4 border border-red-200">
          <p className="text-sm text-red-600">Rejected</p>
          <p className="text-2xl font-bold text-red-700">{stats.rejected}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            placeholder="Search by job or applicant..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="border border-gray-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="rejected">Rejected</option>
          <option value="withdrawn">Withdrawn</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500">
            <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-4" />
            Loading applications...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No applications found</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-6 py-3 font-medium text-gray-500">Job</th>
                <th className="text-left px-6 py-3 font-medium text-gray-500">Applicant</th>
                <th className="text-left px-6 py-3 font-medium text-gray-500">Status</th>
                <th className="text-left px-6 py-3 font-medium text-gray-500">Applied</th>
                <th className="text-left px-6 py-3 font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((app) => {
                const StatusIcon = statusConfig[app.status]?.icon || Clock;
                return (
                  <tr key={app.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{app.jobTitle || "Unknown Job"}</div>
                      <div className="text-xs text-gray-400">ID: {app.jobId.slice(0, 8)}...</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-teal-400 to-teal-600 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                          {app.seekerName.charAt(0).toUpperCase()}
                        </div>
                        <div className="font-medium text-gray-900">{app.seekerName}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${
                          statusConfig[app.status]?.color || "bg-gray-100 text-gray-600"
                        }`}
                      >
                        <StatusIcon size={12} />
                        {app.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-500">
                      {format(app.createdAt, "dd MMM yyyy")}
                    </td>
                    <td className="px-6 py-4">
                      {app.status === "pending" ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleStatusUpdate(app.id, "accepted")}
                            className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Accept"
                          >
                            <Check size={16} />
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(app.id, "rejected")}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Reject"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-xs">
                          {app.respondedAt ? `Responded ${format(app.respondedAt, "dd MMM")}` : "-"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
