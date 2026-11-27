// src/pages/ModelsExplorePage.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FiAlertCircle, FiLoader, FiSearch, FiZap } from 'react-icons/fi';
import modelService, { fmtPricePerM, fmtContext, categoryStyle } from '../services/modelService';
import UseModelButton from '../components/UseModelButton';

const CATEGORIES = [
    { value: 'all', label: 'All' },
    { value: 'chat', label: 'Chat' },
    { value: 'reasoning', label: 'Reasoning' },
    { value: 'vision', label: 'Vision' },
];

const SORTS = [
    { value: 'intelligence', label: 'Smartest first' },
    { value: 'price-asc', label: 'Cheapest first' },
    { value: 'price-desc', label: 'Most expensive first' },
    { value: 'context', label: 'Largest context' },
    { value: 'name', label: 'Name A to Z' },
];

const Badge = ({ children, className = '' }) => (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${className}`}>
        {children}
    </span>
);

const ModelCard = ({ m }) => (
    <div className="group flex flex-col rounded-2xl border border-aida-border bg-aida-card p-4 transition-all hover:-translate-y-0.5 hover:border-aida-pink/40 hover:shadow-lg">
        <Link to={`/model/${m.id}`} className="flex flex-1 flex-col">
            <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-aida-dark group-hover:text-aida-pink">{m.name}</h3>
                <Badge className={categoryStyle(m.category)}>{m.category}</Badge>
            </div>
            <p className="mt-1 truncate text-xs text-aida-text-muted">{m.id}</p>
            <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-xs text-aida-text-muted">
                <span>{fmtContext(m.context_length)} ctx</span>
                <span>
                    <span className="text-aida-dark">{fmtPricePerM(m.pricing?.prompt)}</span> in
                    {' / '}
                    <span className="text-aida-dark">{fmtPricePerM(m.pricing?.completion)}</span> out
                </span>
                {m.intelligence_index != null && (
                    <span className="flex items-center gap-1 text-aida-pink">
                        <FiZap className="h-3 w-3" /> {m.intelligence_index}
                    </span>
                )}
            </div>
        </Link>
        <div className="mt-3 border-t border-aida-border pt-3">
            <UseModelButton model={m} className="w-full" />
        </div>
    </div>
);

const ModelsExplorePage = () => {
    const [searchParams] = useSearchParams();
    const [catalog, setCatalog] = useState(null);
    const [error, setError] = useState(null);
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('all');
    const [author, setAuthor] = useState(searchParams.get('author') || 'all');
    const [pricing, setPricing] = useState('all');
    const [sort, setSort] = useState('intelligence');

    useEffect(() => {
        modelService.getCatalog()
            .then((data) => setCatalog(data))
            .catch((e) => setError(e.message));
    }, []);

    const models = useMemo(() => catalog?.text || [], [catalog]);

    const authors = useMemo(
        () => [...new Set(models.map((m) => m.id.split('/')[0]))].sort(),
        [models]
    );

    const filtered = useMemo(() => {
        let list = models;
        if (category !== 'all') list = list.filter((m) => m.category === category);
        if (author !== 'all') list = list.filter((m) => m.id.startsWith(`${author}/`));
        if (pricing === 'free') list = list.filter((m) => m.pricing?.prompt === 0);
        if (pricing === 'paid') list = list.filter((m) => (m.pricing?.prompt ?? 1) > 0);
        const q = query.trim().toLowerCase();
        if (q) {
            list = list.filter(
                (m) => m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q)
            );
        }

        const sorted = [...list];
        switch (sort) {
            case 'price-asc':
                sorted.sort((a, b) => (a.pricing?.prompt ?? Infinity) - (b.pricing?.prompt ?? Infinity));
                break;
            case 'price-desc':
                sorted.sort((a, b) => (b.pricing?.prompt ?? -1) - (a.pricing?.prompt ?? -1));
                break;
            case 'context':
                sorted.sort((a, b) => (b.context_length || 0) - (a.context_length || 0));
                break;
            case 'name':
                sorted.sort((a, b) => a.name.localeCompare(b.name));
                break;
            default:
                sorted.sort((a, b) => {
                    const ai = a.intelligence_index;
                    const bi = b.intelligence_index;
                    if (ai == null && bi == null) return a.name.localeCompare(b.name);
                    if (ai == null) return 1;
                    if (bi == null) return -1;
                    return bi - ai;
                });
        }
        return sorted;
    }, [models, query, category, author, pricing, sort]);

    if (error) {
        return (
            <div className="mx-auto max-w-md py-24 text-center">
                <FiAlertCircle className="mx-auto mb-3 h-10 w-10 text-aida-text-muted opacity-40" />
                <p className="text-sm text-aida-text-muted">{error}</p>
            </div>
        );
    }

    if (!catalog) {
        return (
            <div className="flex flex-col items-center justify-center py-24">
                <FiLoader className="mb-3 h-10 w-10 animate-spin text-aida-pink" />
                <p className="text-sm text-aida-text-muted">Loading catalog...</p>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-aida-dark">Model Explorer</h1>
                <p className="mt-1 text-sm text-aida-text-muted">
                    {filtered.length} of {models.length} models. Prices are per million tokens.
                </p>
            </div>

            {/* Filters */}
            <div className="mb-6 space-y-3">
                <div className="flex flex-col gap-3 md:flex-row md:items-center">
                    <div className="relative flex-1">
                        <FiSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-aida-text-muted" />
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search by name or id..."
                            className="w-full rounded-xl border border-aida-border bg-aida-card py-2.5 pl-10 pr-4 text-sm text-aida-dark placeholder:text-aida-text-muted/50 focus:border-aida-pink/50 focus:ring-2 focus:ring-aida-pink/30 focus:outline-none"
                        />
                    </div>
                    <select
                        value={author}
                        onChange={(e) => setAuthor(e.target.value)}
                        className="rounded-xl border border-aida-border bg-aida-card px-3 py-2.5 text-sm text-aida-dark"
                    >
                        <option value="all">All providers</option>
                        {authors.map((a) => (
                            <option key={a} value={a}>{a}</option>
                        ))}
                    </select>
                    <select
                        value={pricing}
                        onChange={(e) => setPricing(e.target.value)}
                        className="rounded-xl border border-aida-border bg-aida-card px-3 py-2.5 text-sm text-aida-dark"
                    >
                        <option value="all">Free and paid</option>
                        <option value="free">Free only</option>
                        <option value="paid">Paid only</option>
                    </select>
                    <select
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                        className="rounded-xl border border-aida-border bg-aida-card px-3 py-2.5 text-sm text-aida-dark"
                    >
                        {SORTS.map((s) => (
                            <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                    </select>
                </div>
                <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((c) => (
                        <button
                            key={c.value}
                            type="button"
                            onClick={() => setCategory(c.value)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                                category === c.value
                                    ? 'border-aida-pink/50 bg-aida-pink/10 text-aida-pink'
                                    : 'border-aida-border text-aida-text-muted hover:text-aida-dark'
                            }`}
                        >
                            {c.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Grid */}
            {filtered.length === 0 ? (
                <div className="py-16 text-center">
                    <FiSearch className="mx-auto mb-3 h-10 w-10 text-aida-text-muted opacity-20" />
                    <p className="text-sm text-aida-text-muted">No models match the current filters.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {filtered.map((m) => (
                        <ModelCard key={m.id} m={m} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default ModelsExplorePage;