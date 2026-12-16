import { Head, useForm } from '@inertiajs/react';
import {
    LoaderCircle,
    Mail,
    Lock,
    Eye,
    EyeOff,
    User,
    Sprout,
    ArrowRight,
    ChevronRight,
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
    const [showFarmerJoin, setShowFarmerJoin] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm<LoginForm>({
        email: '',
        password: '',
        remember: false,
    });

    const { data: farmerData, setData: setFarmerData, processing: farmerProcessing, errors: farmerErrors } = useForm({
        lfid: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    const handleFarmerJoin: FormEventHandler = (e) => {
        e.preventDefault();
        if (farmerData.lfid.trim()) {
            sessionStorage.setItem('pending_lfid', farmerData.lfid);
            window.location.href = route('farmer.login');
        }
    };

    return (
        <>
            <Head title="Log in" />
            <div className="grid min-h-screen bg-[#fdfdfb] lg:grid-cols-2">
                {/* Left Column - Agricultural Background with Brand Palette Gradient Overlay */}
                <div className="relative hidden overflow-hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:justify-end">
                    {/* Base Agricultural Landscape Photo */}
                    <img
                        src="/agri%20bg.png"
                        alt="Agricultural landscape with rice fields and mountains"
                        className="absolute inset-0 h-full w-full object-cover object-center"
                    />

                    {/* Warm Sunrise Glow Accent (Laranja Sol #d8a12c -> Verde Sereno #b2da80) */}
                    <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                            background:
                                'radial-gradient(circle at 18% 22%, rgba(216, 161, 44, 0.28) 0%, rgba(178, 218, 128, 0.14) 38%, rgba(0, 55, 37, 0) 70%)',
                        }}
                    />

                    {/* Bottom & Edge Gradient Overlay (Verde Orvalho #003725 -> Verde Grama #82b03a) */}
                    <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                            background:
                                'linear-gradient(180deg, rgba(0, 55, 37, 0.08) 0%, rgba(130, 176, 58, 0.12) 45%, rgba(0, 55, 37, 0.78) 78%, rgba(0, 55, 37, 0.94) 100%)',
                        }}
                    />

                    {/* Bottom-Left Editorial Branding */}
                    <div className="relative z-10 max-w-xl p-10 xl:p-14 text-white">
                        <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#b2da80]">
                            Department of Agriculture
                        </p>
                        <h1 className="mb-3 text-4xl font-extrabold tracking-tight text-white xl:text-5xl">
                            Farmer Profiling
                        </h1>
                        <p className="max-w-md text-base leading-relaxed text-white/90">
                            Manage farmer profiles, monitor crops, and coordinate agricultural services.
                        </p>
                    </div>
                </div>

                {/* Right Column - Clean Centered Login Form */}
                <div className="flex min-h-screen flex-col items-center justify-center bg-[#fdfdfb] px-6 py-10 sm:px-10 lg:px-16">
                    <div className="w-full max-w-[400px]">
                        {/* Centered AgroProfiler Brand Lockup */}
                        <div className="mb-6 flex items-center justify-center gap-2.5">
                            <img
                                src="/agroprofiler_logo.png"
                                alt="AgroProfiler"
                                className="h-9 w-9 rounded-lg object-contain"
                            />
                            <span className="text-3xl font-extrabold tracking-tight">
                                <span className="text-[#003725]">Agro</span>
                                <span className="text-[#2e7d32]">Profiler</span>
                            </span>
                        </div>

                        {/* Welcome Heading */}
                        <div className="mb-7 text-center">
                            <h2 className="text-3xl font-extrabold tracking-tight text-[#003725]">
                                Welcome back
                            </h2>
                            <p className="mt-1.5 text-sm text-slate-600">
                                Log in to your AgroProfiler account.
                            </p>
                        </div>

                        {status && (
                            <div className="mb-5 rounded-xl border border-[#82b03a]/40 bg-[#b2da80]/20 p-3.5 text-sm text-[#003725]">
                                {status}
                            </div>
                        )}

                        <form onSubmit={submit} className="space-y-4">
                            {/* Email Field */}
                            <div className="space-y-1.5">
                                <Label htmlFor="email" className="text-sm font-semibold text-slate-800">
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
                                        placeholder="you@example.com"
                                        className="h-11 rounded-lg border-slate-300 bg-white pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-[#003725] focus-visible:ring-[#003725]/20"
                                    />
                                </div>
                                <InputError message={errors.email} />
                            </div>

                            {/* Password Field */}
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="password" className="text-sm font-semibold text-slate-800">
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
                                        className="h-11 rounded-lg border-slate-300 bg-white pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-[#003725] focus-visible:ring-[#003725]/20"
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
                                <Label htmlFor="remember" className="cursor-pointer text-sm font-normal text-slate-600">
                                    Remember me
                                </Label>
                            </div>

                            {/* Primary Log In Button */}
                            <Button
                                type="submit"
                                className="mt-2 h-11 w-full rounded-lg bg-[#003725] text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#004d34]"
                                tabIndex={4}
                                disabled={processing}
                            >
                                {processing ? (
                                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin text-[#b2da80]" />
                                ) : null}
                                <span>Log in</span>
                                {!processing && <ArrowRight className="ml-1.5 h-4 w-4" />}
                            </Button>
                        </form>

                        {/* Join as a Farmer Card Button / Expandable LFID Form */}
                        <div className="mt-4">
                            {!showFarmerJoin ? (
                                <button
                                    type="button"
                                    onClick={() => setShowFarmerJoin(true)}
                                    className="flex h-12 w-full items-center justify-between rounded-lg bg-[#b2da80]/30 px-4 text-sm font-semibold text-[#003725] transition-colors hover:bg-[#b2da80]/45"
                                >
                                    <span className="flex items-center gap-2.5">
                                        <Sprout className="h-5 w-5 text-[#2e7d32]" />
                                        <span>Join as a farmer</span>
                                    </span>
                                    <ChevronRight className="h-4 w-4 text-[#003725]/70" />
                                </button>
                            ) : (
                                <div className="space-y-3 rounded-xl border border-[#82b03a]/35 bg-[#b2da80]/15 p-4">
                                    <div className="text-center text-sm font-semibold text-[#003725]">
                                        Enter your Local Farmer ID (LFID)
                                    </div>
                                    <form onSubmit={handleFarmerJoin} className="space-y-3">
                                        <div className="relative">
                                            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                            <Input
                                                id="farmer-lfid"
                                                type="text"
                                                value={farmerData.lfid}
                                                className="h-10 rounded-lg border-slate-300 bg-white pl-10 text-sm"
                                                autoComplete="lfid"
                                                placeholder="Enter your LFID"
                                                autoFocus
                                                onChange={(e) => setFarmerData('lfid', e.target.value)}
                                            />
                                        </div>
                                        <InputError message={farmerErrors.lfid} />
                                        <div className="flex gap-2">
                                            <Button
                                                type="submit"
                                                className="h-9 flex-1 rounded-lg bg-[#003725] text-xs font-semibold text-white hover:bg-[#004d34]"
                                                disabled={farmerProcessing}
                                                size="sm"
                                            >
                                                {farmerProcessing && (
                                                    <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin text-[#b2da80]" />
                                                )}
                                                Continue
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="h-9 flex-1 rounded-lg border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                                onClick={() => {
                                                    setShowFarmerJoin(false);
                                                    setFarmerData('lfid', '');
                                                }}
                                                size="sm"
                                            >
                                                Cancel
                                            </Button>
                                        </div>
                                    </form>
                                </div>
                            )}
                        </div>

                        {/* Sign Up Link */}
                        <div className="mt-6 text-center text-sm text-slate-600">
                            Need an account?{' '}
                            <TextLink
                                href={route('register')}
                                tabIndex={6}
                                className="font-semibold text-[#003725] no-underline hover:text-[#82b03a] hover:underline"
                            >
                                Sign up
                            </TextLink>
                        </div>

                        {/* Republic of the Philippines Footer Divider */}
                        <div className="mt-8 flex items-center gap-3">
                            <div className="h-px flex-1 bg-slate-200" />
                            <span className="text-xs font-medium text-slate-500">
                                Republic of the Philippines
                            </span>
                            <div className="h-px flex-1 bg-slate-200" />
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
