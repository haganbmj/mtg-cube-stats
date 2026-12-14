import { describe, it, expect } from 'vitest';
import { isNotUpdatedSinceRelease } from './HelperFunctions';

describe('isNotUpdatedSinceRelease', () => {
    it('is true when last modified (epoch) is before release', () => {
        expect(isNotUpdatedSinceRelease(Date.UTC(2024, 0, 1), '2024-06-01')).toBe(true);
    });

    it('is false when last modified is after release', () => {
        expect(isNotUpdatedSinceRelease(Date.UTC(2024, 6, 1), '2024-06-01')).toBe(false);
    });

    it('is false when updated on release day', () => {
        expect(isNotUpdatedSinceRelease(Date.UTC(2024, 5, 1, 12), '2024-06-01')).toBe(false);
    });

    it('accepts ISO string last modified (snapshots)', () => {
        expect(isNotUpdatedSinceRelease('2023-12-31T10:00:00.000Z', '2024-06-01')).toBe(true);
        expect(isNotUpdatedSinceRelease('2024-07-01T10:00:00.000Z', '2024-06-01')).toBe(false);
    });

    it('is false when either date is missing or invalid', () => {
        expect(isNotUpdatedSinceRelease(undefined, '2024-06-01')).toBe(false);
        expect(isNotUpdatedSinceRelease(Date.UTC(2024, 0, 1), undefined)).toBe(false);
        expect(isNotUpdatedSinceRelease('garbage', '2024-06-01')).toBe(false);
    });
});
