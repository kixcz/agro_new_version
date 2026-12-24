import InputError from '@/components/input-error';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { type BreadcrumbItem } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler, useMemo, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import {
    CheckCircle2,
    Circle,
    Eye,
    EyeOff,
    KeyRound,
    LoaderCircle,
    Lock,
    Save,
    ShieldCheck,
} from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Password settings',
        href: '/settings/password',
    },
];

export default function Password() {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const { data, setData, errors, put, reset, processing, recentlySuccessful } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const checks = useMemo(() => {
        const p = data.password;
        return [
            { label: 'At least 8 characters', passed: p.length >= 8 },
            { label: 'Contains uppercase & lowercase letters', passed: /[A-Z]/.test(p) && /[a-z]/.test(p) },
            { label: 'Contains at least one number', passed: /\d/.test(p) },
            { label: 'Contains a special symbol (!@#$...)', passed: /[^A-Za-z0-9]/.test(p) },
            { label: 'Confirmation matches new password', passed: p.length > 0 && p === data.password_confirmation },
        ];
    }, [data.password, data.password_confirmation]);

    const strengthScore = checks.slice(0, 4).filter((c) => c.passed).length;
    const strengthMeta =
        strengthScore <= 1
            ? { label: 'Weak', color: 'bg-rose-500' }
            : strengthScore === 2
              ? { label: 'Fair', color: 'bg-amber-500' }
              : strengthScore === 3
                ? { label: 'Good', color: 'bg-lime-500' }
                : { label: 'Strong', color: 'bg-emerald-600' };

    const updatePassword: FormEventHandler = (e) => {
        e.preventDefault();

        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errors) => {
                if (errors.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current?.focus();
                }
                if (errors.current_password) {
                    reset('current_password');
                    currentPasswordInput.current?.focus();
                }
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Password settings" />

            <SettingsLayout>
                {/* 12-Column Bento Grid */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    {/* Bento Tile 1 (7 cols): Update Password Form */}
                    <form
                        onSubmit={updatePassword}
                        className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-7 dark:border-slate-800 dark:bg-card"
                    >
                        <div>
                            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
                                <div className="flex items-center gap-2.5">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                        <KeyRound className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Update Password</h3>
                                        <p className="text-xs text-muted-foreground">
                                            Use a strong, unique password to keep your account protected.
                                        </p>
                                    </div>
                                </div>
                                {recentlySuccessful && (
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                        Password updated
                                    </span>
                                )}
                            </div>

                            <div className="space-y-4">
                                {/* Current Password */}
                                <div className="space-y-1.5">
                                    <Label htmlFor="current_password" className="text-xs font-semibold">Current Password</Label>
                                    <div className="relative">
                                        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <Input
                                            id="current_password"
                                            ref={currentPasswordInput}
                                            value={data.current_password}
                                            onChange={(e) => setData('current_password', e.target.value)}
                                            type={showCurrent ? 'text' : 'password'}
                                            autoComplete="current-password"
                                            placeholder="Enter current password"
                                            className="h-10 rounded-xl pl-9 pr-10"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowCurrent((v) => !v)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                            tabIndex={-1}
                                        >
                                            {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                    <InputError message={errors.current_password} />
                                </div>

                                {/* New Password */}
                                <div className="space-y-1.5">
                                    <Label htmlFor="password" className="text-xs font-semibold">New Password</Label>
                                    <div className="relative">
                                        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <Input
                                            id="password"
                                            ref={passwordInput}
                                            value={data.password}
                                            onChange={(e) => setData('password', e.target.value)}
                                            type={showNew ? 'text' : 'password'}
                                            autoComplete="new-password"
                                            placeholder="Create a strong password"
                                            className="h-10 rounded-xl pl-9 pr-10"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowNew((v) => !v)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                            tabIndex={-1}
                                        >
                                            {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                    {data.password.length > 0 && (
                                        <div className="pt-1">
                                            <div className="mb-1 flex items-center justify-between text-[11px]">
                                                <span className="text-muted-foreground">Password strength</span>
                                                <span className="font-semibold text-slate-700 dark:text-slate-200">{strengthMeta.label}</span>
                                            </div>
                                            <div className="grid grid-cols-4 gap-1.5">
                                                {[1, 2, 3, 4].map((step) => (
                                                    <div
                                                        key={step}
                                                        className={cn(
                                                            'h-1.5 rounded-full transition-colors',
                                                            step <= strengthScore ? strengthMeta.color : 'bg-slate-200 dark:bg-slate-800',
                                                        )}
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    <InputError message={errors.password} />
                                </div>

                                {/* Confirm Password */}
                                <div className="space-y-1.5">
                                    <Label htmlFor="password_confirmation" className="text-xs font-semibold">Confirm New Password</Label>
                                    <div className="relative">
                                        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <Input
                                            id="password_confirmation"
                                            value={data.password_confirmation}
                                            onChange={(e) => setData('password_confirmation', e.target.value)}
                                            type={showConfirm ? 'text' : 'password'}
                                            autoComplete="new-password"
                                            placeholder="Re-enter new password"
                                            className="h-10 rounded-xl pl-9 pr-10"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirm((v) => !v)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                            tabIndex={-1}
                                        >
                                            {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                    <InputError message={errors.password_confirmation} />
                                </div>
                            </div>
                        </div>

                        <div className="mt-6 flex items-center justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
                            <Button type="submit" disabled={processing} className="gap-2 rounded-xl px-5">
                                {processing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                                <span>{processing ? 'Updating...' : 'Save Password'}</span>
                            </Button>
                        </div>
                    </form>

                    {/* Bento Tile 2 (5 cols): Password Requirements & Security Tips */}
                    <div className="flex flex-col gap-5 lg:col-span-5">
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
                            <div className="mb-4 flex items-center gap-2.5">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                    <ShieldCheck className="h-4 w-4" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Security Checklist</h3>
                                    <p className="text-xs text-muted-foreground">Live validation for your new password</p>
                                </div>
                            </div>

                            <ul className="space-y-2.5 text-xs">
                                {checks.map((item) => (
                                    <li key={item.label} className="flex items-center gap-2.5">
                                        {item.passed ? (
                                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                                        ) : (
                                            <Circle className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-700" />
                                        )}
                                        <span className={item.passed ? 'font-medium text-slate-900 dark:text-white' : 'text-muted-foreground'}>
                                            {item.label}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="rounded-2xl border border-primary/20 bg-primary/[0.04] p-5 text-xs dark:bg-primary/10">
                            <p className="font-bold text-primary">Account Protection Tip</p>
                            <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">
                                Avoid reusing passwords from other systems. Always sign out when using shared office terminals to protect sensitive farmer and RSBSA records.
                            </p>
                        </div>
                    </div>
                </div>
            </SettingsLayout>
        </AppLayout>
    );
}
