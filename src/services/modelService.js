// src/services/modelService.js
import config from '../config/apiConfig';

const BASE = () => `${config.FASTAPI_URL}`;

const handle = async (res) => {
    if (!res.ok) throw new Error(`Models API error ${res.status}`);
    return res.json();
};

// Model IDs contain a slash, so encode each segment separately.
const encodeId = (id) => id.split('/').map(encodeURIComponent).join('/');

// ── Shared formatting helpers ──

export const fmtPricePerM = (v) => {
    if (v == null) return 'N/A';
    if (v === 0) return 'Free';
    const perM = v * 1e6;
    return `$${perM < 1 ? perM.toFixed(3) : perM.toFixed(2)}`;
};

export const fmtContext = (n) => {
    if (!n) return 'N/A';
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${Math.round(n / 1000)}K`;
    return String(n);
};

export const CATEGORY_STYLES = {
    reasoning: 'bg-violet-500/10 text-violet-500 border-violet-500/30',
    chat: 'bg-blue-500/10 text-blue-500 border-blue-500/30',
    vision: 'bg-teal-500/10 text-teal-500 border-teal-500/30',
};

export const categoryStyle = (c) =>
    CATEGORY_STYLES[c] || 'bg-aida-pink/10 text-aida-pink border-aida-pink/30';

// Convert a backend model object (catalog or detail shape) into the
// widget's normalized model format so it can be handed to the chat
// widget directly.
export const toWidgetModel = (m) => ({
    value: m.id,
    label: m.name,
    category: m.category,
    modality: m.architecture?.modality || m.modality || 'text->text',
    contextLength: m.context_length,
    pricing: m.pricing,
    description: m.description,
    reasoning: m.reasoning || null,
});

const modelService = {
    getCatalog: async () => {
        const res = await fetch(`${BASE()}/models?full=true&cap=false`);
        return handle(res);
    },
    getDetail: async (id) => {
        const res = await fetch(`${BASE()}/model/${encodeId(id)}`);
        return handle(res);
    },
    getRelated: async (id) => {
        const res = await fetch(`${BASE()}/model/${encodeId(id)}/related`);
        return handle(res);
    },
};

export default modelService;