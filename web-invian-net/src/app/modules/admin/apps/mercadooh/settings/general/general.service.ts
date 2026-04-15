/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GeneralSettingsMercadoohService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    /**
     * Mercadooh Services
     */

    getSettings<T>(): Observable<ResponseI<T>> {
        const endpoint = 'mercadooh';
        return this.http.get<ResponseI<T>>(endpoint);
    }

    editSettings<T, M = any>(id: number, data: M): Observable<ResponseI<T>> {
        const endpoint = `mercadooh/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    getPlatformSettings<T = any>(): Observable<ResponseI<T>> {
        const endpoint = 'mercadooh/platforms';
        return this.http.get<ResponseI<T>>(endpoint);
    }

    editPlatformSettings<T = any, M = any>(id: number, data: M): Observable<ResponseI<T>> {
        const endpoint = `mercadooh/platforms/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    addPlatformSettings<T = any, M = any>(data: M): Observable<ResponseI<T>> {
        const endpoint = 'mercadooh/platforms';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    /**
     * Brand Services
     */

    uploadClientLogo<T = any, M = any>(data: M): Observable<ResponseI<T>> {
        const endpoint = `${environment.uploadsUrl}/clients/brand/mercadooh/logo`;
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    uploadClientIcon<T = any, M = any>(data: M): Observable<ResponseI<T>> {
        const endpoint = `${environment.uploadsUrl}/clients/brand/mercadooh/icon`;
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    uploadCarouselImage<T = any, M = any>(data: M): Observable<ResponseI<T>> {
        const endpoint = `${environment.uploadsUrl}/mercadooh/config/images/carousel`;
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    uploadClientPreview<M = any>(data: M): Observable<ResponseI> {
        const endpoint = `${environment.uploadsUrl}/clients/brand/mercadooh/preview`;
        return this.http.post<ResponseI>(endpoint, data);
    }

    uploadStepImage<T = any, M = any>(data: M): Observable<ResponseI<T>> {
        const endpoint = `${environment.uploadsUrl}/mercadooh/config/images/step`;
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    uploadExperienceImage<T, M = any>(data: M): Observable<ResponseI> {
        const endpoint = `${environment.uploadsUrl}/mercadooh/config/images/experience`;
        return this.http.post<ResponseI<T>>(endpoint, data);
    }
}
