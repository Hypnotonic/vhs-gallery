import Link from "next/link";
import Auth from "@/components/pages/auth";
import "@/styles/auth.css";

/** The form lives here, so what is typed survives a switch between the pages. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="auth">
      <nav className="wrap" aria-label="Main">
        <Link href="/">← Back to start</Link>
        <Link className="nav-pill" href="/">
          VHS GALLERY
        </Link>
      </nav>
      <Auth />
      {children}
    </div>
  );
}
