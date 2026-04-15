import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    TransactionMaterialDetail,
    TransactionMaterialDetailRequest,
} from '@modules/admin/settings/warehouses/transactions/services/materials/materials-details/materials-details.model';
import { QueryParams, TimestampsBy } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class TransactionsMaterialsDetailsService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<(TransactionMaterialDetail & TimestampsBy)[]>> {
        const endpoint = `transactions/materials/details${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(TransactionMaterialDetail & TimestampsBy)[]>>(endpoint);
    }

    get(id: number): Observable<ResponseI<TransactionMaterialDetail & TimestampsBy>> {
        const endpoint = `transactions/materials/details/${id}`;
        return this.http.get<ResponseI<TransactionMaterialDetail & TimestampsBy>>(endpoint);
    }

    create(data: TransactionMaterialDetailRequest): Observable<ResponseI<TransactionMaterialDetail & TimestampsBy>> {
        const endpoint = 'transactions/materials/details';
        return this.http.post<ResponseI<TransactionMaterialDetail & TimestampsBy>>(endpoint, data);
    }

    update(
        id: number,
        data: TransactionMaterialDetailRequest
    ): Observable<ResponseI<TransactionMaterialDetail & TimestampsBy>> {
        const endpoint = `transactions/materials/details/${id}`;
        return this.http.put<ResponseI<TransactionMaterialDetail & TimestampsBy>>(endpoint, data);
    }
}
