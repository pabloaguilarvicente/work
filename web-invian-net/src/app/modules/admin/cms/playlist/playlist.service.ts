/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpBackend, HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { ResponseI } from '@shared/models/response.models';
import { ClientsService } from '@shared/services/clients.service';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PlaylistService {
    private httpClient: HttpClient;

    /**
     * Constructor
     */
    constructor(
        private http: HttpClient,
        private httpBackend: HttpBackend,
        private clientService: ClientsService
    ) {
        this.httpClient = new HttpClient(this.httpBackend);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    getPlaylist(date: Date, faceId: number): Observable<HttpResponse<Blob>> {
        const clientId = this.clientService.getClientId();
        const parts = this.getDateParts(date);
        const endpoint = `${this.getEndpoint}/${clientId}/player/playlists/${parts.year}/${parts.month}/${parts.day}/${faceId}/playlist_${parts.dateFormatted}_${faceId}.hdp`;

        return this.httpClient.get(BaseUrl.noCache(endpoint), { responseType: 'blob', observe: 'response' });
    }

    getPlaylistHeaders(date: Date, faceId: number): Observable<HttpResponse<void>> {
        const clientId = this.clientService.getClientId();
        const parts = this.getDateParts(date);
        const endpoint = `${this.getEndpoint}/${clientId}/player/playlists/${parts.year}/${parts.month}/${parts.day}/${faceId}/playlist_${parts.dateFormatted}_${faceId}.hdp`;

        return this.httpClient.head<void>(BaseUrl.noCache(endpoint), { observe: 'response' });
    }

    getPlaylog(date: Date, faceId: number, hour: string): Observable<HttpResponse<Blob>> {
        const clientId = this.clientService.getClientId();
        const parts = this.getDateParts(date);
        const endpoint = `${this.getEndpoint}/${clientId}/player/playlogs/${parts.year}/${parts.month}/${parts.day}/${faceId}/playlog_${parts.dateFormatted}_${hour}_${faceId}.hdp`;

        return this.httpClient.get(BaseUrl.noCache(endpoint), { responseType: 'blob', observe: 'response' });
    }

    updatePlaylist<T = any, M = any>(data: M): Observable<ResponseI<T>> {
        const endpoint = `smart_player/licences/playlists`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getDateParts(date: Date): { year: string; month: string; day: string; dateFormatted: string } {
        const dateFormatted = Dates.format(date, DateFormat.DATE_01);
        const dateParts = dateFormatted.split('-').concat(dateFormatted);
        return {
            year: dateParts[0],
            month: dateParts[1],
            day: dateParts[2],
            dateFormatted,
        };
    }

    private get getEndpoint(): string {
        const type = environment.environmentType;

        switch (type) {
            case 'development':
                return environment.baseFileUrl + '/invian-vsp-dev';
            case 'testing':
                return environment.baseFileUrl + '/invian-vsp-test';
            default:
                return environment.baseFileUrl + '/invian-vsp';
        }
    }
}
