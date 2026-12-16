import { Head, useForm } from '@inertiajs/react';
import {
    LoaderCircle,
    Upload,
    User,
    Mail,
    Phone,
    MapPin,
    Building2,
    Calendar,
    Lock,
    KeyRound,
    Mars,
    Venus,
    ArrowRight,
} from 'lucide-react';
import { FormEventHandler, useRef, useState } from 'react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface RegisterForm {
    first_name: string;
    middle_name: string;
    last_name: string;
    gender: string;
    dob: string;
    email: string;
    contact_number: string;
    street: string;
    barangay: string;
    municipality: string;
    province: string;
    postal_code: string;
    id_document: File | null;
    password: string;
    password_confirmation: string;
    [key: string]: string | File | null;
}

export default function Register() {
    const [idPreview, setIdPreview] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const { data, setData, post, processing, errors, reset } = useForm<RegisterForm>({
        first_name: '',
        middle_name: '',
        last_name: '',
        gender: '',
        dob: '',
        email: '',
        contact_number: '',
        street: '',
        barangay: '',
        municipality: '',
        province: '',
        postal_code: '',
        id_document: null,
        password: '',
        password_confirmation: '',
    });

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                alert('File size must be less than 5MB');
                return;
            }

            const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
            if (!validTypes.includes(file.type)) {
                alert('Only JPG, PNG, and PDF files are allowed');
                return;
            }

            setData('id_document', file);

            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onloadend = () => {
                    setIdPreview(reader.result as string);
                };
                reader.readAsDataURL(file);
            } else {
                setIdPreview(null);
            }
        }
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        const formData = new FormData();
        formData.append('first_name', data.first_name);
        formData.append('middle_name', data.middle_name);
        formData.append('last_name', data.last_name);
        formData.append('gender', data.gender);
        formData.append('dob', data.dob);
        formData.append('email', data.email);
        formData.append('contact_number', data.contact_number);
        formData.append('street', data.street);
        formData.append('barangay', data.barangay);
        formData.append('municipality', data.municipality);
        formData.append('province', data.province);
        formData.append('postal_code', data.postal_code);
        formData.append('password', data.password);
        formData.append('password_confirmation', data.password_confirmation);

        if (data.id_document) {
            formData.append('id_document', data.id_document);
        }

        post(route('register'), {
            onFinish: () => {
                reset('password', 'password_confirmation');
                setIdPreview(null);
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
            },
        });
    };

    const inputClassName =
        'h-10 rounded-lg border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-[#003725] focus-visible:ring-[#003725]/20';

    return (
        <>
            <Head title="Register" />
            <div className="grid min-h-screen bg-[#fdfdfb] lg:grid-cols-2">
                {/* Left Column - Agricultural Background with Brand Palette Gradient Overlay (Sticky) */}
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
                            Register to access farmer benefits, monitor crops, and coordinate agricultural services.
                        </p>
                    </div>
                </div>

                {/* Right Column - Registration Form */}
                <div className="flex flex-col items-center justify-center bg-[#fdfdfb] px-6 py-10 sm:px-10 lg:px-14">
                    <div className="w-full max-w-xl">
                        {/* Centered AgroProfiler Brand Lockup */}
                        <div className="mb-5 flex items-center justify-center gap-2.5">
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

                        {/* Heading */}
                        <div className="mb-7 text-center">
                            <h2 className="text-3xl font-extrabold tracking-tight text-[#003725]">
                                Create your account
                            </h2>
                            <p className="mt-1.5 text-sm text-slate-600">
                                Fill in your details to register for your AgroProfiler account.
                            </p>
                        </div>

                        <form onSubmit={submit} className="space-y-6">
                            {/* Personal Information */}
                            <div className="space-y-4">
                                <h3 className="border-b border-slate-200 pb-2 text-sm font-bold uppercase tracking-wider text-[#003725]">
                                    Personal Information
                                </h3>
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="first_name" className="text-xs font-semibold text-slate-700">
                                            First Name
                                        </Label>
                                        <div className="relative">
                                            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                            <Input
                                                id="first_name"
                                                type="text"
                                                required
                                                autoFocus
                                                tabIndex={1}
                                                autoComplete="given-name"
                                                value={data.first_name}
                                                onChange={(e) => setData('first_name', e.target.value)}
                                                disabled={processing}
                                                placeholder="First name"
                                                className={`pl-9 ${inputClassName}`}
                                            />
                                        </div>
                                        <InputError message={errors.first_name} />
                                    </div>

                                    <div className="grid gap-1.5">
                                        <Label htmlFor="middle_name" className="text-xs font-semibold text-slate-700">
                                            Middle Name
                                        </Label>
                                        <Input
                                            id="middle_name"
                                            type="text"
                                            tabIndex={2}
                                            autoComplete="additional-name"
                                            value={data.middle_name}
                                            onChange={(e) => setData('middle_name', e.target.value)}
                                            disabled={processing}
                                            placeholder="Middle name"
                                            className={inputClassName}
                                        />
                                        <InputError message={errors.middle_name} />
                                    </div>

                                    <div className="grid gap-1.5">
                                        <Label htmlFor="last_name" className="text-xs font-semibold text-slate-700">
                                            Last Name
                                        </Label>
                                        <div className="relative">
                                            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                            <Input
                                                id="last_name"
                                                type="text"
                                                required
                                                tabIndex={3}
                                                autoComplete="family-name"
                                                value={data.last_name}
                                                onChange={(e) => setData('last_name', e.target.value)}
                                                disabled={processing}
                                                placeholder="Last name"
                                                className={`pl-9 ${inputClassName}`}
                                            />
                                        </div>
                                        <InputError message={errors.last_name} />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="gender" className="text-xs font-semibold text-slate-700">
                                            Gender Assigned at Birth
                                        </Label>
                                        <Select
                                            value={data.gender}
                                            onValueChange={(value) => setData('gender', value)}
                                        >
                                            <SelectTrigger
                                                id="gender"
                                                tabIndex={4}
                                                className="relative h-10 rounded-lg border-slate-300 bg-white text-sm"
                                            >
                                                {data.gender === 'male' && (
                                                    <Mars className="absolute left-3 h-4 w-4 text-blue-500" />
                                                )}
                                                {data.gender === 'female' && (
                                                    <Venus className="absolute left-3 h-4 w-4 text-pink-500" />
                                                )}
                                                <SelectValue placeholder="Select gender" className={data.gender ? 'pl-7' : ''} />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="male">Male</SelectItem>
                                                <SelectItem value="female">Female</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <InputError message={errors.gender} />
                                    </div>

                                    <div className="grid gap-1.5">
                                        <Label htmlFor="dob" className="text-xs font-semibold text-slate-700">
                                            Date of Birth
                                        </Label>
                                        <div className="relative">
                                            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                            <Input
                                                id="dob"
                                                type="date"
                                                required
                                                tabIndex={5}
                                                value={data.dob}
                                                onChange={(e) => setData('dob', e.target.value)}
                                                disabled={processing}
                                                className={`pl-9 ${inputClassName}`}
                                            />
                                        </div>
                                        <InputError message={errors.dob} />
                                    </div>
                                </div>
                            </div>

                            {/* Contact Information */}
                            <div className="space-y-4">
                                <h3 className="border-b border-slate-200 pb-2 text-sm font-bold uppercase tracking-wider text-[#003725]">
                                    Contact Information
                                </h3>
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="email" className="text-xs font-semibold text-slate-700">
                                            Email Address
                                        </Label>
                                        <div className="relative">
                                            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                            <Input
                                                id="email"
                                                type="email"
                                                required
                                                tabIndex={6}
                                                autoComplete="email"
                                                value={data.email}
                                                onChange={(e) => setData('email', e.target.value)}
                                                disabled={processing}
                                                placeholder="you@example.com"
                                                className={`pl-9 ${inputClassName}`}
                                            />
                                        </div>
                                        <InputError message={errors.email} />
                                    </div>

                                    <div className="grid gap-1.5">
                                        <Label htmlFor="contact_number" className="text-xs font-semibold text-slate-700">
                                            Contact Number
                                        </Label>
                                        <div className="relative">
                                            <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                            <Input
                                                id="contact_number"
                                                type="tel"
                                                required
                                                tabIndex={7}
                                                autoComplete="tel"
                                                value={data.contact_number}
                                                onChange={(e) => setData('contact_number', e.target.value)}
                                                disabled={processing}
                                                placeholder="e.g., 09123456789"
                                                className={`pl-9 ${inputClassName}`}
                                            />
                                        </div>
                                        <InputError message={errors.contact_number} />
                                    </div>
                                </div>
                            </div>

                            {/* Address */}
                            <div className="space-y-4">
                                <h3 className="border-b border-slate-200 pb-2 text-sm font-bold uppercase tracking-wider text-[#003725]">
                                    Address
                                </h3>
                                <div className="grid gap-4">
                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        <div className="grid gap-1.5">
                                            <Label htmlFor="street" className="text-xs font-semibold text-slate-700">
                                                Street
                                            </Label>
                                            <div className="relative">
                                                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                                <Input
                                                    id="street"
                                                    type="text"
                                                    required
                                                    tabIndex={8}
                                                    autoComplete="street-address"
                                                    value={data.street}
                                                    onChange={(e) => setData('street', e.target.value)}
                                                    disabled={processing}
                                                    placeholder="Street address"
                                                    className={`pl-9 ${inputClassName}`}
                                                />
                                            </div>
                                            <InputError message={errors.street} />
                                        </div>

                                        <div className="grid gap-1.5">
                                            <Label htmlFor="barangay" className="text-xs font-semibold text-slate-700">
                                                Barangay
                                            </Label>
                                            <div className="relative">
                                                <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                                <Input
                                                    id="barangay"
                                                    type="text"
                                                    required
                                                    tabIndex={9}
                                                    value={data.barangay}
                                                    onChange={(e) => setData('barangay', e.target.value)}
                                                    disabled={processing}
                                                    placeholder="Barangay"
                                                    className={`pl-9 ${inputClassName}`}
                                                />
                                            </div>
                                            <InputError message={errors.barangay} />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                        <div className="grid gap-1.5">
                                            <Label htmlFor="municipality" className="text-xs font-semibold text-slate-700">
                                                Municipality
                                            </Label>
                                            <div className="relative">
                                                <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                                <Input
                                                    id="municipality"
                                                    type="text"
                                                    required
                                                    tabIndex={10}
                                                    value={data.municipality}
                                                    onChange={(e) => setData('municipality', e.target.value)}
                                                    disabled={processing}
                                                    placeholder="Municipality"
                                                    className={`pl-9 ${inputClassName}`}
                                                />
                                            </div>
                                            <InputError message={errors.municipality} />
                                        </div>

                                        <div className="grid gap-1.5">
                                            <Label htmlFor="province" className="text-xs font-semibold text-slate-700">
                                                Province
                                            </Label>
                                            <div className="relative">
                                                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                                <Input
                                                    id="province"
                                                    type="text"
                                                    required
                                                    tabIndex={11}
                                                    value={data.province}
                                                    onChange={(e) => setData('province', e.target.value)}
                                                    disabled={processing}
                                                    placeholder="Province"
                                                    className={`pl-9 ${inputClassName}`}
                                                />
                                            </div>
                                            <InputError message={errors.province} />
                                        </div>

                                        <div className="grid gap-1.5">
                                            <Label htmlFor="postal_code" className="text-xs font-semibold text-slate-700">
                                                Postal Code
                                            </Label>
                                            <div className="relative">
                                                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                                <Input
                                                    id="postal_code"
                                                    type="text"
                                                    required
                                                    tabIndex={12}
                                                    autoComplete="postal-code"
                                                    value={data.postal_code}
                                                    onChange={(e) => setData('postal_code', e.target.value)}
                                                    disabled={processing}
                                                    placeholder="Postal code"
                                                    className={`pl-9 ${inputClassName}`}
                                                />
                                            </div>
                                            <InputError message={errors.postal_code} />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Proof of Identity */}
                            <div className="space-y-4">
                                <h3 className="border-b border-slate-200 pb-2 text-sm font-bold uppercase tracking-wider text-[#003725]">
                                    Proof of Identity
                                </h3>
                                <div className="grid gap-1.5">
                                    <Label htmlFor="id_document" className="text-xs font-semibold text-slate-700">
                                        Upload One Valid ID
                                    </Label>
                                    <div
                                        className={`relative flex min-h-[140px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed transition-colors ${
                                            idPreview || data.id_document
                                                ? 'border-[#82b03a] bg-[#b2da80]/15'
                                                : 'border-slate-300 bg-white hover:border-[#82b03a]/70 hover:bg-slate-50/70'
                                        }`}
                                    >
                                        <input
                                            id="id_document"
                                            ref={fileInputRef}
                                            type="file"
                                            accept="image/*,.pdf"
                                            tabIndex={13}
                                            onChange={handleFileChange}
                                            disabled={processing}
                                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                                        />

                                        {idPreview ? (
                                            <div className="flex h-full w-full flex-col items-center justify-center p-4">
                                                <img
                                                    src={idPreview}
                                                    alt="ID Preview"
                                                    className="max-h-[110px] w-full rounded-lg border bg-white object-contain shadow-sm"
                                                />
                                                <p className="mt-2 text-xs text-slate-600">Click to change image</p>
                                            </div>
                                        ) : data.id_document && !idPreview ? (
                                            <div className="flex flex-col items-center justify-center p-4 text-center">
                                                <Upload className="mb-2 h-6 w-6 text-[#003725]" />
                                                <p className="text-sm font-semibold text-slate-800">PDF File Selected</p>
                                                <p className="max-w-xs break-all text-xs text-slate-500">{data.id_document.name}</p>
                                                <p className="mt-1 text-xs text-slate-500">Click to change file</p>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center justify-center p-4 text-center">
                                                <Upload className="mb-2 h-6 w-6 text-slate-400" />
                                                <p className="text-sm font-semibold text-slate-700">
                                                    Drag &amp; drop file or click to browse
                                                </p>
                                                <p className="mt-1 text-xs text-slate-500">JPG, PNG, PDF • Max 5MB</p>
                                            </div>
                                        )}
                                    </div>
                                    <InputError message={errors.id_document} />
                                </div>
                            </div>

                            {/* Account Security */}
                            <div className="space-y-4">
                                <h3 className="border-b border-slate-200 pb-2 text-sm font-bold uppercase tracking-wider text-[#003725]">
                                    Account Security
                                </h3>
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="password" className="text-xs font-semibold text-slate-700">
                                            Password
                                        </Label>
                                        <div className="relative">
                                            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                            <Input
                                                id="password"
                                                type="password"
                                                required
                                                tabIndex={14}
                                                autoComplete="new-password"
                                                value={data.password}
                                                onChange={(e) => setData('password', e.target.value)}
                                                disabled={processing}
                                                placeholder="Enter your password"
                                                className={`pl-9 ${inputClassName}`}
                                            />
                                        </div>
                                        <InputError message={errors.password} />
                                    </div>

                                    <div className="grid gap-1.5">
                                        <Label htmlFor="password_confirmation" className="text-xs font-semibold text-slate-700">
                                            Confirm Password
                                        </Label>
                                        <div className="relative">
                                            <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                            <Input
                                                id="password_confirmation"
                                                type="password"
                                                required
                                                tabIndex={15}
                                                autoComplete="new-password"
                                                value={data.password_confirmation}
                                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                                disabled={processing}
                                                placeholder="Confirm your password"
                                                className={`pl-9 ${inputClassName}`}
                                            />
                                        </div>
                                        <InputError message={errors.password_confirmation} />
                                    </div>
                                </div>
                            </div>

                            <Button
                                type="submit"
                                className="h-11 w-full rounded-lg bg-[#003725] text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#004d34]"
                                tabIndex={16}
                                disabled={processing}
                            >
                                {processing && <LoaderCircle className="mr-2 h-4 w-4 animate-spin text-[#b2da80]" />}
                                <span>Create account</span>
                                {!processing && <ArrowRight className="ml-1.5 h-4 w-4" />}
                            </Button>
                        </form>

                        {/* Log In Link */}
                        <div className="mt-6 text-center text-sm text-slate-600">
                            Already have an account?{' '}
                            <TextLink
                                href={route('login')}
                                tabIndex={17}
                                className="font-semibold text-[#003725] no-underline hover:text-[#82b03a] hover:underline"
                            >
                                Log in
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
