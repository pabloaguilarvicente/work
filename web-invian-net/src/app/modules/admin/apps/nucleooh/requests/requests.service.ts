/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    DistributionCriteriaAddArtsRequests,
    DistributionTypeAddFacesRequest,
    Request,
    RequestArtTemporary,
    RequestFace,
    RequestsAddArtBody,
    RequestSettings,
    RequestsFaceArts,
} from '@modules/admin/apps/nucleooh/requests/requests.model';
import { DistributionCriteriaAddArtsResponse } from '@modules/nucleooh/campaigns/campaigns.models';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { cloneDeep, set } from 'lodash-es';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class RequestsService {
    private request: BehaviorSubject<Request | null> = new BehaviorSubject<Request | null>(null);
    private requestSettings: BehaviorSubject<RequestSettings> = new BehaviorSubject<RequestSettings>({
        mode: 'create',
        editable: {
            basicInformation: true,
            faces: true,
            arts: true,
            distribution: true,
            reports: true,
        },
        fullfilled: {
            basicInformation: false,
            faces: 0,
            arts: 0,
            distribution: false,
            reports: 0,
            notifications: 0,
        },
    });

    private assignedArts: BehaviorSubject<RequestArtTemporary[] | null> = new BehaviorSubject<
        RequestArtTemporary[] | null
    >(null);
    private artAssign: Subject<RequestArtTemporary[]> = new Subject<RequestArtTemporary[]>();
    private artUnassign: Subject<number[]> = new Subject<number[]>();

    private assignedFaces: BehaviorSubject<RequestFace[] | null> = new BehaviorSubject<RequestFace[] | null>(null);
    private facesAssign: Subject<RequestFace[]> = new Subject<RequestFace[]>();
    private facesUnassign: Subject<number[]> = new Subject<number[]>();

    cleanData() {
        this.request.next(null);
        this.requestSettings.next({
            mode: 'create',
            editable: {
                basicInformation: true,
                faces: true,
                arts: true,
                distribution: true,
                reports: true,
            },
            fullfilled: {
                basicInformation: false,
                faces: 0,
                arts: 0,
                distribution: false,
                reports: 0,
                notifications: 0,
            },
        });

        this.assignedArts.next(null);
        this.assignedFaces.next(null);
    }

    //Controllers for faces

    get assignedFacesValue$(): Observable<RequestFace[] | null> {
        return this.assignedFaces.asObservable();
    }

    set assignedFacesNext(value: RequestFace[]) {
        this.assignedFaces.next(value);
    }

    set facesAssignNext(value: RequestFace[]) {
        this.facesAssign.next(value);
    }

    get facesAssign$(): Observable<RequestFace[]> {
        return this.facesAssign.asObservable();
    }

    set facesUnassignNext(value: number[]) {
        this.facesUnassign.next(value);
    }

    get facesUnassign$(): Observable<number[]> {
        return this.facesUnassign.asObservable();
    }

    // Controllers for arts

    get assignedArtsValue$(): Observable<RequestArtTemporary[] | null> {
        return this.assignedArts.asObservable();
    }

    set assignedArtsNext(value: RequestArtTemporary[]) {
        this.assignedArts.next(value);
    }

    set artAssignNext(value: RequestArtTemporary[]) {
        this.artAssign.next(value);
    }

    get artAssign$(): Observable<RequestArtTemporary[]> {
        return this.artAssign.asObservable();
    }

    set artUnassignNext(value: number[]) {
        this.artUnassign.next(value);
    }

    get artUnassign$(): Observable<number[]> {
        return this.artUnassign.asObservable();
    }

    // Controllers for Request

    get requestValue$(): Observable<Request | null> {
        return this.request.asObservable();
    }

    set requestNext(value: Request | null) {
        this.request.next(value);
    }

    // Controllers for Request Settings

    get requestSettingsValue$(): Observable<RequestSettings> {
        return this.requestSettings.asObservable();
    }

    set requestSettingsNext(value: RequestSettings) {
        this.requestSettings.next(value);
    }

    setRequestSettingsByKey(key: string, value: any) {
        const valueRequest = set(cloneDeep(this.requestSettings.value), key, value);
        this.requestSettings.next(valueRequest);
    }

    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getRequestsStatus(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `nucleooh/custom/requests/status${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<ResponseI>>(endpoint);
    }

    getRequests(params?: QueryParams): Observable<PaginatedResponse<Request[]>> {
        const endpoint = `nucleooh/requests${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Request[]>>(endpoint);
    }

    getRequest(id?: any): Observable<ResponseI<Request>> {
        const endpoint = `nucleooh/requests/${id}`;
        return this.http.get<ResponseI<Request>>(endpoint);
    }

    addRequest(data?: any): Observable<ResponseI> {
        const endpoint = 'nucleooh/requests';
        return this.http.post<ResponseI>(endpoint, data);
    }

    editRequest(id: number, data?: any): Observable<ResponseI> {
        const endpoint = `nucleooh/requests/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }

    deleteRequest(id: number): Observable<ResponseI> {
        const endpoint = `nucleooh/requests/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }

    addRequestArtTemporary(data?: any): Observable<ResponseI> {
        const endpoint = 'nucleooh/requests/arts';
        return this.http.post<ResponseI>(endpoint, data);
    }

    getRequestArt(params?: QueryParams): Observable<PaginatedResponse> {
        const endpoint = `nucleooh/requests/arts${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse>(endpoint);
    }

    editRequestArt(id?: number, data?: any): Observable<ResponseI> {
        const endpoint = `nucleooh/requests/arts/${id}`;
        return this.http.put<PaginatedResponse>(endpoint, data);
    }

    deleteRequestArt(id?: number): Observable<ResponseI> {
        const endpoint = `nucleooh/requests/arts/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }

    updateRequest(id: number, data?: any): Observable<ResponseI> {
        const endpoint = `nucleooh/requests/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }

    addRequestCampaign(data: any) {
        const endpoint = 'nucleooh/requests/campaigns';
        return this.http.post<ResponseI>(endpoint, data);
    }

    getRequestsFaces(params?: QueryParams): Observable<PaginatedResponse<RequestFace[]>> {
        const endpoint = `nucleooh/requests/faces${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<RequestFace[]>>(endpoint);
    }

    assignRequestsFaces(data?: any): Observable<ResponseI> {
        const endpoint = 'nucleooh/requests/faces';
        return this.http.post<ResponseI>(endpoint, data);
    }

    deleteRequestFaces(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/requests/faces/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    // Basic HTTP methods for arts assigned to faces
    getNucleoohRequestsFaceArt(params?: QueryParams): Observable<ResponseI<RequestsFaceArts[]>> {
        const endpoint = `nucleooh/requests/faces/arts${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RequestsFaceArts[]>>(endpoint);
    }

    addArtToCampaignFace(
        data: RequestsAddArtBody | RequestsAddArtBody[]
    ): Observable<ResponseI<RequestsFaceArts | RequestsFaceArts[]>> {
        const endpoint = 'nucleooh/requests/faces/arts';
        return this.http.post<ResponseI<RequestsFaceArts | RequestsFaceArts[]>>(endpoint, data);
    }

    deleteCampaignFaceArt(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/requests/faces/arts/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    assignArtToMultipleFaces(
        body: DistributionCriteriaAddArtsRequests
    ): Observable<ResponseI<DistributionCriteriaAddArtsResponse>> {
        const endpoint = 'nucleooh/custom/requests/distribution';
        return this.http.post<ResponseI<DistributionCriteriaAddArtsResponse>>(endpoint, body);
    }

    replaceArtAssignedToFaces(
        campaignId: number,
        body: DistributionCriteriaAddArtsRequests
    ): Observable<ResponseI<DistributionCriteriaAddArtsResponse>> {
        const endpoint = `nucleooh/custom/requests/distribution/${campaignId}`;

        return this.http.put<ResponseI<DistributionCriteriaAddArtsResponse>>(endpoint, body);
    }

    unassignArtToMultipleFaces(
        campaignId: number,
        body: DistributionCriteriaAddArtsRequests
    ): Observable<ResponseI<DistributionCriteriaAddArtsResponse>> {
        const endpoint = `nucleooh/custom/requests/distribution/${campaignId}`;
        return this.http.delete<ResponseI<DistributionCriteriaAddArtsResponse>>(endpoint, {
            body,
        });
    }

    // Basic HTTP methods for reports
    uploadReport(data: FormData): Observable<ResponseI> {
        const endpoint = `${environment.uploadsUrl}/nucleooh/requests/reports`;
        return this.http.post<ResponseI>(endpoint, data);
    }

    editReportLog(id: number, data?: any): Observable<ResponseI> {
        const endpoint = `nucleooh/requests/reports/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }

    deleteReportLog(id: number): Observable<ResponseI> {
        const endpoint = `nucleooh/requests/reports/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }

    assignGroupedFaces(data: DistributionTypeAddFacesRequest): Observable<ResponseI<boolean>> {
        const endpoint = 'nucleooh/requests/faces/indeterminates';
        return this.http.post<ResponseI<boolean>>(endpoint, data);
    }

    addArtsToRequest(data: any): Observable<ResponseI> {
        const endpoint = 'nucleooh/requests/arts';
        return this.http.post<ResponseI>(endpoint, data);
    }
}
