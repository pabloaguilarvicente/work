/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable } from '@angular/core';
import { Confirmations } from './confirmations.model';
import { BehaviorSubject, Observable } from 'rxjs';
import { merge, set } from 'lodash-es';

@Injectable({
    providedIn: 'root',
})
export class InvianConfirmationsService {
    private _confirmations = new BehaviorSubject<Confirmations>({});

    constructor() {
        // Set the defaults
        this._confirmations.next(this.confirmations);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Setter & getter for filters
     */
    set confirmations(data: Confirmations) {
        const confirmations = merge({}, this._confirmations.getValue(), data);
        localStorage.setItem('confirmations', JSON.stringify(confirmations));
        this._confirmations.next(confirmations);
    }

    get confirmations(): Confirmations {
        return JSON.parse(localStorage.getItem('confirmations') as string) ?? {};
    }

    /**
     * Observable for confirmations
     */
    get confirmations$(): Observable<Confirmations> {
        return this._confirmations.asObservable();
    }

    /**
     * Get confirmations
     * @param key type string, example: 'advertisers.list'
     */
    get(key: string): any {
        return this.confirmations[key];
    }

    /**
     * Update confirmations
     * @param key type string, example: 'advertisers.list'
     * @param value example: { type: 'advertisers' }
     */
    set(key: string, value: any): void {
        const confirmations = set(this.confirmations, key, value);
        localStorage.setItem('confirmations', JSON.stringify(confirmations));
        this._confirmations.next(confirmations);
    }
}
