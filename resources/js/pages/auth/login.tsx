import { Head, useForm } from '@inertiajs/react';
import {
    LoaderCircle,
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    ShieldCheck,
    MapPin,
    Sprout,
    Wifi,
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
            <Head title="Log in — AgroProfiler" />
            <div className="grid min-h-screen bg-[#f6f8f5] lg:grid-cols-[1.15fr_0.85fr]">
                {/* Left Column — Editorial Agricultural Hero */}
                <div className="relative hidden overflow-hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:justify-between p-10 xl:p-12">
                    {/* Base Agricultural Landscape Photo */}
                    <img
                        src="/agri%20bg.png"
                        alt="Agricultural landscape with rice fields and mountains"
                        className="absolute inset-0 h-full w-full scale-[1.02] object-cover object-center"
                    />

                    {/* Warm Sunrise Accent Glow (#d8a12c -> #b2da80) */}
                    <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                            background:
                                'radial-gradient(circle at 16% 18%, rgba(216, 161, 44, 0.30) 0%, rgba(178, 218, 128, 0.14) 38%, rgba(0, 55, 37, 0) 70%)',
                        }}
                    />

                    {/* Deep Botanical Gradient Overlay (#003725 -> #82b03a) */}
                    <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                            background:
                                'linear-gradient(180deg, rgba(0, 55, 37, 0.58) 0%, rgba(0, 55, 37, 0.14) 36%, rgba(130, 176, 58, 0.14) 55%, rgba(0, 55, 37, 0.84) 80%, rgba(0, 55, 37, 0.96) 100%)',
                        }}
                    />

                    {/* Top Agency Header Pill */}
                    <div className="relative z-10 flex items-center gap-3.5">
                        <div className="flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3.5 py-2 backdrop-blur-md shadow-lg">
                            <img
                                src="/da%20logo.jpg"
                                alt="Department of Agriculture"
                                className="h-10 w-10 rounded-full border border-white/80 bg-white object-contain p-0.5"
                            />
                            <img
                                src="/ocag%20logo.png"
                                alt="Office of the City Agriculturist"
                                className="h-10 w-10 rounded-full border border-white/80 bg-white object-contain p-0.5"
                            />
                            <div className="pl-1 pr-2 text-white">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#b2da80]">
                                    Republic of the Philippines
                                </p>
                                <p className="text-xs font-bold leading-tight text-white">
                                    Department of Agriculture • Office of the City Agriculturist
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Editorial Branding + Feature Chips */}
                    <div className="relative z-10 max-w-xl text-white">
                        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#b2da80]/40 bg-[#003725]/60 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#b2da80] backdrop-blur-sm">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>RSBSA-Aligned Agricultural Information System</span>
                        </div>
                        <h1 className="mb-3 text-4xl font-extrabold leading-[1.12] tracking-tight text-white xl:text-5xl">
                            Farmer Profiling &amp; Geospatial Insights
                        </h1>
                        <p className="max-w-lg text-sm leading-relaxed text-white/85 xl:text-base">
                            Centralize farmer registries, track commodities across Digos City barangays, monitor crop health, and generate official RSBSA reports.
                        </p>

                        <div className="mt-6 flex flex-wrap gap-2.5">
                            <div className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md">
                                <Sprout className="h-3.5 w-3.5 text-[#b2da80]" />
                                <span>RSBSA Registry</span>
                            </div>
                            <div className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md">
                                <MapPin className="h-3.5 w-3.5 text-[#d8a12c]" />
                                <span>Digos City GIS Maps</span>
                            </div>
                            <div className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md">
                                <Wifi className="h-3.5 w-3.5 text-[#b2da80]" />
                                <span>Offline-Ready PWA</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column — Elevated Login Card */}
                <div className="flex min-h-screen flex-col items-center justify-center px-5 py-10 sm:px-10">
                    <div className="w-full max-w-[430px]">
                        {/* Mobile / Tablet Agency Logos */}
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

                        {/* Elevated Card */}
                        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl shadow-[#003725]/[0.06]">
                            {/* Brand Palette Top Accent Bar */}
                            <div
                                className="h-1.5 w-full"
                                style={{
                                    background: 'linear-gradient(90deg, #003725 0%, #82b03a 60%, #d8a12c 100%)',
                                }}
                            />

                            <div className="p-7 sm:p-9">
                                {/* Brand Lockup */}
                                <div className="mb-6 flex flex-col items-center text-center">
                                    <div className="mb-3 flex items-center gap-2.5">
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
                                        Welcome back
                                    </h2>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Sign in with your authorized credentials to continue.
                                    </p>
                                </div>

                                {status && (
                                    <div className="mb-5 rounded-xl border border-[#82b03a]/40 bg-[#b2da80]/20 p-3 text-xs font-medium text-[#003725]">
                                        {status}
                                    </div>
                                )}

                                <form onSubmit={submit} className="space-y-4">
                                    {/* Email Field */}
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
                                                className="h-11 rounded-xl border-slate-200 bg-slate-50/60 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus-visible:border-[#003725] focus-visible:bg-white focus-visible:ring-[#003725]/20"
                                            />
                                        </div>
                                        <InputError message={errors.email} />
                                    </div>

                                    {/* Password Field */}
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
                                                className="h-11 rounded-xl border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus-visible:border-[#003725] focus-visible:bg-white focus-visible:ring-[#003725]/20"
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

                                    {/* Primary Log In Button */}
                                    <Button
                                        type="submit"
                                        className="mt-2 h-11 w-full rounded-xl bg-[#003725] text-sm font-semibold text-white shadow-md shadow-[#003725]/20 transition-all hover:bg-[#004d34] hover:shadow-lg"
                                        tabIndex={4}
                                        disabled={processing}
                                    >
                                        {processing ? (
                                            <LoaderCircle className="mr-2 h-4 w-4 animate-spin text-[#b2da80]" />
                                        ) : null}
                                        <span>Sign in</span>
                                        {!processing && <ArrowRight className="ml-1.5 h-4 w-4" />}
                                    </Button>
                                </form>
                            </div>
                        </div>

                        {/* Official Footer Note */}
                        <div className="mt-6 text-center">
                            <div className="flex items-center justify-center gap-3">
                                <div className="h-px flex-1 bg-slate-200" />
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                    Authorized Personnel Only
                                </span>
                                <div className="h-px flex-1 bg-slate-200" />
                            </div>
                            <p className="mt-2 text-[11px] text-slate-500">
                                Digos City Office of the City Agriculturist • Republic of the Philippines
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
