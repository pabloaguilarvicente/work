import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    TransactionCampaign,
    TransactionCampaignRequest,
} from '@modules/admin/settings/warehouses/transactions/services/campaigns/campaigns.model';
import { QueryParams, TimestampsBy } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class TransactionsCampaignsService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<(TransactionCampaign & TimestampsBy)[]>> {
        const endpoint = `transactions/campaigns${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(TransactionCampaign & TimestampsBy)[]>>(endpoint);
    }

    create(data: TransactionCampaignRequest): Observable<ResponseI<TransactionCampaign & TimestampsBy>> {
        const endpoint = 'transactions/campaigns';
        return this.http.post<ResponseI<TransactionCampaign & TimestampsBy>>(endpoint, data);
    }
}
