/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Person } from '@shared/models/person.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PersonService {
    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    getPerson<T>(id: number): Observable<ResponseI<T>> {
        const endpoint = `persons/${id}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }

    getPersons(params?: QueryParams): Observable<ResponseI<Person[]>> {
        const endpoint = `persons${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Person[]>>(endpoint);
    }

    updatePerson<T, M = any>(id: number, data: M): Observable<ResponseI<T>> {
        const endpoint = `persons/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    changePassword<T, M = any>(personId: number, userId: number, data: M): Observable<ResponseI<T>> {
        const endpoint = `persons/${personId}/users/${userId}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    uploadPhoto<T>(data: FormData): Observable<ResponseI<T>> {
        const endpoint = `${environment.uploadsUrl}/clients/users`;
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Nucleooh Services
    // -----------------------------------------------------------------------------------------------------

    getNucleoohPerson(id: number): Observable<ResponseI<Person>> {
        const endpoint = `nucleooh/advertisers/persons/${id}`;
        return this.http.get<ResponseI<Person>>(endpoint);
    }

    updateNucleoohPerson<T, M = any>(id: number, data: M): Observable<ResponseI<T>> {
        const endpoint = `nucleooh/advertisers/persons/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    changeNucleoohPassword<T, M = any>(personId: number, userId: number, data: M): Observable<ResponseI<T>> {
        const endpoint = `nucleooh/advertisers/persons/${personId}/users/${userId}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }
}
