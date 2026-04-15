/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { OpportunityDiscounts } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/discounts/discounts.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class OpportunitiesDiscountsService {
    private readonly http = inject(HttpClient);

    getAll(params: QueryParams): Observable<ResponseI<OpportunityDiscounts[]>> {
        const endpoint = `nucleooh/v2/opportunities/discounts${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<any[]>>(endpoint);
    }
}
