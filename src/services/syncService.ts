

export const syncService = {
    getLocalTodayString(): string {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    },
    
    getDaysRemaining(targetDateStr: string): number {
        const now = new Date();
        const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

        // Expects "YYYY-MM-DD" (e.g., "2026-12-28")
        const [year, month, day] = targetDateStr.slice(0, 10).split('-').map(Number);
        const targetUtc = Date.UTC(year, month - 1, day);

        const MS_PER_DAY = 1000 * 60 * 60 * 24;
        return Math.round((targetUtc - todayUtc) / MS_PER_DAY);
    }
}

