import fs from "fs";
import path from "path";

// Load .env.local
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      process.env[key] = val;
    }
  }
}

const workshops = [
  {
    id: "w-1",
    title: "ورشة الاستقبال",
    title_en: "Reception Workshop",
    description: "إدارة استقبال الضيوف وتنظيم الدخول والتسجيل وتقديم الإرشادات العامة لمعرض الورش.",
    presenter: "",
    image_url: "",
    icon: "Users",
    color: "from-emerald-500 to-teal-700",
    position: 1,
  },
  {
    id: "w-2",
    title: "ورشة التصميم والمونتاج",
    title_en: "Design & Video Editing Workshop",
    description: "صناعة الهوية البصرية، التصميم الجرافيكي، والمونتاج الإبداعي للوسائط الرقمية.",
    presenter: "",
    image_url: "",
    icon: "Palette",
    color: "from-pink-500 to-rose-700",
    position: 2,
  },
  {
    id: "w-3",
    title: "ورشة الأمن السيبراني",
    title_en: "Cybersecurity Workshop",
    description: "مبادئ حماية الأنظمة واكتشاف الثغرات الرقمية وممارسات التشفير والدفاع السيبراني.",
    presenter: "",
    image_url: "",
    icon: "ShieldCheck",
    color: "from-red-500 to-amber-700",
    position: 3,
  },
  {
    id: "w-4",
    title: "ورشة الألعاب - Game Zone",
    title_en: "Games Workshop - Game Zone",
    description: "تطوير وتصميم الألعاب التفاعلية وتجارب التحدي والترفيه الرقمي.",
    presenter: "",
    image_url: "",
    icon: "Gamepad2",
    color: "from-amber-500 to-orange-700",
    position: 4,
  },
  {
    id: "w-5",
    title: "ورشة تطوير الويب",
    title_en: "Web Development Workshop",
    description: "بناء مواقع وتطبيقات ويب سحابية عصرية وسريعة باستخدام أحدث تقنيات الويب.",
    presenter: "",
    image_url: "",
    icon: "Globe",
    color: "from-cyan-500 to-blue-700",
    position: 5,
  },
  {
    id: "w-6",
    title: "ورشة الذكاء الاصطناعي",
    title_en: "Artificial Intelligence Workshop",
    description: "تطبيقات الذكاء الاصطناعي التوليدي، معالجة اللغات الطبيعية ونماذج التعلم الآلي الحديثة.",
    presenter: "",
    image_url: "",
    icon: "Sparkles",
    color: "from-purple-600 to-indigo-800",
    position: 6,
  },
  {
    id: "w-7",
    title: "ورشة تطوير تطبيقات الهاتف",
    title_en: "Mobile App Development Workshop",
    description: "برمجة وتصميم تطبيقات الهواتف الذكية متعددة المنصات وتجربة المستخدم الحديثة.",
    presenter: "",
    image_url: "",
    icon: "Smartphone",
    color: "from-blue-600 to-violet-800",
    position: 7,
  },
];

async function seed() {
  const url = process.env.APPS_SCRIPT_URL;
  const secret = process.env.APPS_SCRIPT_SECRET;

  console.log("🌱 Seeding workshops to Google Sheets...");

  for (const ws of workshops) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        secret,
        action: "saveWorkshop",
        workshop: ws,
      }),
      redirect: "follow",
    });

    const data = await res.json();
    if (data.status === "ok") {
      console.log(`✅ Added: ${ws.title}`);
    } else {
      console.error(`❌ Failed: ${ws.title}`, data);
    }
  }

  console.log("✨ All 7 workshops seeded successfully!");
}

seed().catch(console.error);
