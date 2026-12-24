import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';

interface AlternatingBrandLogoProps {
    className?: string;
    intervalMs?: number;
}

const LOGOS = [
    { src: '/da%20logo.jpg', alt: 'Department of Agriculture Logo' },
    { src: '/ocag%20logo.png', alt: 'Office of the City Agriculturist Logo' },
];

export function AlternatingBrandLogo({ className, intervalMs = 3000 }: AlternatingBrandLogoProps) {
    const [activeIndex, setActiveIndex] = useState(0);

    useEffect(() => {
        const timer = window.setInterval(() => {
            setActiveIndex((prev) => (prev + 1) % LOGOS.length);
        }, intervalMs);

        return () => window.clearInterval(timer);
    }, [intervalMs]);

    return (
        <span className={cn('relative inline-flex shrink-0 overflow-hidden rounded-lg bg-white', className)}>
            {LOGOS.map((logo, index) => (
                <img
                    key={logo.src}
                    src={logo.src}
                    alt={logo.alt}
                    className={cn(
                        'absolute inset-0 h-full w-full object-contain p-0.5 transition-opacity duration-200',
                        activeIndex === index ? 'opacity-100' : 'opacity-0',
                    )}
                />
            ))}
        </span>
    );
}
