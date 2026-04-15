import { Injectable } from '@angular/core';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PageSizeService {
    private _pageSize = new BehaviorSubject<number>(this.invianFiltersService.get('pageSize', 'global') ?? 10);
    private readonly _pageSizeOptions = [5, 10, 25, 50, 100];

    /**
     * Constructor
     */
    constructor(private invianFiltersService: InvianFiltersService) {}

    get pageSize(): number {
        return this._pageSize.value;
    }

    /**
     * Getter for pageSize
     * @returns type Observable<number>
     */
    getPageSize(): Observable<number> {
        return this._pageSize.asObservable();
    }

    /**
     * Getter for pageSizeValue
     * @returns type number
     */
    getPageSizeValue(): number {
        return this._pageSize.value;
    }

    /**
     * Setter for pageSize
     * @param size type number
     */
    setPageSize(size: number): void {
        if (size === this._pageSize.value) return;

        this.invianFiltersService.set('pageSize', size, 'global');

        this._pageSize.next(size);
    }

    get pageSizeOptions(): number[] {
        return this._pageSizeOptions;
    }

    /**
     * Getter for pageSizeOptions
     * @returns type number[]
     */
    getPageSizeOptions(): number[] {
        return this._pageSizeOptions;
    }
}
