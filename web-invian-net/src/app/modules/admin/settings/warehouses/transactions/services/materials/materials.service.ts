import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import {
    TransactionMaterial,
    TransactionMaterialRequest,
} from '@modules/admin/settings/warehouses/transactions/services/materials/materials.model';
import { TimestampsBy } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class TransactionsMaterialsService {
    constructor(private http: HttpClient) {}

    create(data: TransactionMaterialRequest): Observable<ResponseI<TransactionMaterial & TimestampsBy>> {
        const endpoint = 'transactions/materials';
        return this.http.post<ResponseI<TransactionMaterial & TimestampsBy>>(endpoint, data);
    }

    update(id: number, data: TransactionMaterialRequest): Observable<ResponseI<TransactionMaterial & TimestampsBy>> {
        const endpoint = `transactions/materials/${id}`;
        return this.http.put<ResponseI<TransactionMaterial & TimestampsBy>>(endpoint, data);
    }
}
