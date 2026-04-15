import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { ClientCategory } from '@modules/admin/settings/users/categories/categories.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { ProfileService } from '@shared/services/profile.service';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CategoriesService {
    /**
     * constructor
     */
    constructor(
        private http: HttpClient,
        private profileService: ProfileService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    getClientId(): number {
        return this.profileService.profile.client!.id;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    /**
     * @deprecated use getAll instead
     */
    getCategories(params?: QueryParams): Observable<ResponseI<(ClientCategory & Timestamps)[]>> {
        const endpoint = `clients/${this.getClientId()}/categories${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(ClientCategory & Timestamps)[]>>(endpoint);
    }

    getAll(params?: QueryParams): Observable<ResponseI<(ClientCategory & Timestamps)[]>> {
        const endpoint = `clients/${this.getClientId()}/categories${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(ClientCategory & Timestamps)[]>>(endpoint);
    }

    /**
     * @deprecated use get instead
     */
    getCategory(id: number): Observable<ResponseI<ClientCategory & Timestamps>> {
        const endpoint = `clients/${this.getClientId()}/categories/${id}`;
        return this.http.get<ResponseI<ClientCategory & Timestamps>>(endpoint);
    }

    get(id: number): Observable<ResponseI<ClientCategory & Timestamps>> {
        const endpoint = `clients/${this.getClientId()}/categories/${id}`;
        return this.http.get<ResponseI<ClientCategory & Timestamps>>(endpoint);
    }

    create(data: ClientCategory): Observable<ResponseI<ClientCategory & Timestamps>> {
        const endpoint = `clients/${this.getClientId()}/categories`;
        return this.http.post<ResponseI<ClientCategory & Timestamps>>(endpoint, data);
    }

    update(data: ClientCategory, id: number): Observable<ResponseI<ClientCategory & Timestamps>> {
        const endpoint = `clients/${this.getClientId()}/categories/${id}`;
        return this.http.put<ResponseI<ClientCategory & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `clients/${this.getClientId()}/categories/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
