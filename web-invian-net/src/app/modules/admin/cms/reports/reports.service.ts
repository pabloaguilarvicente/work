/* eslint-disable @typescript-eslint/no-empty-function */
import { Injectable, signal } from '@angular/core';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Template } from '@modules/admin/settings/general/templates/templates.models';

@Injectable({
    providedIn: 'root',
})
export class ReportsService {
    private _template = signal<Template | null>(null);
    private _campaign = signal<Campaign | null>(null);

    /**
     * constructor
     */
    constructor() {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    get template() {
        return this._template();
    }

    set template(value: Template | null) {
        this._template.set(value);
    }

    get campaign() {
        return this._campaign();
    }

    set campaign(value: Campaign | null) {
        this._campaign.set(value);
    }
}
