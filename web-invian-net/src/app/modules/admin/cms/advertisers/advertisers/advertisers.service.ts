import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Advertiser, AdvertiserRequest, Contact } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class AdvertisersService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    private _advertiser: Subject<Advertiser> = new Subject<Advertiser>();

    get advertiser(): Observable<Advertiser> {
        return this._advertiser.asObservable();
    }

    set advertiser(advertiser: Advertiser) {
        this._advertiser.next(advertiser);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    getAdvertiserById(id: number): Observable<ResponseI<Advertiser>> {
        const endpoint = `advertisers/${id}`;
        return this.http.get<ResponseI<Advertiser>>(endpoint);
    }

    getAdvertisers(params?: QueryParams): Observable<ResponseI<Advertiser[]>> {
        const endpoint = `advertisers${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Advertiser[]>>(endpoint);
    }

    addAdvertiser(data: AdvertiserRequest): Observable<ResponseI<Advertiser>> {
        const endpoint = 'advertisers';
        return this.http.post<ResponseI<Advertiser>>(endpoint, data);
    }

    updateAdvertiser(data: AdvertiserRequest, id: number): Observable<ResponseI<Advertiser>> {
        const endpoint = `advertisers/${id}`;
        return this.http.put<ResponseI<Advertiser>>(endpoint, data);
    }

    deleteAdvertiser(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `advertisers/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services for Advertiser Contacts
    // -----------------------------------------------------------------------------------------------------

    addAdvertiserContact(data: Contact): Observable<ResponseI<Contact>> {
        const endpoint = 'advertisers/contacts';
        return this.http.post<ResponseI<Contact>>(endpoint, data);
    }

    getAdvertiserContacts(params?: QueryParams): Observable<PaginatedResponse<Contact[]>> {
        const endpoint = `advertisers/contacts${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Contact[]>>(endpoint);
    }

    updateAdvertiserContact(data: Contact, id: number): Observable<ResponseI<Contact>> {
        const endpoint = `advertisers/contacts/${id}`;
        return this.http.put<ResponseI<Contact>>(endpoint, data);
    }

    deleteAdvertiserContact(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `advertisers/contacts/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services for Advertiser Branding
    // -----------------------------------------------------------------------------------------------------

    uploadAdvertiserLogo(data: FormData): Observable<ResponseI> {
        const endpoint = `${environment.uploadsUrl}/client/advertiser/logo`;
        return this.http.post<ResponseI>(endpoint, data);
    }

    uploadAdvertiserIcon(data: FormData): Observable<ResponseI> {
        const endpoint = `${environment.uploadsUrl}/client/advertiser/icon`;
        return this.http.post<ResponseI>(endpoint, data);
    }
}
