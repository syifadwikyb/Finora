import { X } from "lucide-react";

type Props = {
    title: string;
    submitLabel: string;
    submitting: boolean;
    onClose: () => void;
    onSubmit: () => void;
    children: React.ReactNode;
};

export const inputClass =
    "w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700";

export default function Modal({ title, submitLabel, submitting, onClose, onSubmit, children }: Props) {
    return (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
            <form
                onSubmit={(e) => { e.preventDefault(); onSubmit(); }}
                className="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-sm space-y-4 text-xs"
            >
                <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">{title}</h3>
                    <button type="button" onClick={onClose} className="text-slate-400 cursor-pointer"><X className="w-4 h-4" /></button>
                </div>
                {children}
                <button type="submit" disabled={submitting} className="w-full py-2.5 rounded-xl bg-emerald-700 disabled:opacity-50 text-white font-semibold cursor-pointer">
                    {submitLabel}
                </button>
            </form>
        </div>
    );
}