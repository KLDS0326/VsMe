import React, { useEffect, useState } from 'react';
import { Play, Pause, Square, MapPin, Check, Plus, Trash2, X } from 'lucide-react';
import { clsx } from 'clsx';
import { useStore, ActivityRecord } from '../store/useStore';

const Stopwatch = () => {
    const {
        t, language, setLanguage,
        isRunning, isPaused, elapsedTime,
        startTimer, pauseTimer, resumeTimer, stopTimer, tick, resetTimer,
        selectedCategoryId, selectedEventId, selectedDetailId,
        definitions,
        setSelection,
        addCategory, deleteCategory,
        addEvent, deleteEvent,
        addDetail, deleteDetail,
        saveRecord,
        getRecentUnits // V4: Helper
    } = useStore();

    // Timer Interval
    useEffect(() => {
        let interval: any;
        if (isRunning && !isPaused) {
            interval = setInterval(() => {
                tick();
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isRunning, isPaused, tick]);

    const formatTime = (seconds: number) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')} `;
    };

    // --- DERIVED DATA ---
    const currentCategory = definitions.find(c => c.id === selectedCategoryId);
    const currentEvent = currentCategory?.events.find(e => e.id === selectedEventId);

    const events = currentCategory ? currentCategory.events : [];
    const details = currentEvent ? currentEvent.details : [];

    // --- ADD MODALS ---
    const [addItemType, setAddItemType] = useState<'CATEGORY' | 'EVENT' | 'DETAIL' | null>(null);
    const [newItemName, setNewItemName] = useState('');

    const toggleLanguage = () => {
        setLanguage(language === 'en' ? 'ko' : 'en');
    };

    const handleAddItem = () => {
        if (!newItemName.trim()) return;

        const newId = crypto.randomUUID();

        if (addItemType === 'CATEGORY') {
            addCategory(newId, newItemName);
            setSelection('category', newId);
            setTimeout(() => setAddItemType('EVENT'), 100);
        } else if (addItemType === 'EVENT' && selectedCategoryId) {
            addEvent(selectedCategoryId, newId, newItemName);
            setSelection('event', newId);
            setTimeout(() => setAddItemType('DETAIL'), 100);
        } else if (addItemType === 'DETAIL' && selectedCategoryId && selectedEventId) {
            addDetail(selectedCategoryId, selectedEventId, newId, newItemName);
            setSelection('detail', newId);
            setAddItemType(null);
        } else {
            setAddItemType(null);
        }

        setNewItemName('');
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.nativeEvent.isComposing) return;

        if (e.key === 'Enter') handleAddItem();
        if (e.key === 'Escape') {
            setAddItemType(null);
            setNewItemName('');
        }
    };

    // --- STOP MODAL ---
    const [showStopModal, setShowStopModal] = useState(false);
    const [modalStep, setModalStep] = useState<'DETAILS' | 'MORE_PROMPT' | 'SUMMARY'>('DETAILS');
    const [formData, setFormData] = useState({
        unit: 'kcal',
        value: '',
        location: ''
    });
    const [recordsToSave, setRecordsToSave] = useState<Partial<ActivityRecord>[]>([]);

    // V4: Unit Suggestion Logic
    const [suggestedUnits, setSuggestedUnits] = useState<string[]>([]);

    const handleStop = () => {
        // Auto-suggest unit based on history
        const cat = currentCategory?.name || '';
        const ev = currentEvent?.name || '';
        const det = details.find(d => d.id === selectedDetailId)?.name || '';

        const recents = getRecentUnits(cat, ev, det);
        setSuggestedUnits(recents);

        // Pre-fill if there is 1 recent unit
        if (recents.length > 0) {
            setFormData(prev => ({ ...prev, unit: recents[0] }));
        }

        stopTimer();
        setShowStopModal(true);
        setModalStep('DETAILS');
    };

    const handleLocationClick = async () => {
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(async (position) => {
                const { latitude, longitude } = position.coords;
                // V4: Reverse Geocoding using Nominatim
                try {
                    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
                    const data = await response.json();

                    let address = data.display_name;
                    // Try to make it shorter if possible: address.split(',').slice(0, 3).join(',')
                    // Or just use the full one for accuracy as requested by "인천 연수구 해돋이로"

                    // Fallback if API fails or returns no name
                    if (!address) {
                        address = `Lat: ${latitude.toFixed(2)}, Lon: ${longitude.toFixed(2)}`;
                    }

                    setFormData(prev => ({ ...prev, location: address }));
                } catch (e) {
                    // Fallback to coords on error
                    const fakeAddress = `Lat: ${latitude.toFixed(2)}, Lon: ${longitude.toFixed(2)}`;
                    setFormData(prev => ({ ...prev, location: fakeAddress }));
                }
            });
        }
    };

    const handleDetailsConfirm = () => {
        const currentDetailName = details.find(d => d.id === selectedDetailId)?.name || 'Default';
        const currentEventName = events.find(e => e.id === selectedEventId)?.name || 'Event';
        const currentCatName = definitions.find(c => c.id === selectedCategoryId)?.name || 'Category';

        const currentRecord: Partial<ActivityRecord> = {
            category: currentCatName,
            event: currentEventName,
            eventDetail: currentDetailName,
            unit: formData.unit,
            value: parseFloat(formData.value) || 0,
            location: formData.location,
            duration: formatTime(elapsedTime),
            recordDate: new Date().toISOString()
        };

        setRecordsToSave([...recordsToSave, currentRecord]);
        setModalStep('MORE_PROMPT');
    };

    const handleMoreYes = () => {
        // For 'more', we keep the unit but clear the value
        setFormData(prev => ({ ...prev, value: '' }));
        setModalStep('DETAILS');
    };

    const handleMoreNo = () => {
        for (const rec of recordsToSave) {
            saveRecord(rec as ActivityRecord);
        }
        setModalStep('SUMMARY');
    };

    const handleFinish = () => {
        setShowStopModal(false);
        setRecordsToSave([]);
        setFormData({ unit: 'kcal', value: '', location: '' });
        resetTimer();
        setSelection('category', '');
    };

    // --- RENDER HELPERS ---
    const renderSelectRow = (
        label: string,
        options: { id: string, name: string }[],
        value: string,
        onChange: (val: string) => void,
        onAdd: () => void,
        onDelete: (id: string) => void,
        disabled: boolean = false
    ) => (
        <div className="flex gap-2 items-center w-full">
            <div className="relative flex-1">
                <select
                    className="w-full bg-card border border-border rounded-lg p-3 text-white appearance-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 pr-8"
                    value={value}
                    onChange={e => onChange(e.target.value)}
                    disabled={disabled}
                >
                    <option value="" disabled>{label}</option>
                    {options.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
                {value && (
                    <button
                        onClick={(e) => { e.stopPropagation(); if (confirm('Delete this item?')) onDelete(value); }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-red-500"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                )}
            </div>
            <button
                onClick={onAdd}
                disabled={disabled && !value}
                className="p-3 bg-zinc-800 rounded-lg text-primary hover:bg-zinc-700 disabled:opacity-30 disabled:pointer-events-none"
            >
                <Plus className="w-5 h-5" />
            </button>
        </div>
    );

    // MODAL
    if (addItemType) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                <div className="bg-card w-full max-w-sm rounded-xl border border-border p-6 shadow-xl">
                    <h3 className="text-xl font-bold text-white mb-4">Add New {addItemType}</h3>
                    <input
                        className="w-full bg-background border border-border rounded-lg px-3 py-2 text-white mb-4"
                        placeholder="Name"
                        value={newItemName}
                        onChange={e => setNewItemName(e.target.value)}
                        onKeyDown={handleKeyDown}
                        autoFocus
                    />
                    <div className="flex gap-2">
                        <button onClick={() => setAddItemType(null)} className="flex-1 py-2 rounded-lg bg-zinc-800 text-white">Cancel (Esc)</button>
                        <button onClick={handleAddItem} className="flex-1 py-2 rounded-lg bg-primary text-primary-foreground font-bold">Add (Enter)</button>
                    </div>
                </div>
            </div>
        );
    }

    if (showStopModal) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                <div className="bg-card w-full max-w-sm rounded-xl border border-border p-6 shadow-xl animate-in fade-in zoom-in duration-200">

                    {modalStep === 'DETAILS' && (
                        <div className="space-y-4">
                            <h3 className="text-xl font-bold text-white mb-2">{t('sessionDetails')}</h3>

                            <div className="space-y-2">
                                <label className="text-xs uppercase text-zinc-500 font-semibold tracking-wider">{t('result')}</label>
                                <div className="flex gap-2 relative">
                                    {/* V4: Unit Smart Input / Select */}
                                    <div className="w-1/3 relative">
                                        <input
                                            type="text"
                                            placeholder="Unit"
                                            className="w-full bg-background border border-border rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
                                            value={formData.unit}
                                            onChange={e => setFormData({ ...formData, unit: e.target.value })}
                                            list="unit-suggestions"
                                        />
                                        <datalist id="unit-suggestions">
                                            {suggestedUnits.map(u => <option key={u} value={u} />)}
                                        </datalist>
                                    </div>

                                    <input
                                        type="number"
                                        placeholder="Value"
                                        className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
                                        value={formData.value}
                                        onChange={e => setFormData({ ...formData, value: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs uppercase text-zinc-500 font-semibold tracking-wider">{t('location')}</label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        placeholder={t('enterLocation')}
                                        className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
                                        value={formData.location}
                                        onChange={e => setFormData({ ...formData, location: e.target.value })}
                                    />
                                    <button
                                        onClick={handleLocationClick}
                                        className="p-2 bg-zinc-800 rounded-lg hover:bg-zinc-700 transition-colors text-primary"
                                    >
                                        <MapPin className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>

                            <button
                                onClick={handleDetailsConfirm}
                                className="w-full mt-4 bg-primary text-primary-foreground font-bold py-3 rounded-lg hover:opacity-90 transition-opacity"
                            >
                                {t('confirm')}
                            </button>
                        </div>
                    )}

                    {modalStep === 'MORE_PROMPT' && (
                        <div className="text-center space-y-6">
                            <h3 className="text-lg font-medium text-white">{t('addMorePrompt')}</h3>
                            <div className="flex gap-3">
                                <button
                                    onClick={handleMoreNo}
                                    className="flex-1 py-3 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-zinc-400 font-medium"
                                >
                                    {t('noSave')}
                                </button>
                                <button
                                    onClick={handleMoreYes}
                                    className="flex-1 py-3 rounded-lg bg-primary text-primary-foreground font-bold hover:opacity-90"
                                >
                                    {t('yesAdd')}
                                </button>
                            </div>
                        </div>
                    )}

                    {modalStep === 'SUMMARY' && (
                        <div className="space-y-4">
                            <div className="text-center mb-6">
                                <div className="mx-auto w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center mb-3">
                                    <Check className="w-6 h-6 text-green-500" />
                                </div>
                                <h3 className="text-xl font-bold text-white">{t('greatJob')}</h3>
                                <p className="text-zinc-500 text-sm">{t('sessionRecorded')}</p>
                            </div>

                            <div className="bg-background/50 rounded-lg p-4 space-y-2 max-h-40 overflow-y-auto">
                                {recordsToSave.map((rec, i) => (
                                    <div key={i} className="flex justify-between items-center text-sm border-b border-zinc-800 last:border-0 pb-2 last:pb-0">
                                        <span className="text-zinc-400">{rec.unit}</span>
                                        <span className="text-white font-mono">{rec.value}</span>
                                    </div>
                                ))}
                                <div className="flex justify-between items-center text-sm mt-2 pt-2 border-t border-zinc-700">
                                    <span className="text-zinc-400">{t('duration')}</span>
                                    <span className="text-white font-mono">{formatTime(elapsedTime)}</span>
                                </div>
                            </div>

                            <button
                                onClick={handleFinish}
                                className="w-full mt-2 bg-zinc-800 text-white font-bold py-3 rounded-lg hover:bg-zinc-700"
                            >
                                {t('close')}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-background p-6">
            <header className="mb-4 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-white to-zinc-500">
                        {t('appTitle')}
                    </h1>
                    <p className="text-xs text-zinc-500 uppercase tracking-widest">{t('appSubtitle')}</p>
                </div>
                {/* Language Toggle */}
                <button
                    onClick={toggleLanguage}
                    className="flex items-center justify-center w-8 h-8 rounded-full bg-zinc-800 text-zinc-400 hover:text-white transition-colors border border-zinc-700/50"
                >
                    <div className="text-[10px] font-bold uppercase">{language === 'en' ? 'KO' : 'EN'}</div>
                </button>
            </header>

            <div className="flex-1 flex flex-col justify-center items-center space-y-8">
                {/* Timer Display */}
                <div className="flex flex-col items-center">
                    <div className={clsx(
                        "font-mono text-7xl font-bold tracking-tighter text-white tabular-nums transition-all",
                        isRunning ? "scale-110 drop-shadow-[0_0_15px_rgba(124,58,237,0.5)]" : "scale-100"
                    )}>
                        {formatTime(elapsedTime)}
                    </div>
                    {isRunning && (
                        <div className="mt-2 text-primary animate-pulse text-sm font-medium tracking-wider">
                            {t('recording')}
                        </div>
                    )}
                </div>

                {/* Controls */}
                <div className="w-full max-w-sm space-y-6">
                    {!isRunning && !isPaused && elapsedTime === 0 ? (
                        /* IDLE STATE */
                        <div className="space-y-4 animate-in slide-in-from-bottom-5 duration-300">
                            <div className="space-y-3">
                                {renderSelectRow(
                                    t('selectCategory'),
                                    definitions,
                                    selectedCategoryId,
                                    (v) => setSelection('category', v),
                                    () => setAddItemType('CATEGORY'),
                                    (id) => deleteCategory(id),
                                    false
                                )}
                                {renderSelectRow(
                                    t('selectEvent'),
                                    events,
                                    selectedEventId,
                                    (v) => setSelection('event', v),
                                    () => setAddItemType('EVENT'),
                                    (id) => deleteEvent(selectedCategoryId, id),
                                    !selectedCategoryId
                                )}
                                {renderSelectRow(
                                    t('selectDetail'),
                                    details,
                                    selectedDetailId,
                                    (v) => setSelection('detail', v),
                                    () => setAddItemType('DETAIL'),
                                    (id) => deleteDetail(selectedCategoryId, selectedEventId, id),
                                    !selectedEventId
                                )}
                            </div>

                            <button
                                onClick={startTimer}
                                disabled={!selectedDetailId}
                                className="w-full group relative overflow-hidden rounded-xl bg-primary p-4 transition-all hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <div className="flex items-center justify-center gap-2 font-bold text-white text-lg">
                                    <Play className="fill-current w-5 h-5" />
                                    {t('startSession')}
                                </div>
                            </button>
                        </div>
                    ) : (
                        /* ACTIVE / PAUSED STATE */
                        <div className="grid grid-cols-2 gap-4 animate-in zoom-in duration-300">
                            {isRunning ? (
                                <button
                                    onClick={pauseTimer}
                                    className="flex flex-col items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl p-6 transition-colors"
                                >
                                    <Pause className="w-8 h-8" />
                                    <span className="font-semibold">{t('pause')}</span>
                                </button>
                            ) : (
                                <button
                                    onClick={resumeTimer}
                                    className="flex flex-col items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white rounded-xl p-6 transition-colors"
                                >
                                    <Play className="w-8 h-8 fill-current" />
                                    <span className="font-semibold">{t('resume')}</span>
                                </button>
                            )}

                            <button
                                onClick={handleStop}
                                className="flex flex-col items-center justify-center gap-2 bg-red-500/10 border border-red-500/50 hover:bg-red-500/20 text-red-500 rounded-xl p-6 transition-colors"
                            >
                                <Square className="w-8 h-8 fill-current" />
                                <span className="font-semibold">{t('stop')}</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Stopwatch;
