'use client';

import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { ExportSheet, exportToSpreadsheet, exportToTextFile } from '@/app/ui/data-table/export';

export type Column = {
  key: string;
  header: string;
  sortable?: boolean;
  searchable?: boolean;
  numeric?: boolean; // sort as numbers
  export?: boolean; // false leaves the column out of exports
  className?: string;
};

export type DataRow = {
  id: string;
  values: Record<string, string | number>; // what's searched, sorted and exported
  display?: Record<string, React.ReactNode>; // what's shown instead, e.g. buttons
  sortValues?: Record<string, string | number>; // e.g. an ISO date behind a formatted one
};

// The legacy table tools as one component: click ↑↓ to sort a column, 🔍 to search
// within it, and export the rows shown (in their current order) as .txt or .xlsx. The page
// builds the rows on the server; sorting, searching and exporting happen in the browser.
export default function DataTable({
  columns,
  rows,
  exportName,
  sheetName,
  rowFilter,
  emptyMessage = 'No rows to show.',
  headerClassName = 'bg-tutor-sky',
}: {
  columns: Column[];
  rows: DataRow[];
  exportName?: string; // shows the export buttons
  sheetName?: string;
  rowFilter?: (row: DataRow) => boolean;
  emptyMessage?: string;
  headerClassName?: string;
}) {
  const [sort, setSort] = useState<{ key: string; descending: boolean } | null>(null);
  const [searches, setSearches] = useState<Record<string, string>>({});
  const [openSearch, setOpenSearch] = useState<string | null>(null);

  const shown = useMemo(() => {
    const filtered = rows.filter(
      (row) =>
        (!rowFilter || rowFilter(row)) &&
        Object.entries(searches).every(([key, query]) => !query || String(row.values[key] ?? '').toLowerCase().includes(query.toLowerCase())),
    );
    if (!sort) return filtered;
    const column = columns.find((c) => c.key === sort.key);
    const valueOf = (row: DataRow) => row.sortValues?.[sort.key] ?? row.values[sort.key] ?? '';
    return [...filtered].sort((a, b) => {
      const result = column?.numeric
        ? (Number(valueOf(a)) || 0) - (Number(valueOf(b)) || 0)
        : String(valueOf(a)).localeCompare(String(valueOf(b)), undefined, { numeric: true, sensitivity: 'base' });
      return sort.descending ? -result : result;
    });
  }, [rows, rowFilter, searches, sort, columns]);

  const exportColumns = columns.filter((column) => column.export !== false);
  const sheet = (): ExportSheet => ({
    sheetName: sheetName ?? exportName ?? 'Sheet1',
    headers: exportColumns.map((column) => column.header),
    rows: shown.map((row) => exportColumns.map((column) => row.values[column.key] ?? '')),
  });

  return (
    <div>
      {exportName && (
        <div className="mb-4 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={() => exportToTextFile(exportName, [sheet()])} className="rounded-lg bg-tutor-sky px-4 py-2 font-medium text-white hover:bg-blue-800">
            📥 Export to Text File
          </button>
          <button
            type="button"
            onClick={() => exportToSpreadsheet(exportName, [sheet()]).catch(() => alert('Unable to export the spreadsheet right now. Please try again.'))}
            className="rounded-lg bg-tutor-green px-4 py-2 font-medium text-white hover:bg-green-800"
          >
            📊 Export to Spreadsheet
          </button>
        </div>
      )}
      <div className="overflow-x-auto rounded-lg shadow">
        <table className="min-w-full bg-white text-left text-sm">
          <thead className={clsx(headerClassName, 'text-white')}>
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col" className={clsx('px-4 py-3 align-top font-semibold', column.className)}>
                  {openSearch === column.key ? (
                    <input
                      autoFocus
                      value={searches[column.key] ?? ''}
                      onChange={(event) => setSearches((current) => ({ ...current, [column.key]: event.target.value }))}
                      onBlur={() => !searches[column.key] && setOpenSearch(null)}
                      placeholder={`Search ${column.header}`}
                      aria-label={`Search ${column.header}`}
                      className="w-full rounded px-2 py-1 font-normal text-gray-800"
                    />
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <span>{column.header}</span>
                      <span className="flex gap-1 font-normal">
                        {column.sortable && (
                          <button
                            type="button"
                            aria-label={`Sort by ${column.header}`}
                            onClick={() => setSort((current) => ({ key: column.key, descending: current?.key === column.key ? !current.descending : false }))}
                          >
                            {sort?.key === column.key ? (sort.descending ? '↓' : '↑') : '↑↓'}
                          </button>
                        )}
                        {column.searchable && (
                          <button type="button" aria-label={`Search ${column.header}`} onClick={() => setOpenSearch(column.key)}>
                            🔍
                          </button>
                        )}
                      </span>
                    </div>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-6 text-center text-gray-500">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              shown.map((row) => (
                <tr key={row.id} className="border-t border-gray-100 odd:bg-white even:bg-blue-50/50 hover:bg-orange-50">
                  {columns.map((column) => (
                    <td key={column.key} className={clsx('px-4 py-2 align-middle text-gray-800', column.className)}>
                      {row.display?.[column.key] ?? row.values[column.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
