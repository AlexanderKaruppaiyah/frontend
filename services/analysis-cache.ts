import { AnalyzeResponse } from '@/types';

let inMemoryResult: AnalyzeResponse | null = null;

function toLightweightResult(result: AnalyzeResponse): AnalyzeResponse {
    const light: AnalyzeResponse = {
        ...result,
        visualization: undefined,
    };
    return light;
}

export function saveAnalysisResult(result: AnalyzeResponse) {
    inMemoryResult = result;

    if (typeof window === 'undefined') return;

    try {
        const lightweight = toLightweightResult(result);
        sessionStorage.setItem('ux_friction_result', JSON.stringify(lightweight));
    } catch {
        try {
            sessionStorage.removeItem('ux_friction_result');
        } catch {
            // ignore storage failures
        }
    }
}

export function getAnalysisResult(): AnalyzeResponse | null {
    if (inMemoryResult) return inMemoryResult;

    if (typeof window === 'undefined') return null;
    const raw = sessionStorage.getItem('ux_friction_result');
    if (!raw) return null;

    try {
        return JSON.parse(raw) as AnalyzeResponse;
    } catch {
        return null;
    }
}
