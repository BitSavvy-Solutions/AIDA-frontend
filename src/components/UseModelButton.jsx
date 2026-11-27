// src/components/UseModelButton.jsx
import React, { useEffect, useRef, useState } from 'react';
import { FiCheck, FiZap } from 'react-icons/fi';
import { toWidgetModel } from '../services/modelService';

/**
 * Hands a model to the embedded AIDA widget. Prefers the widget's public
 * selectModel API and falls back to dispatching the same custom event for
 * older widget bundles. The value is also persisted so the selection
 * survives even if the widget has not mounted yet.
 */
const applyModelToWidget = (model) => {
    const normalized = toWidgetModel(model);
    if (!normalized.value) return false;

    try {
        localStorage.setItem('aida-selected-model', normalized.value);
    } catch { /* ignore */ }

    if (typeof window.AidaWidget?.selectModel === 'function') {
        window.AidaWidget.selectModel(normalized);
    } else {
        window.dispatchEvent(
            new CustomEvent('aida-select-model', { detail: { model: normalized } })
        );
    }
    return true;
};

const UseModelButton = ({
    model,
    size = 'sm',
    label = 'Use model',
    className = '',
}) => {
    const [applied, setApplied] = useState(false);
    const timerRef = useRef(null);

    useEffect(() => () => {
        if (timerRef.current) clearTimeout(timerRef.current);
    }, []);

    const handleClick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!applyModelToWidget(model)) return;
        // Open the widget so the user sees the model applied.
        window.AidaWidget?.openChat?.();
        setApplied(true);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setApplied(false), 2500);
    };

    const sizeClass = size === 'lg' ? 'px-5 py-2.5 text-sm' : 'px-3 py-1.5 text-xs';

    return (
        <button
            type="button"
            onClick={handleClick}
            title="Switch the AIDA chat widget to this model"
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold text-white shadow-sm transition-all hover:opacity-90 ${
                applied ? 'bg-green-500' : 'bg-aida-pink'
            } ${sizeClass} ${className}`}
        >
            {applied ? <FiCheck className="h-3.5 w-3.5" /> : <FiZap className="h-3.5 w-3.5" />}
            {applied ? 'Model set' : label}
        </button>
    );
};

export default UseModelButton;