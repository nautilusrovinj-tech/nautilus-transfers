import type { Metadata } from "next";
import { Compass, Download } from "lucide-react";

export const metadata: Metadata = {
  title: "Install Nautilus Driver",
};

// Always show the newest build.
export const dynamic = "force-dynamic";

const BUCKET =
  "https://qgtwaeheozbpvfmzgegf.supabase.co/storage/v1/object/public/apps";

async function latest() {
  try {
    const res = await fetch(`${BUCKET}/version.json`, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as {
      version: string;
      file: string;
      builtAt: string;
    };
  } catch {
    return null;
  }
}

export default async function InstallPage() {
  const info = await latest();
  const href = info ? `${BUCKET}/${info.file}` : null;

  return (
    <div className="min-h-screen bg-navy px-5 py-10 text-white">
      <div className="mx-auto max-w-md">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand">
            <Compass size={24} aria-hidden="true" />
          </div>
          <div>
            <div className="font-heading text-xl font-bold">Nautilus Driver</div>
            <div className="text-sm text-slate-400">Android app for drivers</div>
          </div>
        </div>

        <div className="mt-8 rounded-3xl bg-white p-6 text-slate-900">
          {href ? (
            <>
              <a
                href={href}
                className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-brand text-lg font-bold text-white hover:bg-brand-hover"
              >
                <Download size={20} aria-hidden="true" />
                Download the app
              </a>
              <p className="mt-2 text-center text-xs text-slate-500">
                Version {info?.version} · Android 8 or newer
              </p>
            </>
          ) : (
            <p className="text-center text-sm text-slate-600">
              The app isn&apos;t published yet. Ask dispatch for the file.
            </p>
          )}

          <h2 className="mt-6 font-heading text-lg font-semibold">How to install</h2>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-slate-700">
            <li>Tap <b>Download the app</b> and open the downloaded file.</li>
            <li>
              If Android asks, allow your browser to <b>install unknown apps</b>, then go back and tap <b>Install</b>.
            </li>
            <li>Open <b>Nautilus Driver</b> and sign in with your usual email and password.</li>
            <li>
              Allow <b>notifications</b>. When you start your first transfer, allow location <b>&quot;All the time&quot;</b>.
            </li>
            <li>
              Settings › Apps › <b>Nautilus Driver</b> › Battery: choose <b>Unrestricted</b>, so Android doesn&apos;t stop location sharing while you drive.
            </li>
            <li>During a transfer, don&apos;t swipe the app away from recent apps. Using Google Maps or turning the screen off is fine.</li>
          </ol>

          <h2 className="mt-6 font-heading text-lg font-semibold">Kako instalirati</h2>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-slate-700">
            <li>Dodirnite <b>Download the app</b> i otvorite preuzetu datoteku.</li>
            <li>Ako Android pita, dopustite pregledniku <b>instalaciju nepoznatih aplikacija</b>, pa dodirnite <b>Instaliraj</b>.</li>
            <li>Otvorite <b>Nautilus Driver</b> i prijavite se svojim e-mailom i lozinkom.</li>
            <li>Dopustite <b>obavijesti</b>, a kod prvog transfera lokaciju <b>&quot;Uvijek dopusti&quot;</b>.</li>
            <li>Postavke › Aplikacije › <b>Nautilus Driver</b> › Baterija: odaberite <b>Neograničeno</b>.</li>
            <li>Tijekom transfera ne zatvarajte aplikaciju povlačenjem iz nedavnih aplikacija. Google Maps i ugašen ekran su u redu.</li>
          </ol>

          <p className="mt-6 rounded-xl bg-slate-100 p-3 text-xs text-slate-600">
            Your location is shared with dispatch only while a transfer is in
            progress, from <b>Start transfer</b> to <b>Complete transfer</b>, and is
            kept for 90 days. / Lokacija se dijeli s dispečerom samo tijekom
            transfera i čuva se 90 dana.
          </p>
        </div>
      </div>
    </div>
  );
}
