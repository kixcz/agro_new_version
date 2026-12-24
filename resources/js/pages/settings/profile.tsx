import { type BreadcrumbItem, type SharedData, getFullName } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { FormEventHandler, useRef, useState } from 'react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import DeleteUser from '@/components/delete-user';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import {
    ArrowRight,
    BadgeCheck,
    Camera,
    CheckCircle2,
    KeyRound,
    LoaderCircle,
    Mail,
    Save,
    ShieldCheck,
    Trash2,
    User,
} from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Profile settings',
        href: '/settings/profile',
    },
];

export default function Profile({ mustVerifyEmail, status }: { mustVerifyEmail: boolean; status?: string }) {
    const { auth, errors } = usePage<SharedData & { errors: Record<string, string> }>().props;
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [firstName, setFirstName] = useState(auth.user.first_name || '');
    const [middleName, setMiddleName] = useState(auth.user.middle_name || '');
    const [lastName, setLastName] = useState(auth.user.last_name || '');
    const [email, setEmail] = useState(auth.user.email || '');
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [removeAvatar, setRemoveAvatar] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [processing, setProcessing] = useState(false);
    const [savedBanner, setSavedBanner] = useState(false);

    const displayedAvatar = removeAvatar ? undefined : (previewUrl || auth.user.avatar || undefined);
    const initials = `${(firstName || auth.user.first_name || 'U')[0]}${(lastName || auth.user.last_name || '')[0] || ''}`.toUpperCase();
    const roleName = (auth.user as any)?.role?.name || 'User';

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 10 * 1024 * 1024) {
            alert('Please choose an image smaller than 10MB.');
            return;
        }

        const img = new Image();
        const objUrl = URL.createObjectURL(file);
        img.onload = () => {
            URL.revokeObjectURL(objUrl);
            const maxDim = 512;
            let { width, height } = img;
            if (width > maxDim || height > maxDim) {
                const scale = Math.min(maxDim / width, maxDim / height);
                width = Math.round(width * scale);
                height = Math.round(height * scale);
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            canvas.getContext('2d')?.drawImage(img, 0, 0, width, height);
            canvas.toBlob(
                (blob) => {
                    const finalFile = blob
                        ? new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' })
                        : file;
                    setAvatarFile(finalFile);
                    setRemoveAvatar(false);
                    setPreviewUrl(URL.createObjectURL(finalFile));
                },
                'image/jpeg',
                0.88,
            );
        };
        img.onerror = () => {
            URL.revokeObjectURL(objUrl);
            setAvatarFile(file);
            setRemoveAvatar(false);
            setPreviewUrl(URL.createObjectURL(file));
        };
        img.src = objUrl;
    };

    const handleRemoveImage = () => {
        setAvatarFile(null);
        setPreviewUrl(null);
        setRemoveAvatar(true);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        setProcessing(true);
        setSavedBanner(false);

        const payload: Record<string, any> = {
            _method: 'patch',
            first_name: firstName,
            middle_name: middleName,
            last_name: lastName,
            email,
            remove_avatar: removeAvatar ? 1 : 0,
        };
        if (avatarFile) payload.avatar = avatarFile;

        router.post(route('profile.update'), payload, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setAvatarFile(null);
                setPreviewUrl(null);
                setRemoveAvatar(false);
                setSavedBanner(true);
                if (fileInputRef.current) fileInputRef.current.value = '';
                setTimeout(() => setSavedBanner(false), 3500);
            },
            onFinish: () => setProcessing(false),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Profile settings" />

            <SettingsLayout>
                {/* 12-Column Bento Box Grid */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    {/* Bento Tile 1 (4 cols): Identity & Avatar Card */}
                    <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-card">
                        <div className="h-24 w-full bg-gradient-to-br from-primary via-primary/85 to-emerald-600/80" />
                        <div className="flex flex-1 flex-col items-center px-6 pb-6 text-center">
                            <div className="relative -mt-12 mb-3">
                                <Avatar className="h-24 w-24 border-4 border-white shadow-md dark:border-card">
                                    <AvatarImage src={displayedAvatar} alt={getFullName(auth.user)} className="object-cover" />
                                    <AvatarFallback className="bg-primary/10 text-2xl font-bold text-primary">
                                        {initials}
                                    </AvatarFallback>
                                </Avatar>
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={processing}
                                    title="Change profile photo"
                                    className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-primary text-primary-foreground shadow-sm transition-transform hover:scale-105 dark:border-card"
                                >
                                    <Camera className="h-3.5 w-3.5" />
                                </button>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/jpg,image/webp,image/gif"
                                    onChange={handleFileChange}
                                    className="hidden"
                                    disabled={processing}
                                />
                            </div>

                            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                                {getFullName(auth.user)}
                            </h2>
                            <p className="mt-0.5 text-xs text-muted-foreground">{auth.user.email}</p>

                            <Badge variant="secondary" className="mt-2.5 gap-1.5 text-xs capitalize">
                                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                                {roleName.replace('_', ' ')}
                            </Badge>

                            <div className="mt-5 flex w-full flex-col gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={processing}
                                    className="w-full gap-1.5 rounded-xl text-xs"
                                >
                                    <Camera className="h-3.5 w-3.5" />
                                    {displayedAvatar ? 'Change Avatar' : 'Upload Avatar'}
                                </Button>
                                {displayedAvatar && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={handleRemoveImage}
                                        disabled={processing}
                                        className="w-full gap-1.5 rounded-xl text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        Remove Avatar
                                    </Button>
                                )}
                                <p className="text-[11px] text-muted-foreground">
                                    JPG, PNG, or WebP. Automatically resized on upload.
                                </p>
                                {errors?.avatar && <InputError message={errors.avatar} />}
                            </div>
                        </div>
                    </div>

                    {/* Bento Tile 2 (8 cols): Personal Information Form */}
                    <form
                        onSubmit={submit}
                        className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-8 dark:border-slate-800 dark:bg-card"
                    >
                        <div>
                            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
                                <div className="flex items-center gap-2.5">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                        <User className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Personal Information</h3>
                                        <p className="text-xs text-muted-foreground">
                                            Edit your display name, email address, and save your avatar changes.
                                        </p>
                                    </div>
                                </div>
                                {(savedBanner || status === 'profile-updated') && (
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                        Saved successfully
                                    </span>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="first_name" className="text-xs font-semibold">First Name</Label>
                                    <Input
                                        id="first_name"
                                        value={firstName}
                                        onChange={(e) => setFirstName(e.target.value)}
                                        required
                                        autoComplete="given-name"
                                        className="h-10 rounded-xl"
                                    />
                                    <InputError message={errors?.first_name} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="middle_name" className="text-xs font-semibold">Middle Name</Label>
                                    <Input
                                        id="middle_name"
                                        value={middleName}
                                        onChange={(e) => setMiddleName(e.target.value)}
                                        autoComplete="additional-name"
                                        placeholder="Optional"
                                        className="h-10 rounded-xl"
                                    />
                                    <InputError message={errors?.middle_name} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="last_name" className="text-xs font-semibold">Last Name</Label>
                                    <Input
                                        id="last_name"
                                        value={lastName}
                                        onChange={(e) => setLastName(e.target.value)}
                                        required
                                        autoComplete="family-name"
                                        className="h-10 rounded-xl"
                                    />
                                    <InputError message={errors?.last_name} />
                                </div>
                            </div>

                            <div className="mt-4 space-y-1.5">
                                <Label htmlFor="email" className="text-xs font-semibold">Email Address</Label>
                                <div className="relative">
                                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        id="email"
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                        autoComplete="username"
                                        className="h-10 rounded-xl pl-9"
                                    />
                                </div>
                                <InputError message={errors?.email} />
                            </div>

                            {mustVerifyEmail && auth.user.email_verified_at === null && (
                                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                                    Your email address is unverified.{' '}
                                    <Link
                                        href={route('verification.send')}
                                        method="post"
                                        as="button"
                                        className="font-semibold underline underline-offset-2"
                                    >
                                        Click here to resend the verification email.
                                    </Link>
                                    {status === 'verification-link-sent' && (
                                        <p className="mt-1 font-semibold text-emerald-700">
                                            A new verification link has been sent to your email address.
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="mt-6 flex items-center justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
                            <Button type="submit" disabled={processing} className="gap-2 rounded-xl px-5">
                                {processing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                                <span>{processing ? 'Saving...' : 'Save Changes'}</span>
                            </Button>
                        </div>
                    </form>

                    {/* Bento Tile 3 (5 cols): Account Status & Security Shortcut */}
                    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-5 dark:border-slate-800 dark:bg-card">
                        <div>
                            <div className="mb-4 flex items-center gap-2.5">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                    <BadgeCheck className="h-4 w-4" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Account Status</h3>
                                    <p className="text-xs text-muted-foreground">Access role &amp; credential health</p>
                                </div>
                            </div>

                            <div className="space-y-2.5 text-xs">
                                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-900/50">
                                    <span className="text-muted-foreground">Assigned Role</span>
                                    <span className="font-bold capitalize text-slate-900 dark:text-white">
                                        {roleName.replace('_', ' ')}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-900/50">
                                    <span className="text-muted-foreground">Email Verification</span>
                                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                                        {auth.user.email_verified_at ? 'Verified' : 'Pending'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <Link
                            href="/settings/password"
                            className="mt-4 inline-flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs font-semibold text-slate-800 transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-200"
                        >
                            <span className="inline-flex items-center gap-2">
                                <KeyRound className="h-4 w-4 text-primary" />
                                Update Account Password
                            </span>
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>

                    {/* Bento Tile 4 (7 cols): Danger Zone */}
                    <div className="rounded-2xl border border-rose-200/70 bg-white p-6 shadow-xs lg:col-span-7 dark:border-rose-950/60 dark:bg-card">
                        <DeleteUser />
                    </div>
                </div>
            </SettingsLayout>
        </AppLayout>
    );
}
