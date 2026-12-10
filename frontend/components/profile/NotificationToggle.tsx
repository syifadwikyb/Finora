"use client";

import { useEffect, useState } from "react";
import { getApp } from "firebase/app";
import { getMessaging, isSupported, onRegistered, register, unregister } from "firebase/messaging";
import { auth } from "@/lib/firebase";
import { setPushDevice } from "@/lib/api";

const storageKey = () => `finora_push_${auth.currentUser?.uid}`;

export default function NotificationToggle() {
    const [enabled, setEnabled] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        setEnabled(Boolean(localStorage.getItem(storageKey())));
    }, []);

    const enable = async () => {
        if (!("Notification" in window) || (await Notification.requestPermission()) !== "granted") {
            throw new Error("Izin notifikasi ditolak atau tidak didukung.");
        }
        if (!(await isSupported())) throw new Error("Browser ini belum mendukung push.");

        await navigator.serviceWorker.register("/sw.js");
        const registration = await navigator.serviceWorker.ready;
        const messaging = getMessaging(getApp());

        const fid = await new Promise<string>((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error("Pendaftaran terlalu lama.")), 15000);
            const stop = onRegistered(messaging, (id) => {
                clearTimeout(timer);
                stop();
                resolve(id);
            });
            register(messaging, {
                vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
                serviceWorkerRegistration: registration,
            }).catch(reject);
        });

        await setPushDevice(fid, "POST");
        localStorage.setItem(storageKey(), fid);
    };

    const disable = async () => {
        const fid = localStorage.getItem(storageKey());
        if (fid) await setPushDevice(fid, "DELETE");
        await unregister(getMessaging(getApp()));
        localStorage.removeItem(storageKey());
    };

    const toggle = async () => {
        setBusy(true);
        setError("");
        try {
            await (enabled ? disable() : enable());
            setEnabled(!enabled);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <p className="text-sm font-bold">Pengingat harian</p>
            <p className="text-xs text-slate-500">Diingatkan jam 20.00 WIB untuk mencatat transaksi.</p>
            <button
                type="button"
                onClick={toggle}
                disabled={busy}
                className="w-full py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
                {busy ? "Memproses..." : enabled ? "Matikan notifikasi" : "Aktifkan notifikasi"}
            </button>
            {error && <p className="text-xs text-rose-600">{error}</p>}
        </div>
    );
}