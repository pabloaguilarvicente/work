import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Discount, DiscountPayload } from '@modules/admin/settings/general/discounts/discounts.model';
import { QueryParams, TimestampsBy } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class DiscountsService {
    private readonly http = inject(HttpClient);

    get(id: number, params?: QueryParams): Observable<ResponseI<Discount & TimestampsBy>> {
        const endpoint = `discounts/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Discount & TimestampsBy>>(endpoint);
    }

    create(data: Partial<DiscountPayload>): Observable<ResponseI<Discount>> {
        const endpoint = 'discounts';
        return this.http.post<ResponseI<Discount>>(endpoint, data);
    }

    update(id: number, data: Partial<DiscountPayload>): Observable<ResponseI<Discount & TimestampsBy>> {
        const endpoint = `discounts/${id}`;
        return this.http.put<ResponseI<Discount & TimestampsBy>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `discounts/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
