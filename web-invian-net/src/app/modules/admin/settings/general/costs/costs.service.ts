import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Costs, CostsPayload } from '@modules/admin/settings/general/costs/costs.model';
import { QueryParams, TimestampsBy } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CostsService {
    private http = inject(HttpClient);

    private costs: BehaviorSubject<Costs | null> = new BehaviorSubject<Costs | null>(null);

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    // Controllers form Costs
    get costsValue$(): Observable<Costs | null> {
        return this.costs.asObservable();
    }

    set costsNext(value: Costs | null) {
        this.costs.next(value);
    }

    public cleanData(): void {
        this.costs.next(null);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    get(id: number, params?: QueryParams): Observable<ResponseI<Costs & TimestampsBy>> {
        const endpoint = `costs/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Costs & TimestampsBy>>(endpoint);
    }

    create(data: CostsPayload): Observable<ResponseI<Costs>> {
        const endpoint = 'costs';
        return this.http.post<ResponseI<Costs>>(endpoint, data);
    }

    update(id: number, data: CostsPayload): Observable<ResponseI<Costs & TimestampsBy>> {
        const endpoint = `costs/${id}`;
        return this.http.put<ResponseI<Costs & TimestampsBy>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `costs/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
