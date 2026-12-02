import type { Metadata } from "next";
import AdminDashboard from "../components/AdminDashboard";
import "./admin.css";

export const metadata: Metadata = {
  title: "Booking Command Centre | Sea Dreams",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminDashboard />;
}
