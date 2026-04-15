import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { TransactionCategory } from '@modules/admin/settings/warehouses/transaction-categories/transaction-categories.model';
import { Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class TransactionCategoriesService {
    constructor(private http: HttpClient) {}

    get(id: number): Observable<ResponseI<TransactionCategory & Timestamps>> {
        const endpoint = `transactions/categories/${id}`;
        return this.http.get<ResponseI<TransactionCategory & Timestamps>>(endpoint);
    }

    create(data: Partial<TransactionCategory>): Observable<ResponseI<TransactionCategory & Timestamps>> {
        const endpoint = 'transactions/categories';
        return this.http.post<ResponseI<TransactionCategory & Timestamps>>(endpoint, data);
    }

    update(id: number, data: Partial<TransactionCategory>): Observable<ResponseI<TransactionCategory & Timestamps>> {
        const endpoint = `transactions/categories/${id}`;
        return this.http.put<ResponseI<TransactionCategory & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `transactions/categories/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
