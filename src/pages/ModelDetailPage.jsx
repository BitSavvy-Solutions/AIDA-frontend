// src/pages/ModelDetailPage.jsx
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
    FiActivity, FiAlertCircle, FiArrowLeft, FiClock, FiDollarSign,
    FiLayers, FiLoader, FiServer, FiZap,
} from 'react-icons/fi';
import modelService, { fmtPricePerM, fmtContext, categoryStyle } from '../services/modelService';
import UseModelButton from '../components/UseModelButton';

const fmtDate = (unix) =>
    unix
        ? new Date(unix * 1000).toLocaleDateString(undefined, {
            year: 'numeric', month: 'short', day: 'numeric',
        })
        : null;

const Badge = ({ children, className = '' }) => (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${className}`}>
        {children}
    </span>
);

const StatCard = ({ icon: Icon, label, value, sub }) => (
    <div className="min-w-0 rounded-2xl border border-aida-border bg-aida-card p-4 transition-colors hover:border-aida-pink/30">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-aida-text-muted">
            <Icon className="h-4 w-4 text-aida-pink" />
            {label}
        </div>
        <div className="mt-2 truncate text-2xl font-bold text-aida-dark">{value}</div>
        {sub && <div className="mt-1 text-xs text-aida-text-muted">{sub}</div>}
    </div>
);

const UptimeBar = ({ value }) => {
    const v = Math.max(0, Math.min(100, value ?? 0));
    const color = v >= 99 ? 'bg-green-500' : v >= 95 ? 'bg-green-400' : 'bg-amber-400';
    return (
        <div className="flex items-center gap-2">
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-aida-light">
                <div className={`h-full rounded-full ${color}`} style={{ width: `${v}%` }} />
            </div>
            <span className="text-xs text-aida-text-muted">{v.toFixed(1)}%</span>
        </div>
    );
};

const ProviderPriceChart = ({ providers }) => {
    const rows = providers.filter((p) => p.pricing?.prompt != null);
    if (rows.length === 0) return null;
    const max = Math.max(...rows.map((p) => p.pricing.prompt));
    const cheapest = rows.reduce((a, b) => (b.pricing.prompt < a.pricing.prompt ? b : a));

    return (
        <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-aida-text-muted">
                Input price by provider ($ per M tokens)
            </p>
            <div className="space-y-3">
                {rows.map((p) => {
                    const pct = max > 0 ? Math.max(3, (p.pricing.prompt / max) * 100) : 0;
                    const isCheapest = p === cheapest;
                    return (
                        <div key={`${p.provider_name}-${p.tag || ''}`}>
                            <div className="mb-1 flex items-baseline justify-between text-xs">
                                <span className={`font-medium ${isCheapest ? 'text-aida-pink' : 'text-aida-dark'}`}>
                                    {p.provider_name}
                                    {isCheapest && (
                                        <span className="ml-1.5 text-[10px] uppercase tracking-wide">cheapest</span>
                                    )}
                                </span>
                                <span className="text-aida-text-muted">{fmtPricePerM(p.pricing.prompt)}/M</span>
                            </div>
                            <div className="h-2.5 overflow-hidden rounded-full bg-aida-light">
                                <div
                                    className={`h-full rounded-full transition-all ${isCheapest
                                        ? 'bg-gradient-to-r from-aida-pink to-rose-400'
                                        : 'bg-aida-text-muted/40'
                                        }`}
                                    style={{ width: `${pct}%` }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const PricingBars = ({ pricing }) => {
    const rows = [
        { label: 'Input', value: pricing?.prompt },
        { label: 'Output', value: pricing?.completion },
        { label: 'Cached input', value: pricing?.input_cache_read },
    ].filter((r) => r.value != null);
    if (rows.length === 0) return <p className="text-sm text-aida-text-muted">No pricing data.</p>;
    const max = Math.max(...rows.map((r) => r.value));
    return (
        <div className="space-y-3">
            {rows.map((r) => (
                <div key={r.label}>
                    <div className="mb-1 flex justify-between text-xs">
                        <span className="text-aida-text-muted">{r.label}</span>
                        <span className="font-medium text-aida-dark">{fmtPricePerM(r.value)}/M tokens</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-aida-light">
                        <div
                            className="h-full rounded-full bg-gradient-to-r from-aida-pink to-rose-400"
                            style={{ width: `${max > 0 ? Math.max(3, (r.value / max) * 100) : 0}%` }}
                        />
                    </div>
                </div>
            ))}
        </div>
    );
};

const BenchmarkBars = ({ entries }) => (
    <div className="space-y-3">
        {entries.map(([label, value]) => (
            <div key={label}>
                <div className="mb-1 flex justify-between text-xs">
                    <span className="capitalize text-aida-text-muted">{label.replace(/_/g, ' ')}</span>
                    <span className="font-medium text-aida-dark">{value}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-aida-light">
                    <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-aida-pink"
                        style={{ width: `${Math.min(100, Math.max(3, value))}%` }}
                    />
                </div>
            </div>
        ))}
    </div>
);

const MiniModelCard = ({ model }) => (
    <Link
        to={`/model/${model.id}`}
        className="group block rounded-xl border border-aida-border bg-aida-card p-3 transition-all hover:border-aida-pink/40 hover:shadow-sm"
    >
        <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold text-aida-dark group-hover:text-aida-pink">
                {model.name}
            </span>
            <Badge className={categoryStyle(model.category)}>{model.category}</Badge>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-aida-text-muted">
            <span>{fmtContext(model.context_length)} ctx</span>
            <span>
                <span className="text-aida-dark">{fmtPricePerM(model.pricing?.prompt)}</span> in
                {' / '}
                <span className="text-aida-dark">{fmtPricePerM(model.pricing?.completion)}</span> out
            </span>
            {model.intelligence_index != null && (
                <span className="flex items-center gap-1 text-aida-pink">
                    <FiZap className="h-3 w-3" />
                    {model.intelligence_index}
                </span>
            )}
        </div>
    </Link>
);

const RelatedGroup = ({ title, models, viewAllUrl }) => {
    if (!models?.length) return null;
    return (
        <section>
            <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-aida-text-muted">{title}</h2>
                {viewAllUrl && (
                    <Link to={viewAllUrl} className="text-xs font-medium text-aida-pink hover:underline">
                        View all
                    </Link>
                )}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {models.map((m) => (
                    <MiniModelCard key={m.id} model={m} />
                ))}
            </div>
        </section>
    );
};

const ModelDetailPage = () => {
    const params = useParams();
    const modelId = (params['*'] || '').replace(/\/+$/, '');
    const [detail, setDetail] = useState(null);
    const [related, setRelated] = useState({ same_author: [], similar: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);
        setDetail(null);
        setRelated({ same_author: [], similar: [] });

        modelService.getDetail(modelId)
            .then((d) => { if (!cancelled) setDetail(d); })
            .catch((e) => { if (!cancelled) setError(e.message || 'Failed to load model'); })
            .finally(() => { if (!cancelled) setLoading(false); });

        modelService.getRelated(modelId)
            .then((r) => { if (!cancelled) setRelated(r); })
            .catch(() => { });

        return () => { cancelled = true; };
    }, [modelId]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center py-24">
                <FiLoader className="mb-3 h-10 w-10 animate-spin text-aida-pink" />
                <p className="text-sm text-aida-text-muted">Loading model...</p>
            </div>
        );
    }

    if (error || !detail) {
        return (
            <div className="mx-auto max-w-md py-24 text-center">
                <FiAlertCircle className="mx-auto mb-3 h-10 w-10 text-aida-text-muted opacity-40" />
                <h2 className="text-lg font-semibold text-aida-dark">Model not found</h2>
                <p className="mt-1 text-sm text-aida-text-muted">
                    {error || `No model named '${modelId}' exists.`}
                </p>
                <Link
                    to="/models"
                    className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-aida-pink hover:underline"
                >
                    <FiArrowLeft className="h-4 w-4" /> Browse all models
                </Link>
            </div>
        );
    }

    const author = detail.id.split('/')[0];
    const benchmarkEntries = Object.entries(detail.benchmarks?.artificial_analysis || {})
        .filter(([, v]) => v != null);

    return (
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
            {/* Breadcrumb */}
            <div className="mb-4 flex items-center gap-2 text-sm text-aida-text-muted">
                <Link to="/models" className="flex items-center gap-1.5 hover:text-aida-pink">
                    <FiArrowLeft className="h-4 w-4" /> Models
                </Link>
                <span>/</span>
                <span>{author}</span>
            </div>

            {/* Hero */}
            <div className="rounded-2xl border border-aida-border bg-gradient-to-br from-aida-pink/10 via-aida-card to-aida-card p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                        <h1 className="text-2xl font-bold text-aida-dark">{detail.name}</h1>
                        <code className="text-xs text-aida-text-muted">{detail.id}</code>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <UseModelButton
                            model={detail}
                            size="lg"
                            label="Use this model"
                        />
                        <Badge className={categoryStyle(detail.category)}>{detail.category}</Badge>
                        {detail.is_free && (
                            <Badge className="border-green-500/30 bg-green-500/10 text-green-500">Free</Badge>
                        )}
                        {detail.reasoning && (
                            <Badge className="border-violet-500/30 bg-violet-500/10 text-violet-500">Reasoning</Badge>
                        )}
                        <Badge className="border-aida-border bg-aida-light text-aida-text-muted">
                            {detail.architecture?.modality || 'text->text'}
                        </Badge>
                    </div>
                </div>
                {detail.description && (
                    <p className="mt-4 max-w-3xl text-sm leading-relaxed text-aida-text-muted">
                        {detail.description}
                    </p>
                )}
            </div>

            {/* Stats */}
            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
                <StatCard icon={FiLayers} label="Context" value={fmtContext(detail.context_length)} sub="tokens" />
                <StatCard icon={FiDollarSign} label="Input" value={fmtPricePerM(detail.pricing?.prompt)} sub="per M tokens" />
                <StatCard icon={FiDollarSign} label="Output" value={fmtPricePerM(detail.pricing?.completion)} sub="per M tokens" />
                <StatCard
                    icon={FiZap}
                    label="Intelligence"
                    value={detail.benchmarks?.artificial_analysis?.intelligence_index ?? 'N/A'}
                    sub="Artificial Analysis index"
                />
                <StatCard
                    icon={FiClock}
                    label="Knowledge cutoff"
                    value={detail.knowledge_cutoff || 'N/A'}
                    sub={fmtDate(detail.created) ? `Added ${fmtDate(detail.created)}` : null}
                />
            </div>

            {/* Providers */}
            <section className="mt-8 overflow-hidden rounded-2xl border border-aida-border bg-aida-card">
                <div className="flex items-center justify-between border-b border-aida-border px-5 py-4">
                    <h2 className="flex items-center gap-2 font-semibold text-aida-dark">
                        <FiServer className="h-4 w-4 text-aida-pink" /> Providers
                    </h2>
                    <p className="text-xs text-aida-text-muted">
                        Routed via OpenRouter{' '}
                        <a
                            href={`https://openrouter.ai/${detail.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-aida-pink hover:underline font-medium"
                        >
                            (model page)
                        </a>
                        {' '}
                    </p>                </div>
                <div className="space-y-6 p-5">
                    {detail.providers?.length ? (
                        <>
                            <ProviderPriceChart providers={detail.providers} />
                            {/* ADD THIS BLOCK */}

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-aida-border text-xs uppercase tracking-wider text-aida-text-muted">
                                            <th className="py-2 pr-4 font-medium">Provider</th>
                                            <th className="py-2 pr-4 font-medium">Quantization</th>
                                            <th className="py-2 pr-4 font-medium">Context</th>
                                            <th className="py-2 pr-4 font-medium">In / Out ($/M)</th>
                                            <th className="py-2 font-medium">Uptime (30m)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {detail.providers.map((p) => (
                                            <tr key={`${p.provider_name}-${p.tag || ''}`} className="border-b border-aida-border/50 last:border-0">
                                                <td className="py-2.5 pr-4 font-medium text-aida-dark">
                                                    {p.provider_name}
                                                    {p.tag && (
                                                        <span className="block text-xs font-normal text-aida-text-muted">{p.tag}</span>
                                                    )}
                                                </td>
                                                <td className="py-2.5 pr-4 text-aida-text-muted">{p.quantization || 'unknown'}</td>
                                                <td className="py-2.5 pr-4 text-aida-text-muted">{fmtContext(p.context_length)}</td>
                                                <td className="py-2.5 pr-4 text-aida-text-muted">
                                                    {fmtPricePerM(p.pricing?.prompt)} / {fmtPricePerM(p.pricing?.completion)}
                                                </td>
                                                <td className="py-2.5">
                                                    {p.uptime_last_30m != null ? <UptimeBar value={p.uptime_last_30m} /> : 'N/A'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    ) : (
                        <p className="text-sm text-aida-text-muted">No provider endpoints available.</p>
                    )}
                </div>
            </section>

            {/* Pricing + Benchmarks */}
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-aida-border bg-aida-card p-5">
                    <h2 className="mb-4 flex items-center gap-2 font-semibold text-aida-dark">
                        <FiDollarSign className="h-4 w-4 text-aida-pink" /> Pricing
                    </h2>
                    <PricingBars pricing={detail.pricing} />
                </section>
                <section className="rounded-2xl border border-aida-border bg-aida-card p-5">
                    <h2 className="mb-4 flex items-center gap-2 font-semibold text-aida-dark">
                        <FiActivity className="h-4 w-4 text-aida-pink" /> Benchmarks
                    </h2>
                    {benchmarkEntries.length > 0 ? (
                        <BenchmarkBars entries={benchmarkEntries} />
                    ) : (
                        <p className="text-sm text-aida-text-muted">No benchmark data available for this model.</p>
                    )}
                </section>
            </div>

            {/* Parameters */}
            {detail.supported_parameters?.length > 0 && (
                <section className="mt-8">
                    <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-aida-text-muted">
                        Supported parameters
                    </h2>
                    <div className="flex flex-wrap gap-2">
                        {detail.supported_parameters.map((p) => (
                            <span key={p} className="rounded-full border border-aida-border bg-aida-card px-2.5 py-1 text-xs text-aida-text-muted">
                                {p}
                            </span>
                        ))}
                    </div>
                </section>
            )}

            {/* Related */}
            {(related.same_author.length > 0 || related.similar.length > 0) && (
                <div className="mt-10 grid gap-8 lg:grid-cols-2">
                    <RelatedGroup
                        title={`More from ${author}`}
                        models={related.same_author}
                        viewAllUrl={`/models?author=${encodeURIComponent(author)}`}
                    />
                    <RelatedGroup title="Similar models" models={related.similar} />
                </div>
            )}
        </div>
    );
};

export default ModelDetailPage;