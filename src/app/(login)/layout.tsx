import Link from "next/link";
import "./login.css";

export default function LoginLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="wpl">
      <div className="wpl-box">
        <Link href="/" className="wpl-logo" aria-label="CluckFarming home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.png" alt="" />
          <span>CluckFarming</span>
        </Link>
        {children}
        <p className="wpl-back"><Link href="/">← Go to CluckFarming</Link></p>
      </div>
    </div>
  );
}
