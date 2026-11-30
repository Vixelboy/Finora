import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "FINORA — Smart Finance Tracker",
  description: "Pengelola keuangan pribadi modern, cerdas, dan santai untuk generasi muda",
  applicationName: "Finora",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Finora",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8F7FF" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1020" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

const themeScript = `try{
  var t=localStorage.getItem('theme');
  var isDark = t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches);
  if(isDark) document.documentElement.classList.add('dark');
  
  var c = localStorage.getItem('finora_clay_theme_v2');
  if(c){
    var th = JSON.parse(c);
    var act = (th.colors || []).slice(0, th.colorCount || 2);
    if(act.length >= 1){
      var grad = '';
      if(act.length === 1){
        grad = 'linear-gradient(' + (th.angle||135) + 'deg, ' + act[0].color + ' 0%, ' + act[0].color + ' 100%)';
      } else if(act.length === 2){
        var tot = Math.max(act[0].stop||1, 1) + Math.max(act[1].stop||1, 1);
        var split = Math.round((Math.max(act[0].stop||1, 1) / tot) * 100);
        var bSt = Math.max(0, split - 20);
        var bEn = Math.min(100, split + 20);
        grad = 'linear-gradient(' + (th.angle||135) + 'deg, ' + act[0].color + ' 0%, ' + act[0].color + ' ' + bSt + '%, ' + act[1].color + ' ' + bEn + '%, ' + act[1].color + ' 100%)';
      } else {
        var tot = act.reduce(function(a,b){return a + Math.max(b.stop||1, 1)}, 0);
        var acc = 0;
        var pts = [];
        act.forEach(function(item, idx){
          if(idx===0){
            acc += Math.max(item.stop||1, 1);
            var m = Math.round(((acc/tot)*100)*0.7);
            pts.push(item.color + ' 0%');
            pts.push(item.color + ' ' + m + '%');
          } else if(idx === act.length - 1){
            pts.push(item.color + ' 100%');
          } else {
            var c = Math.round((acc/tot)*100);
            acc += Math.max(item.stop||1, 1);
            pts.push(item.color + ' ' + c + '%');
          }
        });
        grad = 'linear-gradient(' + (th.angle||135) + 'deg, ' + pts.join(', ') + ')';
      }
      var r = document.documentElement;
      r.style.setProperty('--clay-theme-gradient', grad);
      r.style.setProperty('--clay-icon-gradient', grad);
      r.style.setProperty('--clay-primary', act[0].color);
      if(act[1]) r.style.setProperty('--clay-secondary', act[1].color);

      var hex = (act[0].color || '').replace('#','');
      if(hex.length === 3) hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
      var rVal = parseInt(hex.substr(0,2),16)||0;
      var gVal = parseInt(hex.substr(2,2),16)||0;
      var bVal = parseInt(hex.substr(4,2),16)||0;
      var yiq = ((rVal*299)+(gVal*587)+(bVal*114))/1000;
      var isLight = yiq >= 180;
      r.style.setProperty('--clay-hero-text', isLight ? '#0F172A' : '#FFFFFF');
      r.style.setProperty('--clay-hero-text-sub', isLight ? '#475569' : 'rgba(255,255,255,0.9)');
      
      if(th.applyToBg !== false){
        function h2r(h,a){
          var s=h.replace('#','');
          if(s.length===3) s=s[0]+s[0]+s[1]+s[1]+s[2]+s[2];
          var n=parseInt(s,16);
          return isNaN(n)?'rgba(124,58,237,'+a+')':'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')';
        }
        var a1 = isDark ? 0.18 : 0.14;
        var a2 = isDark ? 0.12 : 0.08;
        var b1 = h2r(act[0].color, a1);
        var b2 = h2r((act[1]||act[0]).color, a2);
        var bg = 'linear-gradient(' + (th.angle||135) + 'deg, ' + b1 + ', ' + b2 + ') fixed, ' + (isDark ? '#0B1020' : '#F8F7FF');
        r.style.setProperty('--clay-bg-gradient', bg);
      }
    }
  }
}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans min-h-screen selection:bg-brand selection:text-white">
        {children}
        <Toaster
          richColors
          position="top-center"
          toastOptions={{
            duration: 2500,
            className: "rounded-2xl text-sm font-medium shadow-xl",
          }}
        />
      </body>
    </html>
  );
}
