import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { RuleAction, RuleActionCreate, RuleActionDetail } from '@modules/admin/settings/rules/rules/rules.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class RuleActionService {
    private _conditionsAssignToActions = new BehaviorSubject<Record<string, number> | null>(null);

    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    public set conditionsAssignToActions(value: Record<string, number> | null) {
        this._conditionsAssignToActions.next(value);
    }

    public get conditionsAssignToActions(): Observable<Record<string, number> | null> {
        return this._conditionsAssignToActions.asObservable();
    }

    clear(): void {
        this._conditionsAssignToActions.next(null);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    public get(id: number): Observable<ResponseI<RuleAction>> {
        const endpoint = `operational/rules/actions/${id}`;
        return this.http.get<ResponseI<RuleAction>>(endpoint);
    }

    public getAll(params: QueryParams): Observable<ResponseI<RuleAction[]>> {
        const endpoint = `operational/rules/actions${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RuleAction[]>>(endpoint);
    }

    public add(body: RuleActionCreate[]): Observable<ResponseI<RuleAction[]>> {
        const endpoint = `operational/rules/actions`;
        return this.http.post<ResponseI<RuleAction[]>>(endpoint, body);
    }

    public update(id: number, body: Partial<RuleActionDetail>): Observable<ResponseI<RuleAction>> {
        const endpoint = `operational/rules/actions/${id}`;
        return this.http.put<ResponseI<RuleAction>>(endpoint, body);
    }

    public delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `operational/rules/actions/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    public getDetails(params: QueryParams): Observable<ResponseI<RuleActionDetail[]>> {
        const endpoint = `operational/rules/actions/details${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RuleActionDetail[]>>(endpoint);
    }

    public updateDetails(id: number, body: Partial<RuleActionDetail>): Observable<ResponseI<RuleActionDetail>> {
        const endpoint = `operational/rules/actions/details/${id}`;
        return this.http.put<ResponseI<RuleActionDetail>>(endpoint, body);
    }
}
