import { AlertCircle, FileSpreadsheet, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const INITIAL_ROW_LIMIT = 250;

export default function ExcelViewer({ url }: { url: string }) {
    const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
    const [activeSheet, setActiveSheet] = useState('');
    const [rowLimit, setRowLimit] = useState(INITIAL_ROW_LIMIT);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);

        fetch(url, { credentials: 'same-origin' })
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status} — unable to load spreadsheet.`);
                return res.arrayBuffer();
            })
            .then((buffer) => {
                if (cancelled) return;
                const wb = XLSX.read(buffer, { type: 'array', cellDates: true });
                setWorkbook(wb);
                setActiveSheet(wb.SheetNames[0] || '');
                setRowLimit(INITIAL_ROW_LIMIT);
            })
            .catch((err) => {
                if (!cancelled) setError(err?.message || 'Unable to parse spreadsheet.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [url]);

    const rows = useMemo(() => {
        if (!workbook || !activeSheet) return [];
        const sheet = workbook.Sheets[activeSheet];
        if (!sheet) return [];
        return XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as unknown[][];
    }, [workbook, activeSheet]);

    if (loading) {
        return (
            <div className="flex h-full items-center justify-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                Loading spreadsheet...
            </div>
        );
    }

    if (error || !workbook) {
        return (
            <div className="flex h-full items-center justify-center p-6">
                <div className="flex max-w-md flex-col items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center text-xs text-destructive">
                    <AlertCircle className="h-6 w-6" />
                    <p className="font-semibold">Unable to preview spreadsheet</p>
                    <p className="text-muted-foreground">{error || 'Workbook could not be read.'}</p>
                </div>
            </div>
        );
    }

    const visibleRows = rows.slice(0, rowLimit);
    const hasMore = rows.length > rowLimit;

    return (
        <div className="flex h-full flex-col bg-background">
            {/* Sheet Tabs & Stats */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-muted/25 px-4 py-2">
                <div className="flex flex-wrap items-center gap-1.5">
                    {workbook.SheetNames.map((name) => (
                        <button
                            key={name}
                            type="button"
                            onClick={() => {
                                setActiveSheet(name);
                                setRowLimit(INITIAL_ROW_LIMIT);
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                                activeSheet === name
                                    ? 'bg-primary text-primary-foreground shadow-2xs'
                                    : 'bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                        >
                            <FileSpreadsheet className="h-3 w-3" />
                            {name}
                        </button>
                    ))}
                </div>
                <Badge variant="secondary" className="rounded-full text-[11px] tabular-nums">
                    {rows.length.toLocaleString()} rows • {workbook.SheetNames.length} sheet(s)
                </Badge>
            </div>

            {/* Table Canvas */}
            <div className="flex-1 overflow-auto p-4">
                {rows.length === 0 ? (
                    <div className="py-12 text-center text-xs text-muted-foreground">This sheet is empty.</div>
                ) : (
                    <div className="inline-block min-w-full overflow-hidden rounded-lg border border-border/80">
                        <table className="w-full border-collapse text-xs">
                            <tbody>
                                {visibleRows.map((row, rIdx) => (
                                    <tr
                                        key={rIdx}
                                        className={rIdx === 0 ? 'bg-muted/60 font-semibold text-foreground' : 'even:bg-muted/15'}
                                    >
                                        <td className="w-10 border-b border-r border-border/60 bg-muted/40 px-2 py-1.5 text-center text-[10px] font-medium tabular-nums text-muted-foreground">
                                            {rIdx + 1}
                                        </td>
                                        {row.map((cell, cIdx) => {
                                            const display =
                                                cell instanceof Date
                                                    ? cell.toLocaleDateString()
                                                    : String(cell ?? '');
                                            return (
                                                <td
                                                    key={cIdx}
                                                    className="max-w-xs truncate border-b border-r border-border/60 px-2.5 py-1.5 whitespace-nowrap"
                                                    title={display}
                                                >
                                                    {display}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {hasMore && (
                    <div className="mt-4 flex items-center justify-center gap-3">
                        <span className="text-xs text-muted-foreground">
                            Showing {visibleRows.length} of {rows.length} rows
                        </span>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => setRowLimit((n) => n + 500)}
                        >
                            Load 500 more rows
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
