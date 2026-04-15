import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    RuleCondition,
    RuleConditionCreate,
    RuleConditionDetail,
} from '@modules/admin/settings/rules/rules/rules.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class RuleConditionService {
    constructor(private http: HttpClient) {}

    public getDetail(params: QueryParams): Observable<ResponseI<RuleConditionDetail[]>> {
        const endpoint = `operational/rules/conditions/details${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RuleConditionDetail[]>>(endpoint);
    }

    public updateDetail(id: number, data: Partial<RuleConditionDetail>): Observable<ResponseI<RuleConditionDetail>> {
        const endpoint = `operational/rules/conditions/details/${id}`;
        return this.http.put<ResponseI<RuleConditionDetail>>(endpoint, data);
    }

    public getAll(params: QueryParams): Observable<ResponseI<RuleCondition[]>> {
        const endpoint = `operational/rules/conditions${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RuleCondition[]>>(endpoint);
    }

    public create(body: RuleConditionCreate[]): Observable<ResponseI<RuleCondition[]>> {
        const endpoint = `operational/rules/conditions`;
        return this.http.post<ResponseI<RuleCondition[]>>(endpoint, body);
    }

    public delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `operational/rules/conditions/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
