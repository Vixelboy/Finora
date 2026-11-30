import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC = ["/login", "/register", "/forgot-password", "/reset-password", "/auth"];

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const p = req.nextUrl.pathname;
  const isPublic = PUBLIC.some((x) => p.startsWith(x));
  const isDemo = req.cookies.get("finora_demo")?.value === "true";

  // Jika mode demo aktif, izinkan akses ke semua halaman aplikasi
  if (isDemo) {
    if (p === "/login" || p === "/register") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return res;
  }

  // Jika Supabase URL belum diisi atau masih placeholder, otomatis izinkan demo mode
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey || supabaseUrl.includes("placeholder")) {
    // Auto-set demo cookie so the app works without real Supabase
    if (p === "/login" || p === "/register") {
      const redirect = NextResponse.redirect(new URL("/dashboard", req.url));
      redirect.cookies.set("finora_demo", "true", { path: "/", maxAge: 604800 });
      return redirect;
    }
    // Allow all app pages in placeholder/demo mode
    const demoRes = NextResponse.next({ request: req });
    demoRes.cookies.set("finora_demo", "true", { path: "/", maxAge: 604800 });
    return demoRes;
  }

  try {
    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (list: any[]) => {
          list.forEach(({ name, value }: any) => req.cookies.set(name, value));
          res = NextResponse.next({ request: req });
          list.forEach(({ name, value, options }: any) => res.cookies.set(name, value, options));
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user && !isPublic) return NextResponse.redirect(new URL("/login", req.url));
    if (user && (p === "/login" || p === "/register")) return NextResponse.redirect(new URL("/dashboard", req.url));
  } catch (err) {
    if (!isPublic) return NextResponse.redirect(new URL("/login", req.url));
  }

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.json|sw.js|icons|.*\\.png$).*)"],
};
