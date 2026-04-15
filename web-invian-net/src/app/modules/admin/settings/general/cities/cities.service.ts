import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { City, CityRequest } from '@modules/admin/settings/general/cities/cities.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CitiesService {
    constructor(private http: HttpClient) {}

    /**
     * @deprecated use getAll instead
     */
    getCities(params?: QueryParams): Observable<ResponseI<(City & Timestamps)[]>> {
        const endpoint = `l10n/cities${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(City & Timestamps)[]>>(endpoint);
    }

    getAll(params?: QueryParams): Observable<ResponseI<(City & Timestamps)[]>> {
        const endpoint = `l10n/cities${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(City & Timestamps)[]>>(endpoint);
    }

    get(id: number, params?: QueryParams): Observable<ResponseI<City & Timestamps>> {
        const endpoint = `l10n/cities/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<City & Timestamps>>(endpoint);
    }

    create(data: CityRequest): Observable<ResponseI<City & Timestamps>> {
        const endpoint = 'l10n/cities';
        return this.http.post<ResponseI<City & Timestamps>>(endpoint, data);
    }

    update(id: number, data: CityRequest): Observable<ResponseI<City & Timestamps>> {
        const endpoint = `l10n/cities/${id}`;
        return this.http.put<ResponseI<City & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI> {
        const endpoint = `l10n/cities/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }

    getNucleoohAll(params?: QueryParams): Observable<ResponseI<(City & Timestamps)[]>> {
        const endpoint = `nucleooh/v2/advertiser/l10n/cities${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(City & Timestamps)[]>>(endpoint);
    }
}
