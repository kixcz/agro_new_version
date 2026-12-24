import { Head, useForm } from '@inertiajs/react';
import {
    ArrowRight,
    Database,
    Eye,
    EyeOff,
    FileCheck2,
    LoaderCircle,
    Lock,
    Mail,
    Map,
    ShieldCheck,
} from 'lucide-react';
import { FormEventHandler, useState } from 'react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface LoginForm {
    email: string;
    password: string;
    remember: boolean;
    [key: string]: string | boolean;
}

interface LoginProps {
    status?: string;
    canResetPassword: boolean;
}

export default function Login({ status, canResetPassword }: LoginProps) {
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm<LoginForm>({
        email: '',
        password: '',
        remember: false,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <>
            <Head title="Sign in — AgroProfiler" />
            <div className="grid min-h-screen bg-[#f5f7f4] lg:grid-cols-[1.2fr_0.8fr]">
                {/* Left Column — Editorial Hero */}
                <div className="relative hidden overflow-hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:justify-between p-11 xl:p-14">
                    <img
                        src="/agri%20bg.png"
                        alt="Agricultural landscape"
                        className="absolute inset-0 h-full w-full scale-[1.02] object-cover object-center"
                    />

                    {/* Brand Palette Gradient Overlay */}
                    <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                            background:
                                'radial-gradient(circle at 14% 16%, rgba(216, 161, 44, 0.26) 0%, rgba(178, 218, 128, 0.12) 38%, rgba(0, 55, 37, 0) 72%)',
                        }}
                    />
                    <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                            background:
                                'linear-gradient(180deg, rgba(0, 55, 37, 0.72) 0%, rgba(0, 55, 37, 0.18) 38%, rgba(0, 55, 37, 0.86) 76%, rgba(0, 55, 37, 0.97) 100%)',
                        }}
                    />

                    {/* Top Official Agency Header */}
                    <div className="relative z-10 flex items-center gap-3.5">
                        <div className="flex items-center gap-2">
                            <img
                                src="/da%20logo.jpg"
                                alt="Department of Agriculture"
                                className="h-12 w-12 rounded-full border-2 border-white/85 bg-white object-contain p-0.5 shadow-md"
                            />
                            <img
                                src="/ocag%20logo.png"
                                alt="Office of the City Agriculturist"
                                className="h-12 w-12 rounded-full border-2 border-white/85 bg-white object-contain p-0.5 shadow-md"
                            />
                        </div>
                        <div className="border-l border-white/25 pl-3.5 text-white">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#b2da80]">
                                Republic of the Philippines
                            </p>
                            <p className="text-sm font-bold leading-snug text-white">
                                Department of Agriculture
                            </p>
                            <p className="text-xs text-white/80">
                                Office of the City Agriculturist — Digos City
                            </p>
                        </div>
                    </div>

                    {/* Bottom Editorial Content */}
                    <div className="relative z-10 max-w-xl text-white">
                        <div className="mb-4 flex items-center gap-2.5">
                            <span className="h-6 w-1 rounded-full bg-[#d8a12c]" />
                            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#b2da80]">
                                RSBSA-Aligned Agricultural Management
                            </span>
                        </div>
                        <h1 className="mb-3.5 text-4xl font-extrabold leading-[1.12] tracking-tight text-white xl:text-[44px]">
                            Farmer Profiling &amp; Field Operations Portal
                        </h1>
                        <p className="max-w-lg text-sm leading-relaxed text-white/85">
                            Manage verified farmer profiles, monitor commodity production across barangays, track program distributions, and generate official RSBSA documentation.
                        </p>

                        {/* 3-Column Feature Strip */}
                        <div className="mt-7 grid grid-cols-3 gap-3 border-t border-white/15 pt-5">
                            <div className="rounded-xl border border-white/15 bg-white/[0.07] p-3 backdrop-blur-md">
                                <Database className="mb-1.5 h-4 w-4 text-[#b2da80]" />
                                <p className="text-xs font-bold text-white">Farmer Registry</p>
                                <p className="mt-0.5 text-[11px] text-white/70">Centralized RSBSA records</p>
                            </div>
                            <div className="rounded-xl border border-white/15 bg-white/[0.07] p-3 backdrop-blur-md">
                                <Map className="mb-1.5 h-4 w-4 text-[#d8a12c]" />
                                <p className="text-xs font-bold text-white">GIS Mapping</p>
                                <p className="mt-0.5 text-[11px] text-white/70">Digos City barangay data</p>
                            </div>
                            <div className="rounded-xl border border-white/15 bg-white/[0.07] p-3 backdrop-blur-md">
                                <FileCheck2 className="mb-1.5 h-4 w-4 text-[#b2da80]" />
                                <p className="text-xs font-bold text-white">Official Reports</p>
                                <p className="mt-0.5 text-[11px] text-white/70">PDF &amp; DOCX exports</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column — Clean Sign-In Panel */}
                <div className="flex min-h-screen flex-col items-center justify-center px-5 py-10 sm:px-10">
                    <div className="w-full max-w-[420px]">
                        {/* Mobile/Tablet Agency Logos */}
                        <div className="mb-5 flex items-center justify-center gap-3 lg:hidden">
                            <img
                                src="/da%20logo.jpg"
                                alt="Department of Agriculture"
                                className="h-11 w-11 rounded-full border border-slate-200 bg-white object-contain p-0.5 shadow-xs"
                            />
                            <img
                                src="/ocag%20logo.png"
                                alt="Office of the City Agriculturist"
                                className="h-11 w-11 rounded-full border border-slate-200 bg-white object-contain p-0.5 shadow-xs"
                            />
                        </div>

                        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xl shadow-[#003725]/[0.06]">
                            <div
                                className="h-1.5 w-full"
                                style={{
                                    background: 'linear-gradient(90deg, #003725 0%, #82b03a 58%, #d8a12c 100%)',
                                }}
                            />

                            <div className="p-7 sm:p-9">
                                {/* Brand Lockup */}
                                <div className="mb-7 text-center">
                                    <div className="mb-4 inline-flex items-center gap-2.5">
                                        <img
                                            src="/agroprofiler_logo.png"
                                            alt="AgroProfiler"
                                            className="h-10 w-10 rounded-xl object-contain"
                                        />
                                        <span className="text-3xl font-extrabold tracking-tight">
                                            <span className="text-[#003725]">Agro</span>
                                            <span className="text-[#2e7d32]">Profiler</span>
                                        </span>
                                    </div>
                                    <h2 className="text-xl font-bold tracking-tight text-slate-900">
                                        Sign in to your account
                                    </h2>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Enter your assigned email address and password.
                                    </p>
                                </div>

                                {status && (
                                    <div className="mb-5 rounded-xl border border-[#82b03a]/40 bg-[#b2da80]/20 p-3 text-xs font-medium text-[#003725]">
                                        {status}
                                    </div>
                                )}

                                <form onSubmit={submit} className="space-y-4">
                                    {/* Email */}
                                    <div className="space-y-1.5">
                                        <Label htmlFor="email" className="text-xs font-semibold text-slate-700">
                                            Email address
                                        </Label>
                                        <div className="relative">
                                            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                            <Input
                                                id="email"
                                                type="email"
                                                required
                                                autoFocus
                                                tabIndex={1}
                                                autoComplete="email"
                                                value={data.email}
                                                onChange={(e) => setData('email', e.target.value)}
                                                placeholder="name@agroprofiler.gov.ph"
                                                className="h-11 rounded-xl border-slate-200 bg-slate-50/70 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus-visible:border-[#003725] focus-visible:bg-white focus-visible:ring-[#003725]/20"
                                            />
                                        </div>
                                        <InputError message={errors.email} />
                                    </div>

                                    {/* Password */}
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="password" className="text-xs font-semibold text-slate-700">
                                                Password
                                            </Label>
                                            {canResetPassword && (
                                                <TextLink
                                                    href={route('password.request')}
                                                    className="text-xs font-semibold text-[#003725] no-underline hover:text-[#82b03a] hover:underline"
                                                    tabIndex={5}
                                                >
                                                    Forgot password?
                                                </TextLink>
                                            )}
                                        </div>
                                        <div className="relative">
                                            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                            <Input
                                                id="password"
                                                type={showPassword ? 'text' : 'password'}
                                                required
                                                tabIndex={2}
                                                autoComplete="current-password"
                                                value={data.password}
                                                onChange={(e) => setData('password', e.target.value)}
                                                placeholder="Enter your password"
                                                className="h-11 rounded-xl border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus-visible:border-[#003725] focus-visible:bg-white focus-visible:ring-[#003725]/20"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors hover:text-slate-600 focus:outline-none"
                                                tabIndex={-1}
                                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                            >
                                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                            </button>
                                        </div>
                                        <InputError message={errors.password} />
                                    </div>

                                    {/* Remember Me */}
                                    <div className="flex items-center space-x-2 pt-0.5">
                                        <Checkbox
                                            id="remember"
                                            name="remember"
                                            checked={data.remember}
                                            onCheckedChange={(checked) => setData('remember', checked === true)}
                                            tabIndex={3}
                                            className="border-slate-300 data-[state=checked]:border-[#003725] data-[state=checked]:bg-[#003725]"
                                        />
                                        <Label htmlFor="remember" className="cursor-pointer text-xs font-medium text-slate-600">
                                            Keep me signed in
                                        </Label>
                                    </div>

                                    {/* Submit Button */}
                                    <Button
                                        type="submit"
                                        className="mt-2 h-11 w-full rounded-xl bg-[#003725] text-sm font-semibold text-white shadow-md shadow-[#003725]/20 transition-all hover:bg-[#004d34] hover:shadow-lg"
                                        tabIndex={4}
                                        disabled={processing}
                                    >
                                        {processing && (
                                            <LoaderCircle className="mr-2 h-4 w-4 animate-spin text-[#b2da80]" />
                                        )}
                                        <span>Sign in</span>
                                        {!processing && <ArrowRight className="ml-1.5 h-4 w-4" />}
                                    </Button>
                                </form>

                                {/* Security Footer inside Card */}
                                <div className="mt-6 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-4 text-[11px] text-slate-500">
                                    <ShieldCheck className="h-3.5 w-3.5 text-[#003725]" />
                                    <span>Authorized Personnel Only</span>
                                </div>
                            </div>
                        </div>

                        <p className="mt-5 text-center text-[11px] text-slate-500">
                            Republic of the Philippines • Digos City Office of the City Agriculturist
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
