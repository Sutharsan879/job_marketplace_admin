"use client";

import { useEffect, useState } from "react";
import { collection, getCountFromServer, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { Briefcase, Users, Clock, CheckCircle, AlertTriangle, TrendingUp, ArrowRight, IndianRupee } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";

interface Stats {
  totalJobs: number;
  openJobs: number;
  inProgressJobs: number;
  completedJobs: number;
  urgentJobs: number;
  totalUsers: number;
  hosts: number;
  seekers: number;
  pendingApplications: number;
  totalBudget: number;
}

interface RecentJob {
  id: string;
  title: string;
  category: string;
  status: string;
  budget: number;
  createdAt: Date;
}

interface RecentUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: Date;
}

export default function Dashboard() {
  const { userData } = useAuth();
  const [stats, setStats] = useState<Stats>({
    totalJobs: 0,
    openJobs: 0,
    inProgressJobs: 0,
    completedJobs: 0,
    urgentJobs: 0,
    totalUsers: 0,
    hosts: 0,
    seekers: 0,
    pendingApplications: 0,
    totalBudget: 0,
  });
  const [recentJobs, setRecentJobs] = useState<RecentJob[]>([]);
  const [recentUsers, setRecentUsers] = useState<RecentUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const jobsRef = collection(db, "jobs");
      const usersRef = collection(db, "users");
      const appsRef = collection(db, "applications");

      // Fetch counts
      const [total, open, inProgress, completed, urgent, users, hosts, seekers, pendingApps] =
        await Promise.all([
          getCountFromServer(jobsRef),
          getCountFromServer(query(jobsRef, where("status", "==", "open"))),
          getCountFromServer(query(jobsRef, where("status", "==", "in_progress"))),
          getCountFromServer(query(jobsRef, where("status", "==", "completed"))),
          getCountFromServer(query(jobsRef, where("isUrgent", "==", true))),
          getCountFromServer(usersRef),
          getCountFromServer(query(usersRef, where("role", "==", "host"))),
          getCountFromServer(query(usersRef, where("role", "==", "seeker"))),
          getCountFromServer(query(appsRef, where("status", "==", "pending"))),
        ]);

      // Fetch recent jobs with budget
      const recentJobsSnap = await getDocs(
        query(jobsRef, orderBy("createdAt", "desc"), limit(5))
      );
      
      let totalBudget = 0;
      const jobs = recentJobsSnap.docs.map((d) => {
        const data = d.data();
        totalBudget += data.budget || 0;
        return {
          id: d.id,
          title: data.title ?? "",
          category: data.category ?? "",
          status: data.status ?? "open",
          budget: data.budget ?? 0,
          createdAt: data.createdAt?.toDate?.() ?? new Date(),
        };
      });
      setRecentJobs(jobs);

      // Get total budget from all jobs
      const allJobsSnap = await getDocs(jobsRef);
      totalBudget = allJobsSnap.docs.reduce((sum, d) => sum + (d.data().budget || 0), 0);

      setStats({
        totalJobs: total.data().count,
        openJobs: open.data().count,
        inProgressJobs: inProgress.data().count,
        completedJobs: completed.data().count,
        urgentJobs: urgent.data().count,
        totalUsers: users.data().count,
        hosts: hosts.data().count,
        seekers: seekers.data().count,
        pendingApplications: pendingApps.data().count,
        totalBudget,
      });

      // Fetch recent users
      const recentUsersSnap = await getDocs(
        query(usersRef, orderBy("createdAt", "desc"), limit(5))
      );
      setRecentUsers(
        recentUsersSnap.docs.map((d) => ({
          id: d.id,
          name: d.data().name ?? "",
          email: d.data().email ?? "",
          role: d.data().role ?? "seeker",
          createdAt: d.data().createdAt?.toDate?.() ?? new Date(),
        }))
      );
    } catch (e) {
      console.error("Failed to fetch data:", e);
    } finally {
      setLoading(false);
    }
  }

  const statCards = [
    { label: "Total Jobs", value: stats.totalJobs, icon: Briefcase, color: "bg-primary", bgLight: "bg-primary/10" },
    { label: "Open Jobs", value: stats.openJobs, icon: Clock, color: "bg-blue-500", bgLight: "bg-blue-50" },
    { label: "In Progress", value: stats.inProgressJobs, icon: TrendingUp, color: "bg-amber-500", bgLight: "bg-amber-50" },
    { label: "Completed", value: stats.completedJobs, icon: CheckCircle, color: "bg-emerald-500", bgLight: "bg-emerald-50" },
    { label: "Urgent Jobs", value: stats.urgentJobs, icon: AlertTriangle, color: "bg-red-500", bgLight: "bg-red-50" },
    { label: "Total Users", value: stats.totalUsers, icon: Users, color: "bg-teal-500", bgLight: "bg-teal-50" },
  ];

  const statusColors: Record<string, string> = {
    open: "bg-blue-100 text-blue-700",
    draft: "bg-gray-100 text-gray-600",
    in_progress: "bg-amber-100 text-amber-700",
    completed: "bg-emerald-100 text-emerald-700",
  };

  const roleColors: Record<string, string> = {
    host: "bg-purple-100 text-purple-700",
    seeker: "bg-teal-100 text-teal-700",
    admin: "bg-red-100 text-red-700",
  };

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">
            Welcome back, {userData?.name || "Admin"}
          </p>
        </div>
        <div className="text-sm text-gray-500">
          {format(new Date(), "EEEE, dd MMMM yyyy")}
        </div>
      </div>

      {/* Stats Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl p-6 shadow-sm animate-pulse h-28 border border-gray-100" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">{card.label}</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">{card.value}</p>
                  </div>
                  <div className={`${card.color} text-white p-3 rounded-xl`}>
                    <Icon size={24} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Stats Bar */}
      <div className="bg-gradient-to-r from-primary to-purple-500 rounded-xl p-6 mb-8 text-white">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
          <div>
            <p className="text-white/70 text-sm">Hosts</p>
            <p className="text-2xl font-bold">{stats.hosts}</p>
          </div>
          <div>
            <p className="text-white/70 text-sm">Seekers</p>
            <p className="text-2xl font-bold">{stats.seekers}</p>
          </div>
          <div>
            <p className="text-white/70 text-sm">Pending Applications</p>
            <p className="text-2xl font-bold">{stats.pendingApplications}</p>
          </div>
          <div>
            <p className="text-white/70 text-sm">Completion Rate</p>
            <p className="text-2xl font-bold">
              {stats.totalJobs > 0 ? Math.round((stats.completedJobs / stats.totalJobs) * 100) : 0}%
            </p>
          </div>
          <div>
            <p className="text-white/70 text-sm flex items-center gap-1">
              <IndianRupee size={14} /> Total Budget
            </p>
            <p className="text-2xl font-bold">₹{stats.totalBudget.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Jobs */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Recent Jobs</h2>
            <Link href="/jobs" className="text-primary text-sm font-medium flex items-center gap-1 hover:underline">
              View All <ArrowRight size={14} />
            </Link>
          </div>
          <div className="divide-y divide-gray-100">
            {loading ? (
              <div className="p-6 text-center text-gray-500">Loading...</div>
            ) : recentJobs.length === 0 ? (
              <div className="p-6 text-center text-gray-500">No jobs yet</div>
            ) : (
              recentJobs.map((job) => (
                <Link key={job.id} href={`/jobs/${job.id}`} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors">
                  <div>
                    <p className="font-medium text-gray-900">{job.title}</p>
                    <p className="text-sm text-gray-500">{job.category}</p>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${statusColors[job.status] || "bg-gray-100 text-gray-600"}`}>
                      {job.status.replace("_", " ")}
                    </span>
                    <p className="text-sm text-gray-500 mt-1">₹{job.budget.toLocaleString()}</p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recent Users */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Recent Users</h2>
            <Link href="/users" className="text-primary text-sm font-medium flex items-center gap-1 hover:underline">
              View All <ArrowRight size={14} />
            </Link>
          </div>
          <div className="divide-y divide-gray-100">
            {loading ? (
              <div className="p-6 text-center text-gray-500">Loading...</div>
            ) : recentUsers.length === 0 ? (
              <div className="p-6 text-center text-gray-500">No users yet</div>
            ) : (
              recentUsers.map((user) => (
                <div key={user.id} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-primary to-purple-400 rounded-full flex items-center justify-center text-white font-semibold">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{user.name}</p>
                      <p className="text-sm text-gray-500">{user.email}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${roleColors[user.role] || "bg-gray-100 text-gray-600"}`}>
                    {user.role}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
