"use client";

import { useSettings } from "@/lib/settingsContext";

export default function AuthLangSwitch() {
    const { language, setLanguage } = useSettings();

    return (
        <div className="fixed top-4 right-4 z-20 flex rounded-full bg-white/20 backdrop-blur-sm border border-white/30 p-0.5 text-xs font-semibold text-white">
            {(["id", "en"] as const).map((l) => (
                <button
                    key={l}
                    type="button"
                    onClick={() => setLanguage(l)}
                    className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${language === l ? "bg-white text-emerald-700" : "hover:bg-white/10"
                        }`}
                >
                    {l.toUpperCase()}
                </button>
            ))}
        </div>
    );
}