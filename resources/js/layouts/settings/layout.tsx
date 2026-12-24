import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { KeyRound, Settings, User } from 'lucide-react';

const settingsTabs = [
    {
        title: 'Profile',
        description: 'Identity, avatar & contact details',
        url: '/settings/profile',
        icon: User,
    },
    {
        title: 'Password',
        description: 'Security & credentials',
        url: '/settings/password',
        icon: KeyRound,
    },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/settings/profile';

    return (
        <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
            {/* Top Settings Header + Segmented Tab Bar */}
            <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-card">
                <div className="flex items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Settings className="h-5 w-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                            Account Settings
                        </h1>
                        <p className="text-xs text-muted-foreground">
                            Manage your profile information, avatar, and password security.
                        </p>
                    </div>
                </div>

                {/* Clean 2-Tab Segmented Switcher (Profile | Password) */}
                <nav className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/70 p-1 dark:border-slate-800 dark:bg-slate-900/60">
                    {settingsTabs.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = currentPath === tab.url;
                        return (
                            <Link
                                key={tab.url}
                                href={tab.url}
                                prefetch
                                className={cn(
                                    'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all sm:text-sm',
                                    isActive
                                        ? 'bg-primary text-primary-foreground shadow-xs'
                                        : 'text-slate-600 hover:bg-white/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
                                )}
                            >
                                <Icon className="h-4 w-4" />
                                <span>{tab.title}</span>
                            </Link>
                        );
                    })}
                </nav>
            </div>

            {/* Full-Width Bento Content Container */}
            <div>{children}</div>
        </div>
    );
}
