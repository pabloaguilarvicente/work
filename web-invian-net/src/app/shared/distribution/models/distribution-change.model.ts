import { isEqual, isNil } from 'lodash';

export interface DistributionChangeAdd<T> {
    key: number;
    innerKey: number;
    value: T | undefined;
}

export class DistributionChange<T> {
    public map = new Map<
        number,
        Map<
            number,
            {
                original: T | undefined;
                current: T | undefined;
            }
        >
    >();

    public set(key: number, innerKey: number, value: T | undefined): void {
        if (!this.map.has(key)) {
            this.map.set(key, new Map<number, { original: T | undefined; current: T | undefined }>());
        }

        this.map.get(key)?.set(innerKey, { original: value, current: value });
    }

    public has(key: number, innerKey: number): boolean {
        return !isNil(this.map.get(key)?.get(innerKey)?.current);
    }

    public get(key: number, property: 'original' | 'current' = 'current'): Map<number, T | undefined> | undefined {
        const value = this.map.get(key);

        if (!value) return undefined;

        const changes: Map<number, T> = new Map<number, T>();

        for (const [innerKey, innerValue] of value.entries()) {
            changes.set(innerKey, innerValue[property]!);
        }

        return changes;
    }

    public getInner(key: number, innerKey: number, property: 'original' | 'current' = 'current'): T | undefined {
        return this.map.get(key)?.get(innerKey)?.[property];
    }

    public remove(key: number, innerKey?: number): void {
        if (!innerKey) {
            this.map.delete(key);
            return;
        }
        this.map.get(key)?.delete(innerKey);

        if (this.map.get(key)?.size === 0) this.map.delete(key);
    }

    public addChanges(key: number, innerKey: number, value: T | undefined): void {
        const currentValue = this.map.get(key)?.get(innerKey);

        if (!currentValue) {
            const innerMap =
                this.map.get(key) ?? new Map<number, { original: T | undefined; current: T | undefined }>();
            innerMap.set(innerKey, { original: undefined, current: value });
            this.map.set(key, innerMap);
            return;
        }
        this.map.get(key)?.set(innerKey, { ...currentValue, current: value });
    }

    public clear(): void {
        this.map.clear();
    }

    public getInnerChange(key: number, innerKey: number): T | undefined {
        const value = this.map.get(key)?.get(innerKey);
        if (!value || isEqual(value.original, value.current)) return undefined;
        return value.current;
    }

    public getChange(key: number): Map<number, T> | undefined {
        const value = this.map.get(key);

        if (!value) return undefined;

        const changes: Map<number, T> = new Map<number, T>();

        for (const [innerKey, innerValue] of value.entries()) {
            if (isEqual(innerValue.original, innerValue.current)) continue;

            changes.set(innerKey, innerValue.current!);
        }

        return changes;
    }

    public getAllChanges(): Map<number, Map<number, T>> {
        const changes: Map<number, Map<number, T>> = new Map<number, Map<number, T>>();

        for (const [key, value] of this.map.entries()) {
            for (const [innerKey, innerValue] of value.entries()) {
                if (isEqual(innerValue.original, innerValue.current)) continue;

                if (!changes.has(key)) changes.set(key, new Map<number, T>());
                changes.get(key)?.set(innerKey, innerValue.current!);
            }
        }

        return changes;
    }

    public hasChanges(): boolean {
        for (const value of this.map.values()) {
            for (const innerValue of value.values()) {
                if (!isEqual(innerValue.original, innerValue.current)) return true;
            }
        }

        return false;
    }

    public mapToArray(property: 'original' | 'current' = 'current'): DistributionChangeAdd<T>[] {
        const changes: DistributionChangeAdd<T>[] = [];

        for (const [key, value] of this.map.entries()) {
            for (const [innerKey, innerValue] of value.entries()) {
                changes.push({ key, innerKey, value: innerValue[property]! });
            }
        }

        return changes;
    }

    public restart(): void {
        for (const [key, value] of this.map.entries()) {
            for (const [innerKey, innerValue] of value.entries()) {
                this.map.get(key)?.set(innerKey, { ...innerValue, current: innerValue.original });
            }
        }
    }
}
