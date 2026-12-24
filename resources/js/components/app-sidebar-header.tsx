import { Breadcrumbs } from '@/components/breadcrumbs';
import { ThemePicker } from '@/components/theme-picker';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { RealTimeNotifications } from '@/components/real-time-notifications';
import { OfficeCalendarModal } from '@/components/office-calendar-modal';
import { PwaHeaderControls } from '@/components/pwa-header-controls';
import { UserMenuContent } from '@/components/user-menu-content';
import GlobalSearchDialog from '@/components/global-search/global-search-dialog';
import { useInitials } from '@/hooks/use-initials';
import { type SharedData, getFullName } from '@/types';
import { usePage } from '@inertiajs/react';
import { Search, MessageSquare, ChevronDown, Calendar } from 'lucide-react';
import { useState, useEffect } from 'react';
import { type BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({ breadcrumbs = [] }: { breadcrumbs?: BreadcrumbItemType[] }) {
    const { auth } = usePage<SharedData>().props;
    const getInitials = useInitials();
    const fullName = getFullName(auth.user);
    const canViewOfficeCalendar = ['admin', 'super admin', 'technician'].includes(auth.user.role?.name ?? '');
    const [searchOpen, setSearchOpen] = useState(false);
    const [calendarModalOpen, setCalendarModalOpen] = useState(false);

    useEffect(() => {
        const handleShortcut = (event: KeyboardEvent) => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                setSearchOpen((prev) => !prev);
            }
        };

        window.addEventListener('keydown', handleShortcut);
        return () => window.removeEventListener('keydown', handleShortcut);
    }, []);

    return (
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-border/60 bg-background/95 px-4 backdrop-blur md:px-6">
            <div className="flex items-center gap-2">
                <SidebarTrigger className="-ml-1 md:hidden" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
            
            <div className="ml-auto flex items-center gap-3">
                {/* Global Search Trigger */}
                <button
                    type="button"
                    onClick={() => setSearchOpen(true)}
                    className="flex h-9 items-center gap-2.5 rounded-full border border-border/80 bg-muted/30 px-3 text-xs text-muted-foreground shadow-2xs transition-colors hover:border-primary/40 hover:bg-background hover:text-foreground md:w-64 md:justify-between"
                    aria-label="Open Global Search"
                >
                    <span className="flex items-center gap-2 truncate">
                        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <span className="hidden truncate md:inline">Search farmers, farms, reports...</span>
                    </span>
                    <kbd className="hidden shrink-0 rounded-md border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground md:inline">
                        Ctrl K
                    </kbd>
                </button>
                <GlobalSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />

                {/* PWA Connectivity, Sync, Update & Install Controls */}
                <PwaHeaderControls />

                {/* Action Icons Container */}
                <div className="flex items-center gap-1 rounded-xl border px-1.5 py-1">
                    {/* Quick-Access Office Activity Calendar Modal */}
                    {canViewOfficeCalendar && (
                        <>
                            <TooltipProvider delayDuration={0}>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <button
                                            type="button"
                                            onClick={() => setCalendarModalOpen(true)}
                                            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-muted"
                                            aria-label="Open Office Activity Calendar"
                                        >
                                            <Calendar className="h-4 w-4" />
                                        </button>
                                    </TooltipTrigger>
                                    <TooltipContent><p>Office Activity Calendar</p></TooltipContent>
                                </Tooltip>
                            </TooltipProvider>

                            <OfficeCalendarModal
                                open={calendarModalOpen}
                                onOpenChange={setCalendarModalOpen}
                            />
                        </>
                    )}

                    {/* Messages */}
                    <TooltipProvider delayDuration={0}>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <button
                                    type="button"
                                    className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-muted"
                                >
                                    <MessageSquare className="h-4 w-4" />
                                </button>
                            </TooltipTrigger>
                            <TooltipContent><p>Messages</p></TooltipContent>
                        </Tooltip>
                    </TooltipProvider>

                    {/* Notifications */}
                    <RealTimeNotifications compact />
                </div>

                {/* Theme Picker */}
                <ThemePicker />

                {/* User Profile Dropdown */}
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button
                            type="button"
                            className="flex items-center gap-2.5 rounded-xl border px-2.5 py-1.5 transition-colors hover:bg-muted"
                        >
                            <Avatar className="h-7 w-7 overflow-hidden rounded-full">
                                <AvatarImage src={auth.user.avatar} alt={fullName} />
                                <AvatarFallback className="rounded-full bg-primary/10 text-primary text-xs font-semibold">
                                    {getInitials(fullName)}
                                </AvatarFallback>
                            </Avatar>
                            <div className="hidden flex-col items-start md:flex">
                                <span className="text-xs font-semibold leading-tight">{fullName}</span>
                                <span className="text-[10px] leading-tight text-muted-foreground">{auth.user.email}</span>
                            </div>
                            <ChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground md:block" />
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-60" align="end">
                        <UserMenuContent user={auth.user} />
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>
    );
}
