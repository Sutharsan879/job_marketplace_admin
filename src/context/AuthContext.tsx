"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useRouter, usePathname } from "next/navigation";

// Pages that don't require authentication
const PUBLIC_PAGES = ["/login", "/setup"];

interface UserData {
  id: string;
  name: string;
  email: string;
  role: string;
  isAdmin: boolean;
}

interface AuthContextType {
  user: User | null;
  userData: UserData | null;
  loading: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userData: null,
  loading: true,
  logout: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const isPublicPage = PUBLIC_PAGES.includes(pathname);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      console.log("Auth state changed:", firebaseUser?.email || "No user");
      console.log("Current path:", pathname);
      console.log("Is public page:", isPublicPage);

      if (firebaseUser) {
        try {
          // Fetch user data from Firestore
          const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
          
          if (userDoc.exists()) {
            const data = userDoc.data();
            const isAdmin = data.role === "admin" || data.isAdmin === true;
            
            if (isAdmin) {
              setUser(firebaseUser);
              setUserData({
                id: firebaseUser.uid,
                name: data.name || "",
                email: data.email || firebaseUser.email || "",
                role: data.role || "admin",
                isAdmin: true,
              });
              
              // Redirect to dashboard if on login or setup page
              if (pathname === "/login" || pathname === "/setup") {
                router.push("/");
              }
            } else {
              // Not an admin - sign out
              await signOut(auth);
              setUser(null);
              setUserData(null);
              if (!isPublicPage) {
                router.push("/login");
              }
            }
          } else {
            // No user document found - might be in the middle of setup
            // Don't sign out immediately if on setup page
            if (pathname === "/setup") {
              // Allow setup to continue
              setUser(firebaseUser);
              setUserData(null);
            } else {
              await signOut(auth);
              setUser(null);
              setUserData(null);
              if (!isPublicPage) {
                router.push("/login");
              }
            }
          }
        } catch (error) {
          console.error("Error fetching user data:", error);
          if (!isPublicPage) {
            await signOut(auth);
            setUser(null);
            setUserData(null);
          }
        }
      } else {
        setUser(null);
        setUserData(null);
        // Only redirect if not on a public page
        if (!isPublicPage) {
          router.push("/login");
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [router, pathname, isPublicPage]);

  async function logout() {
    try {
      await signOut(auth);
      setUser(null);
      setUserData(null);
      router.push("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  }

  return (
    <AuthContext.Provider value={{ user, userData, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
