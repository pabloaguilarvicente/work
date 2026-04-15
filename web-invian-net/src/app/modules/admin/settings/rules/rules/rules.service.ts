/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { RuleActionCondition } from '@modules/admin/settings/rules/rules/rules-details/actions/rule-action.model';
import { RuleActionService } from '@modules/admin/settings/rules/rules/rules-details/actions/rule-action.service';
import { RuleConditionDetail, RuleCreate, RuleParams } from '@modules/admin/settings/rules/rules/rules.model';
import { ResponseI } from '@shared/models/response.models';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class RulesService {
    public _assignedConditons = new BehaviorSubject<RuleConditionDetail[] | null>(null);

    public _selectorsValues = new BehaviorSubject<Record<string, any[]> | null>(null);

    public _actionGroupConditions = new BehaviorSubject<Record<
        string,
        Record<string, Partial<RuleActionCondition>[]>
    > | null>(null);

    /**
     * Constructor
     */
    constructor(
        private http: HttpClient,
        private ruleActionService: RuleActionService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    get assignedConditions(): Observable<RuleConditionDetail[] | null> {
        return this._assignedConditons.asObservable();
    }

    set assignedConditions(ruleConditions: RuleConditionDetail[] | null) {
        this._assignedConditons.next(ruleConditions);
    }

    get selectorsValues(): Observable<Record<string, any[]> | null> {
        return this._selectorsValues.asObservable();
    }

    set selectorsValues(selectorsValues: Record<string, any[]> | null) {
        this._selectorsValues.next(selectorsValues);
    }

    get actionGroupConditions(): Observable<Record<string, Record<string, Partial<RuleActionCondition>[]>> | null> {
        return this._actionGroupConditions.asObservable();
    }

    set actionGroupConditions(
        actionGroupConditions: Record<string, Record<string, Partial<RuleActionCondition>[]>> | null
    ) {
        this._actionGroupConditions.next(actionGroupConditions);
    }

    clear(): void {
        this._assignedConditons.next(null);
        this._selectorsValues.next(null);
        this._actionGroupConditions.next(null);
        this.ruleActionService.clear();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    public getAll(params?: RuleParams): Observable<ResponseI> {
        const endpoint = `operational/rules${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    public get(id: number): Observable<ResponseI> {
        const endpoint = `operational/rules/${id}`;
        return this.http.get<ResponseI>(endpoint);
    }

    public create(data: RuleCreate): Observable<ResponseI> {
        const endpoint = `operational/rules`;
        return this.http.post<ResponseI>(endpoint, data);
    }

    public update(id: number, data: Partial<RuleCreate>): Observable<ResponseI> {
        const endpoint = `operational/rules/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }

    public delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `operational/rules/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
