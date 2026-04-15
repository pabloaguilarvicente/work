import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    DiscountTier,
    DiscountTierPayload,
} from '@modules/admin/settings/general/discounts/discounts-details/tiers/discount-tiers.model';
import { QueryParams, TimestampsBy } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class DiscountTiersService {
    private readonly http = inject(HttpClient);

    getAll(params?: QueryParams): Observable<PaginatedResponse<(DiscountTier & TimestampsBy)[]>> {
        const endpoint = `discounts/tiers${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<(DiscountTier & TimestampsBy)[]>>(endpoint);
    }

    create(data: Partial<DiscountTierPayload>): Observable<ResponseI<DiscountTier>> {
        const endpoint = 'discounts/tiers';
        return this.http.post<ResponseI<DiscountTier>>(endpoint, data);
    }

    update(id: number, data: Partial<DiscountTierPayload>): Observable<ResponseI<DiscountTier & TimestampsBy>> {
        const endpoint = `discounts/tiers/${id}`;
        return this.http.put<ResponseI<DiscountTier & TimestampsBy>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `discounts/tiers/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
