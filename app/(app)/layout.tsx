import Sidebar from "@/components/Sidebar";
import AuthProvider from "@/components/AuthProvider";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <div className="layout">
        <Sidebar />
        <main className="main-content">{children}</main>
      </div>
    </AuthProvider>
  );
}
