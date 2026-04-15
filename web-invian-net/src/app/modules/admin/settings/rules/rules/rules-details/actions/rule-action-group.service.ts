import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    RuleActionCondition,
    RuleActionConditionsCreate,
    RuleActionGroup,
    RuleActionGroupCreate,
} from '@modules/admin/settings/rules/rules/rules-details/actions/rule-action.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class RuleActionGroupService {
    constructor(private http: HttpClient) {}

    public getAll(params?: QueryParams): Observable<ResponseI<RuleActionGroup[]>> {
        const endpoint = `operational/rules/actions/groups${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RuleActionGroup[]>>(endpoint);
    }

    public create(data: RuleActionGroupCreate): Observable<ResponseI> {
        const endpoint = `operational/rules/actions/groups`;
        return this.http.post<ResponseI>(endpoint, data);
    }

    public delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `operational/rules/actions/groups/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    public getConditions(params: QueryParams): Observable<ResponseI<RuleActionCondition[]>> {
        const endpoint = `operational/rules/actions/groups/conditions${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RuleActionCondition[]>>(endpoint);
    }

    public addCondition(data: RuleActionConditionsCreate): Observable<ResponseI<RuleActionCondition[]>> {
        const endpoint = `operational/rules/actions/groups/conditions`;
        return this.http.post<ResponseI<RuleActionCondition[]>>(endpoint, data);
    }

    public deleteCondition(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `operational/rules/actions/groups/conditions/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
