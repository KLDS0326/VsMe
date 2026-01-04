import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { translations, Language } from '../translations';

// --- DATA STRUCTURES ---

// Tree Structure: Category -> Event -> Detail
export interface DefinitionDetail {
    id: string;
    name: string;
}

export interface DefinitionEvent {
    id: string;
    name: string;
    details: DefinitionDetail[];
}

export interface DefinitionCategory {
    id: string;
    name: string;
    events: DefinitionEvent[];
}

export interface ActivityRecord {
    id: string;
    category: string;
    event: string;
    eventDetail: string;
    unit: string;
    value: number;
    recordDate: string; // ISO string
    duration: string; // "HH:mm:ss "
    location: string;
}

export interface RankDefinition {
    id: string;
    category: string;
    event: string;
    eventDetail: string;
    unit: string;
    title: string;
    desc: string;
}

// V5: Advanced Criteria
export interface RankGoal {
    id: string;
    category: string;
    event: string;
    eventDetail: string;
    unit: string;
    targetValue: string;
    period: string;
    createdDate: string;
    // New Fields
    criteria: 'value' | 'duration';
    order: 'asc' | 'desc';
}

interface ActivityState {
    // Settings
    language: Language;

    // Timer State
    isRunning: boolean;
    isPaused: boolean;
    startTime: number | null;
    elapsedTime: number;

    // Selection State (IDs or Names)
    selectedCategoryId: string;
    selectedEventId: string;
    selectedDetailId: string;

    // Data (Persisted)
    definitions: DefinitionCategory[]; // The Tree
    records: ActivityRecord[];
    goals: RankGoal[];

    // Actions - System
    setLanguage: (lang: Language) => void;
    t: (key: keyof typeof translations.en) => string;

    // Actions - Timer
    startTimer: () => void;
    pauseTimer: () => void;
    resumeTimer: () => void;
    stopTimer: () => void;
    tick: () => void;
    resetTimer: () => void;

    setSelection: (field: 'category' | 'event' | 'detail', value: string) => void;

    // Actions - Data Management (CRUD)
    addCategory: (id: string, name: string) => void;
    deleteCategory: (id: string) => void;

    addEvent: (categoryId: string, id: string, name: string) => void;
    deleteEvent: (categoryId: string, eventId: string) => void;

    addDetail: (categoryId: string, eventId: string, id: string, name: string) => void;
    deleteDetail: (categoryId: string, eventId: string, detailId: string) => void;

    // Actions - Goals
    addGoal: (goal: RankGoal) => void;
    deleteGoal: (id: string) => void;

    // Actions - Records
    saveRecord: (record: Omit<ActivityRecord, 'id'>) => void;

    // Helpers
    getUniqueRankDefinitions: () => RankDefinition[];
    getLeaderboard: (goal: RankGoal) => { rank: number, user: string, value: number, date: string, duration: string }[];
    getUserLatest: (goal: RankGoal) => { record: ActivityRecord, rank: number } | null;

    // V4 Helpers
    getRecentUnits: (categoryName: string, eventName: string, detailName: string) => string[];
}

// Helper to parse duration "HH:mm:ss " to seconds
const durationToSeconds = (dur: string): number => {
    if (!dur) return 0;
    const parts = dur.trim().split(':');
    if (parts.length !== 3) return 0;
    const h = parseInt(parts[0]) || 0;
    const m = parseInt(parts[1]) || 0;
    const s = parseInt(parts[2]) || 0;
    return (h * 3600) + (m * 60) + s;
};

