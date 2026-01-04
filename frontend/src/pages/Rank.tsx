import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Medal, User, Plus, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';
import { useStore, RankGoal, RankDefinition } from '../store/useStore';

const Rank = () => {
    const { goals, records, getLeaderboard, getUserLatest, t, addGoal, deleteGoal, getUniqueRankDefinitions } = useStore();

    // State for Main View
    const [currentIndex, setCurrentIndex] = useState(0);

    // State for Creation Modal
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [historyOptions, setHistoryOptions] = useState<RankDefinition[]>([]);

    // Selection state for creation
    const [selectedHistoryId, setSelectedHistoryId] = useState('');
    const [targetValue, setTargetValue] = useState('');
    const [period, setPeriod] = useState('Daily');

    // V5: Advanced Criteria
    const [criteria, setCriteria] = useState<'value' | 'duration'>('value');
    const [order, setOrder] = useState<'asc' | 'desc'>('desc');

    // Load available history options when modal opens
    useEffect(() => {
        if (showCreateModal) {
            setHistoryOptions(getUniqueRankDefinitions());
        }
    }, [showCreateModal, records.length]);

    // Reset defaults when activity changes
    useEffect(() => {
        if (selectedHistoryId) {
            const def = historyOptions.find(h => h.id === selectedHistoryId);
            setCriteria('value');
            setOrder('desc');
        }
    }, [selectedHistoryId]);

    const handleCreateGoal = () => {
        if (!selectedHistoryId || !targetValue.trim()) return;

        const def = historyOptions.find(h => h.id === selectedHistoryId);
        if (!def) return;

        const newGoal: RankGoal = {
            id: crypto.randomUUID(),
            category: def.category,
            event: def.event,
            eventDetail: def.eventDetail,
            unit: def.unit,
            targetValue: targetValue,
            period: period,
            createdDate: new Date().toISOString(),
            // V5
            criteria: criteria,
            order: order
        };

        addGoal(newGoal);
        setShowCreateModal(false);
        // Reset inputs
        setSelectedHistoryId('');
        setTargetValue('');
        setPeriod('Daily');
    };

    const handleDeleteGoal = () => {
        if (!goals[currentIndex]) return;
        if (confirm("Delete this ranking goal?")) {
            deleteGoal(goals[currentIndex].id);
            if (currentIndex >= goals.length - 1 && currentIndex > 0) {
                setCurrentIndex(prev => prev - 1);
            }
        }
    };

    const handlePrev = () => {
        if (goals.length <= 1) return;
        setCurrentIndex(prev => (prev === 0 ? goals.length - 1 : prev - 1));
    };

    const handleNext = () => {
        if (goals.length <= 1) return;
        setCurrentIndex(prev => (prev === goals.length - 1 ? 0 : prev + 1));
    };

    // Helper for ordinals
    const getOrdinal = (n: number) => {
        const s = ["th", "st", "nd", "rd"];
        const v = n % 100;
        return n + (s[(v - 20) % 10] || s[v] || s[0]);
    };

    // --- RENDER: EMPTY STATE ---
    if (goals.length === 0) {
        const hasHistory = records.length > 0;
        return (
            <div className="flex flex-col h-full bg-background p-6 items-center justify-center text-center">
                <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mb-4 text-zinc-500">
                    <Medal className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{t('noRecords')}</h3>
                <p className="text-sm text-zinc-500 mb-6">
                    {hasHistory
                        ? "Create a ranking goal based on your activities to see the leaderboard."
                        : t('startToRank')}
                </p>

                {hasHistory && (
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="bg-primary text-primary-foreground font-bold py-3 px-6 rounded-lg hover:opacity-90"
                    >
                        Create Ranking Goal
                    </button>
                )}

                {/* Create Modal */}
                {showCreateModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                        <div className="bg-card w-full max-w-sm rounded-xl border border-border p-6 shadow-xl space-y-4">
                            <h3 className="text-xl font-bold text-white">Create Ranking</h3>

                            <div className="space-y-2">
                                <label className="text-xs text-zinc-500 font-bold uppercase">Select Activity</label>
                                <select
                                    className="w-full bg-background border border-border rounded-lg p-3 text-white"
                                    value={selectedHistoryId}
                                    onChange={e => setSelectedHistoryId(e.target.value)}
                                >
                                    <option value="" disabled>Select from history...</option>
                                    {historyOptions.map(h => (
                                        <option key={h.id} value={h.id}>
                                            {h.category} {' > '} {h.event} {' > '} {h.eventDetail} ({h.unit})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Criteria & Order (V5) */}
                            <div className="flex gap-2">
                                <div className="space-y-2 flex-1">
                                    <label className="text-xs text-zinc-500 font-bold uppercase">Ranking Criteria</label>
                                    <select
                                        className="w-full bg-background border border-border rounded-lg p-3 text-white"
                                        value={criteria}
                                        onChange={e => setCriteria(e.target.value as any)}
                                    >
                                        <option value="value">Value ({historyOptions.find(h => h.id === selectedHistoryId)?.unit || 'Unit'})</option>
                                        <option value="duration">Duration (Time)</option>
                                    </select>
                                </div>
                                <div className="space-y-2 w-1/3">
                                    <label className="text-xs text-zinc-500 font-bold uppercase">Order</label>
                                    <select
                                        className="w-full bg-background border border-border rounded-lg p-3 text-white"
                                        value={order}
                                        onChange={e => setOrder(e.target.value as any)}
                                    >
                                        <option value="desc">Desc</option>
                                        <option value="asc">Asc</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex gap-2">
                                <div className="space-y-2 flex-1">
                                    <label className="text-xs text-zinc-500 font-bold uppercase">Target Value</label>
                                    <input
                                        className="w-full bg-background border border-border rounded-lg p-3 text-white"
                                        placeholder="e.g. 10km / 1h pace"
                                        type="text"
                                        value={targetValue}
                                        onChange={e => setTargetValue(e.target.value)}
                                    />
                                </div>
                                <div className="space-y-2 w-1/3">
                                    <label className="text-xs text-zinc-500 font-bold uppercase">Period</label>
                                    <select
                                        className="w-full bg-background border border-border rounded-lg p-3 text-white"
                                        value={period}
                                        onChange={e => setPeriod(e.target.value)}
                                    >
                                        <option value="Daily">Daily</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex gap-2 mt-4">
                                <button onClick={() => setShowCreateModal(false)} className="flex-1 py-2 rounded-lg bg-zinc-800 text-white">Cancel</button>
                                <button onClick={handleCreateGoal} className="flex-1 py-2 rounded-lg bg-primary text-primary-foreground font-bold">Create</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // --- RENDER: MAIN VIEW ---
    const currentGoal = goals[currentIndex];
    const leaderboard = getLeaderboard(currentGoal);
    const latestData = getUserLatest(currentGoal); // { record, rank }

    return (
        <div className="flex flex-col h-full bg-background">
            {/* Header Section */}
            <div className="bg-card border-b border-border pt-6 pb-4 px-6 z-10 sticky top-0">
                {/* Delete Button (Top Left) */}
                <div className="absolute left-4 top-4">
                    <button
                        onClick={handleDeleteGoal}
                        className="p-2 bg-zinc-800 rounded-full hover:bg-red-500/20 hover:text-red-500 text-zinc-500 transition-colors"
                        title="Delete Ranking Goal"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>

                <div className="flex items-center justify-between mb-1">
                    <button onClick={handlePrev} disabled={goals.length <= 1} className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 disabled:opacity-30">
                        <ChevronLeft className="w-6 h-6" />
                    </button>
                    <div className="text-center flex-1 mx-2">
                        {/* V4.1: Title with Unit */}
                        <div className="flex items-center justify-center gap-2 mb-1">
                            <h2 className="text-lg font-bold text-white leading-tight">
                                {currentGoal.event} - {currentGoal.eventDetail} <span className="text-base font-normal text-zinc-400">({currentGoal.unit})</span>
                            </h2>
                        </div>

                        {/* V4.1: Goal and Period separated */}
                        <div className="flex flex-col items-center gap-1">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-800/50 border border-zinc-700/50">
                                <span className="text-xs text-zinc-500 font-bold uppercase">Goal</span>
                                <span className="text-xs text-primary font-bold">"{currentGoal.targetValue}"</span>
                            </div>
                            <span className="text-[10px] text-zinc-600 font-medium uppercase tracking-widest mt-1">
                                {currentGoal.period === 'Daily' ? '일간순위 (Daily)' : currentGoal.period}
                            </span>
                        </div>
                    </div>
                    <button onClick={handleNext} disabled={goals.length <= 1} className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 disabled:opacity-30">
                        <ChevronRight className="w-6 h-6" />
                    </button>
                </div>
                {/* Add Goal Button (Small, Top Right) */}
                <div className="absolute right-4 top-4">
                    <button onClick={() => setShowCreateModal(true)} className="p-2 bg-zinc-800 rounded-full hover:bg-zinc-700 text-white">
                        <Plus className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Leaderboard List */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 pb-32">
                {leaderboard.map((item, idx) => {
                    const isTop3 = item.rank <= 3;
                    return (
                        <div key={idx} className={clsx(
                            "flex items-center gap-3 p-4 rounded-xl border",
                            isTop3 ? "bg-zinc-900/50 border-primary/20" : "bg-card border-border/50"
                        )}>
                            <div className="flex items-center gap-3">
                                <div className={clsx(
                                    "flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm shrink-0",
                                    item.rank === 1 ? "bg-yellow-500 text-yellow-950" :
                                        item.rank === 2 ? "bg-zinc-400 text-zinc-900" :
                                            item.rank === 3 ? "bg-amber-700 text-amber-100" :
                                                "text-zinc-500 bg-zinc-800"
                                )}>
                                    {item.rank <= 3 ? <Medal className="w-4 h-4" /> : item.rank}
                                </div>
                                <div className="text-xs font-bold text-zinc-400 w-6">
                                    {getOrdinal(item.rank)}
                                </div>
                                <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center shrink-0">
                                    <User className="w-4 h-4 text-zinc-400" />
                                </div>
                                <div className="text-xs text-zinc-500 font-medium whitespace-nowrap">
                                    {new Date(item.date).toLocaleDateString()}
                                </div>
                            </div>

                            <div className="flex-1 flex justify-between items-center pl-2">
                                <div className={clsx("text-center flex-1", currentGoal.criteria === 'value' ? "opacity-100" : "opacity-50")}>
                                    <div className="text-lg font-bold text-white font-mono leading-none">{item.value}</div>
                                    <div className="text-[10px] text-zinc-500 mt-1 uppercase tracking-wider">{currentGoal.unit}</div>
                                </div>
                                <div className="w-px h-8 bg-zinc-800 mx-2"></div>
                                <div className={clsx("text-center flex-1", currentGoal.criteria === 'duration' ? "opacity-100" : "opacity-50")}>
                                    <div className="text-lg font-bold text-white font-mono leading-none">{item.duration}</div>
                                    <div className="text-[10px] text-zinc-500 mt-1 uppercase tracking-wider">{t('duration')}</div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Sticky User Footer (Latest Record with Medal/Rank) */}
            {latestData && (
                <div className="fixed bottom-20 left-0 right-0 px-4 z-40">
                    <div className="bg-primary text-primary-foreground rounded-xl shadow-lg shadow-primary/20 p-4 border border-primary-foreground/10 flex flex-col gap-2">
                        <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-1">
                            <div className="flex items-center gap-3">
                                {/* Medal / Rank for Latest Record */}
                                <div className={clsx(
                                    "flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm shrink-0",
                                    latestData.rank === 1 ? "bg-yellow-500 text-yellow-950" :
                                        latestData.rank === 2 ? "bg-zinc-400 text-zinc-900" :
                                            latestData.rank === 3 ? "bg-amber-700 text-amber-100" :
                                                "bg-white/20 text-white"
                                )}>
                                    {latestData.rank <= 3 ? <Medal className="w-4 h-4" /> : latestData.rank}
                                </div>
                                <div className="text-xs font-bold text-white/50 w-6">
                                    {getOrdinal(latestData.rank)}
                                </div>

                                <div>
                                    <div className="text-xs text-white/70 font-medium uppercase">{t('latestRecord')}</div>
                                </div>
                            </div>
                            <div className="text-xs font-mono bg-white/10 px-2 py-1 rounded">
                                {new Date(latestData.record.recordDate).toLocaleDateString()}
                            </div>
                        </div>

                        <div className="flex items-center justify-around pt-1">
                            <div className={clsx("text-center", currentGoal.criteria === 'value' ? "opacity-100" : "opacity-70")}>
                                <div className="text-xl font-bold font-mono">{latestData.record.value}</div>
                                <div className="text-[10px] opacity-70 uppercase">{latestData.record.unit}</div>
                            </div>
                            <div className="w-px h-8 bg-white/20"></div>
                            <div className={clsx("text-center", currentGoal.criteria === 'duration' ? "opacity-100" : "opacity-70")}>
                                <div className="text-xl font-bold font-mono">{latestData.record.duration}</div>
                                <div className="text-[10px] opacity-70 uppercase">{t('duration')}</div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL (Also needed in main view - Duplicated logic for robustness) */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                    <div className="bg-card w-full max-w-sm rounded-xl border border-border p-6 shadow-xl space-y-4">
                        <h3 className="text-xl font-bold text-white">Create Ranking</h3>

                        <div className="space-y-2">
                            <label className="text-xs text-zinc-500 font-bold uppercase">Select Activity</label>
                            <select
                                className="w-full bg-background border border-border rounded-lg p-3 text-white"
                                value={selectedHistoryId}
                                onChange={e => setSelectedHistoryId(e.target.value)}
                            >
                                <option value="" disabled>Select from history...</option>
                                {historyOptions.map(h => (
                                    <option key={h.id} value={h.id}>
                                        {h.category} {' > '} {h.event} {' > '} {h.eventDetail} ({h.unit})
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Criteria & Order (V5) */}
                        <div className="flex gap-2">
                            <div className="space-y-2 flex-1">
                                <label className="text-xs text-zinc-500 font-bold uppercase">Ranking Criteria</label>
                                <select
                                    className="w-full bg-background border border-border rounded-lg p-3 text-white"
                                    value={criteria}
                                    onChange={e => setCriteria(e.target.value as any)}
                                >
                                    <option value="value">Value ({historyOptions.find(h => h.id === selectedHistoryId)?.unit || 'Unit'})</option>
                                    <option value="duration">Duration (Time)</option>
                                </select>
                            </div>
                            <div className="space-y-2 w-1/3">
                                <label className="text-xs text-zinc-500 font-bold uppercase">Order</label>
                                <select
                                    className="w-full bg-background border border-border rounded-lg p-3 text-white"
                                    value={order}
                                    onChange={e => setOrder(e.target.value as any)}
                                >
                                    <option value="desc">Desc</option>
                                    <option value="asc">Asc</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <div className="space-y-2 flex-1">
                                <label className="text-xs text-zinc-500 font-bold uppercase">Target Value</label>
                                <input
                                    className="w-full bg-background border border-border rounded-lg p-3 text-white"
                                    placeholder="e.g. 10km / 1h pace"
                                    type="text"
                                    value={targetValue}
                                    onChange={e => setTargetValue(e.target.value)}
                                />
                            </div>
                            <div className="space-y-2 w-1/3">
                                <label className="text-xs text-zinc-500 font-bold uppercase">Period</label>
                                <select
                                    className="w-full bg-background border border-border rounded-lg p-3 text-white"
                                    value={period}
                                    onChange={e => setPeriod(e.target.value)}
                                >
                                    <option value="Daily">Daily</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex gap-2 mt-4">
                            <button onClick={() => setShowCreateModal(false)} className="flex-1 py-2 rounded-lg bg-zinc-800 text-white">Cancel</button>
                            <button onClick={handleCreateGoal} className="flex-1 py-2 rounded-lg bg-primary text-primary-foreground font-bold">Create</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Rank;
