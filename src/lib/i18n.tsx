import { createContext, useCallback, useContext, useEffect, useState } from "react";

type Lang = "en" | "bn";
type Dict = Record<string, { en: string; bn: string }>;

const dict: Dict = {
  "nav.dashboard": { en: "Dashboard", bn: "ড্যাশবোর্ড" },
  "nav.owners": { en: "Owners", bn: "মালিক" },
  "nav.patients": { en: "Patients", bn: "রোগী" },
  "nav.staff": { en: "Staff", bn: "কর্মী" },
  "nav.appointments": { en: "Appointments", bn: "অ্যাপয়েন্টমেন্ট" },
  "nav.consultations": { en: "Consultations", bn: "পরামর্শ" },
  "nav.prescriptions": { en: "Prescriptions", bn: "প্রেসক্রিপশন" },
  "nav.vaccinations": { en: "Vaccinations", bn: "টিকা" },
  "nav.surgeries": { en: "Surgeries", bn: "সার্জারি" },
  "nav.lab": { en: "Lab", bn: "ল্যাব" },
  "nav.admissions": { en: "Admissions", bn: "ভর্তি" },
  "nav.grooming": { en: "Grooming", bn: "গ্রুমিং" },
  "nav.pos": { en: "POS", bn: "পস" },
  "nav.inventory": { en: "Inventory", bn: "স্টক" },
  "nav.invoices": { en: "Invoices", bn: "চালান" },
  "nav.notifications": { en: "Notifications", bn: "নোটিফিকেশন" },
  "nav.reports": { en: "Reports", bn: "রিপোর্ট" },
  "nav.signout": { en: "Sign out", bn: "সাইন আউট" },
  "lang.toggle": { en: "বাংলা", bn: "English" },
};

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (key: string) => string };
const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    const saved = typeof window !== "undefined" ? (localStorage.getItem("lang") as Lang | null) : null;
    if (saved === "bn" || saved === "en") setLangState(saved);
  }, []);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    if (typeof window !== "undefined") localStorage.setItem("lang", l);
  }, []);
  const t = useCallback((key: string) => dict[key]?.[lang] ?? key, [lang]);
  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
