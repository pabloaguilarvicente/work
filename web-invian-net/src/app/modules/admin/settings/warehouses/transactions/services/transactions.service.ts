import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import {
    Transaction,
    TransactionRequest,
} from '@modules/admin/settings/warehouses/transactions/services/transactions.model';
import { TimestampsBy } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class TransactionsService {
    constructor(private http: HttpClient) {}

    get(id: number): Observable<ResponseI<Transaction & TimestampsBy>> {
        const endpoint = `transactions/${id}`;
        return this.http.get<ResponseI<Transaction & TimestampsBy>>(endpoint);
    }

    create(data: TransactionRequest): Observable<ResponseI<Transaction & TimestampsBy>> {
        const endpoint = 'transactions';
        return this.http.post<ResponseI<Transaction & TimestampsBy>>(endpoint, data);
    }

    update(id: number, data: TransactionRequest): Observable<ResponseI<Transaction & TimestampsBy>> {
        const endpoint = `transactions/${id}`;
        return this.http.put<ResponseI<Transaction & TimestampsBy>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<Transaction>> {
        const endpoint = `transactions/materials/details/${id}`;
        return this.http.delete<ResponseI<Transaction>>(endpoint);
    }
}
