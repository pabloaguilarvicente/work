import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { IntegrationsThirdParty } from '@shared/services/integrations/third-party/third-party.model';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class IntegrationsThirdPartyService {
    constructor(private http: HttpClient) {}

    get(params?: QueryParams): Observable<ResponseI<(IntegrationsThirdParty & Timestamps)[]>> {
        const endpoint = `integrations/third_party${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(IntegrationsThirdParty & Timestamps)[]>>(endpoint);
    }
}
