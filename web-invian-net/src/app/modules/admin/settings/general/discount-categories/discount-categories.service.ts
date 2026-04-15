import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { DiscountCategory } from '@modules/admin/settings/general/discount-categories/discount-categories.model';
import { Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class DiscountCategoriesService {
    private readonly http = inject(HttpClient);

    get(id: number): Observable<ResponseI<DiscountCategory & Timestamps>> {
        const endpoint = `discounts/categories/${id}`;
        return this.http.get<ResponseI<DiscountCategory & Timestamps>>(endpoint);
    }

    create(data: Partial<DiscountCategory>): Observable<ResponseI<DiscountCategory & Timestamps>> {
        const endpoint = 'discounts/categories';
        return this.http.post<ResponseI<DiscountCategory & Timestamps>>(endpoint, data);
    }

    update(id: number, data: Partial<DiscountCategory>): Observable<ResponseI<DiscountCategory & Timestamps>> {
        const endpoint = `discounts/categories/${id}`;
        return this.http.put<ResponseI<DiscountCategory & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `discounts/categories/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