export const useStore = create<ActivityState>()(
    persist(
        (set, get) => ({
            // Defaults
            language: 'ko',
            definitions: [],
            records: [],
            goals: [],

            isRunning: false,
            isPaused: false,
            startTime: null,
            elapsedTime: 0,

            selectedCategoryId: '',
            selectedEventId: '',
            selectedDetailId: '',

            setLanguage: (lang) => set({ language: lang }),
            t: (key) => translations[get().language][key],

            startTimer: () => set({ isRunning: true, isPaused: false, startTime: Date.now() }),
            pauseTimer: () => set({ isRunning: false, isPaused: true }),
            resumeTimer: () => set({ isRunning: true, isPaused: false, startTime: Date.now() }),
            stopTimer: () => set({ isRunning: false, isPaused: false }),
            tick: () => set((state) => ({ elapsedTime: state.elapsedTime + 1 })),
            resetTimer: () => set({ elapsedTime: 0, isRunning: false, isPaused: false, startTime: null }),

            setSelection: (field, value) => {
                set((state) => {
                    const updates: Partial<ActivityState> = {};
                    if (field === 'category') {
                        updates.selectedCategoryId = value;
                        updates.selectedEventId = '';
                        updates.selectedDetailId = '';
                    } else if (field === 'event') {
                        updates.selectedEventId = value;
                        updates.selectedDetailId = '';
                    } else if (field === 'detail') {
                        updates.selectedDetailId = value;
                    }
                    return updates;
                });
            },

            // --- CRUD ---
            addCategory: (id, name) => set(state => ({
                definitions: [...state.definitions, { id, name, events: [] }]
            })),
            deleteCategory: (id) => set(state => ({
                definitions: state.definitions.filter(c => c.id !== id),
                selectedCategoryId: state.selectedCategoryId === id ? '' : state.selectedCategoryId,
                selectedEventId: state.selectedCategoryId === id ? '' : state.selectedEventId,
                selectedDetailId: state.selectedCategoryId === id ? '' : state.selectedDetailId
            })),

            addEvent: (catId, id, name) => set(state => ({
                definitions: state.definitions.map(c =>
                    c.id === catId
                        ? { ...c, events: [...c.events, { id, name, details: [] }] }
                        : c
                )
            })),
            deleteEvent: (catId, evId) => set(state => ({
                definitions: state.definitions.map(c =>
                    c.id === catId
                        ? { ...c, events: c.events.filter(e => e.id !== evId) }
                        : c
                ),
                selectedEventId: state.selectedEventId === evId ? '' : state.selectedEventId,
                selectedDetailId: state.selectedEventId === evId ? '' : state.selectedDetailId
            })),

            addDetail: (catId, evId, id, name) => set(state => ({
                definitions: state.definitions.map(c =>
                    c.id === catId
                        ? {
                            ...c,
                            events: c.events.map(e =>
                                e.id === evId
                                    ? { ...e, details: [...e.details, { id, name }] }
                                    : e
                            )
                        }
                        : c
                )
            })),
            deleteDetail: (catId, evId, dId) => set(state => ({
                definitions: state.definitions.map(c =>
                    c.id === catId
                        ? {
                            ...c,
                            events: c.events.map(e =>
                                e.id === evId
                                    ? { ...e, details: e.details.filter(d => d.id !== dId) }
                                    : e
                            )
                        }
                        : c
                ),
                selectedDetailId: state.selectedDetailId === dId ? '' : state.selectedDetailId
            })),

            // --- GOALS ---
            addGoal: (goal) => set(state => ({ goals: [...state.goals, goal] })),
            deleteGoal: (id) => set(state => ({ goals: state.goals.filter(g => g.id !== id) })),

            saveRecord: (recordData) => {
                const newRecord: ActivityRecord = {
                    ...recordData,
                    id: crypto.randomUUID()
                };
                set(state => ({ records: [...state.records, newRecord] }));
            },

            getUniqueRankDefinitions: () => {
                const { records, definitions: activeDefinitions } = get();
                const rankDefs: RankDefinition[] = [];
                const seen = new Set<string>();

                records.forEach(r => {
                    // Check if category exists
                    const cat = activeDefinitions.find(c => c.name === r.category);
                    if (!cat) return;

                    // Check if event exists
                    const evt = cat.events.find(e => e.name === r.event);
                    if (!evt) return;

                    // Check if detail exists
                    const det = evt.details.find(d => d.name === r.eventDetail);
                    if (!det) return;

                    const key = `${r.category}-${r.event}-${r.eventDetail}-${r.unit}`;
                    if (!seen.has(key)) {
                        seen.add(key);
                        rankDefs.push({
                            id: key,
                            category: r.category,
                            event: r.event,
                            eventDetail: r.eventDetail,
                            unit: r.unit,
                            title: `${r.event} - ${r.eventDetail}`,
                            desc: r.category
                        });
                    }
                });
                return rankDefs;
            },

            getLeaderboard: (goal) => {
                const records = get().records.filter(r =>
                    r.category === goal.category &&
                    r.event === goal.event &&
                    r.eventDetail === goal.eventDetail &&
                    r.unit === goal.unit
                );

                // Criteria & Order Logic
                const criteria = goal.criteria || 'value'; // default
                const order = goal.order || 'desc'; // default

                const sorted = [...records].sort((a, b) => {
                    let valA = 0;
                    let valB = 0;

                    if (criteria === 'duration') {
                        valA = durationToSeconds(a.duration);
                        valB = durationToSeconds(b.duration);
                    } else {
                        valA = a.value;
                        valB = b.value;
                    }

                    if (order === 'asc') {
                        return valA - valB;
                    } else {
                        return valB - valA;
                    }
                });

                return sorted.slice(0, 50).map((r, idx) => ({
                    rank: idx + 1,
                    user: 'Me',
                    value: r.value,
                    date: r.recordDate,
                    duration: r.duration
                }));
            },

            getUserLatest: (goal) => {
                const records = get().records.filter(r =>
                    r.category === goal.category &&
                    r.event === goal.event &&
                    r.eventDetail === goal.eventDetail &&
                    r.unit === goal.unit
                );

                if (records.length === 0) return null;

                // Find latest record (by date)
                const sortedByDate = [...records].sort((a, b) => new Date(b.recordDate).getTime() - new Date(a.recordDate).getTime());
                const latest = sortedByDate[0];

                // Calculate Rank using SAME LOGIC as Leaderboard
                const criteria = goal.criteria || 'value';
                const order = goal.order || 'desc';

                const sortedByRank = [...records].sort((a, b) => {
                    let valA = 0;
                    let valB = 0;

                    if (criteria === 'duration') {
                        valA = durationToSeconds(a.duration);
                        valB = durationToSeconds(b.duration);
                    } else {
                        valA = a.value;
                        valB = b.value;
                    }

                    if (order === 'asc') {
                        return valA - valB;
                    } else {
                        return valB - valA;
                    }
                });

                // Find exact index of the latest record
                const index = sortedByRank.findIndex(r => r.id === latest.id);

                return { record: latest, rank: index + 1 };
            },

            getRecentUnits: (categoryName, eventName, detailName) => {
                const matches = get().records.filter(r =>
                    r.category === categoryName &&
                    r.event === eventName &&
                    r.eventDetail === detailName
                );

                if (matches.length === 0) return [];

                const sorted = matches.sort((a, b) => new Date(b.recordDate).getTime() - new Date(a.recordDate).getTime());
                const units = new Set<string>();
                sorted.forEach(r => units.add(r.unit));

                return Array.from(units);
            }

        }),
        {
            name: 'vsme-storage-v5', // Version bump for RankGoal schema
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({
                definitions: state.definitions,
                records: state.records,
                language: state.language,
                goals: state.goals
            }),
        }
    )
);
