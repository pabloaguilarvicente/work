import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { LiveLicence } from '@modules/admin/apps/live/settings/licences/licences.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { BehaviorSubject, Observable } from 'rxjs';
import { LiveStatusGrouped } from './status.model';

@Injectable({
    providedIn: 'root',
})
export class StatusService {
    private liveFaces: BehaviorSubject<LiveLicence[]> = new BehaviorSubject<LiveLicence[]>([]);
    private loadingFaces: BehaviorSubject<boolean> = new BehaviorSubject<boolean>(true);
    private selectedLiveFaces: BehaviorSubject<Map<number, LiveLicence> | null> = new BehaviorSubject<Map<
        number,
        LiveLicence
    > | null>(null);

    constructor(private http: HttpClient) {}

    get liveFaces$() {
        return this.liveFaces.asObservable();
    }

    get selectedLiveFaces$() {
        return this.selectedLiveFaces.asObservable();
    }

    get loadingFaces$() {
        return this.loadingFaces.asObservable();
    }

    setLiveFaces(liveFaces: LiveLicence[]) {
        this.liveFaces.next(liveFaces);
    }

    setSelectedLiveFaces(selectedLiveFaces: Map<number, LiveLicence> | null) {
        this.selectedLiveFaces.next(selectedLiveFaces);
    }

    setLoadingFaces(loadingFaces: boolean) {
        this.loadingFaces.next(loadingFaces);
    }

    getLiveCounter(params?: QueryParams): Observable<ResponseI<LiveStatusGrouped[]>> {
        const endpoint = `live/licences/status/grouped${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<LiveStatusGrouped[]>>(endpoint);
    }
}
