/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    AddTemporaryArtInput,
    DistributionCriteriaAddArtsRequests,
    DistributionTypeAddFacesRequest,
    RequestSettings,
} from '@modules/admin/apps/nucleooh/requests/requests.model';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import {
    DistributionCriteriaAddArtsResponse,
    DistributionTypeResponse,
    RequestsAddArtBody,
} from '@modules/nucleooh/campaigns/campaigns.models';
import {
    NucleoohRequest,
    NucleoohRequestArtTemporary,
    RequestFace,
    RequestsFaceArts,
} from '@modules/nucleooh/requests/requests.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { cloneDeep, set } from 'lodash-es';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class NucleoohRequestsService {
    // Relation media owner - request
    private multipleRequest = new BehaviorSubject<Record<number, number>>({});
    private request: BehaviorSubject<NucleoohRequest | null> = new BehaviorSubject<NucleoohRequest | null>(null);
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

    private assignedArts: BehaviorSubject<NucleoohRequestArtTemporary[] | null> = new BehaviorSubject<
        NucleoohRequestArtTemporary[] | null
    >(null);
    private artAssign: Subject<NucleoohRequestArtTemporary[]> = new Subject<NucleoohRequestArtTemporary[]>();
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
        this.multipleRequest.next({});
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

    get assignedArtsValue$(): Observable<NucleoohRequestArtTemporary[] | null> {
        return this.assignedArts.asObservable();
    }

    set assignedArtsNext(value: NucleoohRequestArtTemporary[]) {
        this.assignedArts.next(value);
    }

    set artAssignNext(value: NucleoohRequestArtTemporary[]) {
        this.artAssign.next(value);
    }

    get artAssign$(): Observable<NucleoohRequestArtTemporary[]> {
        return this.artAssign.asObservable();
    }

    set artUnassignNext(value: number[]) {
        this.artUnassign.next(value);
    }

    get artUnassign$(): Observable<number[]> {
        return this.artUnassign.asObservable();
    }

    // Controllers for multiple requests

    get multipleRequestValue(): Record<number, number> {
        return this.multipleRequest.value;
    }

    get multipleRequestValue$(): Observable<Record<number, number>> {
        return this.multipleRequest.asObservable();
    }

    getMultipleRequestValue(): number[] {
        return Object.values(this.multipleRequest.value);
    }

    getMultipleMediaOwners(): number[] {
        return Object.keys(this.multipleRequest.value).map((key) => parseInt(key, 10));
    }

    set multipleRequestNext(value: Record<number, number>) {
        this.multipleRequest.next(value);
    }

    // Controllers for NucleoohRequest

    get requestValue$(): Observable<NucleoohRequest | null> {
        return this.request.asObservable();
    }

    set requestNext(value: NucleoohRequest) {
        this.request.next(value);
    }

    // Controllers for NucleoohRequest Settings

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
        const endpoint = `nucleooh/advertisers/custom/requests/status${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<ResponseI>>(endpoint);
    }

    getRequests(params?: QueryParams): Observable<PaginatedResponse<NucleoohRequest[]>> {
        const endpoint = `nucleooh/advertisers/requests${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<NucleoohRequest[]>>(endpoint);
    }

    getRequest(id?: any): Observable<ResponseI<NucleoohRequest>> {
        const endpoint = `nucleooh/advertisers/requests/${id}`;
        return this.http.get<ResponseI<NucleoohRequest>>(endpoint);
    }

    addRequest(data?: any): Observable<ResponseI<NucleoohRequest>> {
        const endpoint = 'nucleooh/advertisers/requests';
        return this.http.post<ResponseI<NucleoohRequest>>(endpoint, data);
    }

    editRequest(id: number, data?: any): Observable<ResponseI<NucleoohRequest>> {
        const endpoint = `nucleooh/advertisers/requests/${id}`;
        return this.http.put<ResponseI<NucleoohRequest>>(endpoint, data);
    }

    deleteRequest(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/advertisers/requests/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    addRequestArtTemporary(data?: AddTemporaryArtInput): Observable<ResponseI> {
        const endpoint = 'nucleooh/advertisers/requests/arts';
        return this.http.post<ResponseI>(endpoint, data);
    }

    getRequestArt(params?: QueryParams): Observable<PaginatedResponse<NucleoohRequestArtTemporary[]>> {
        const endpoint = `nucleooh/advertisers/requests/arts${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<NucleoohRequestArtTemporary[]>>(endpoint);
    }

    // TODO: Review this method
    addRequestArt(params?: any): Observable<ResponseI> {
        const endpoint = `nucleooh/advertisers/requests/arts${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    editRequestArt(id?: number, data?: any): Observable<ResponseI> {
        const endpoint = `nucleooh/advertisers/requests/arts/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }

    deleteRequestArt(id?: number): Observable<ResponseI> {
        const endpoint = `nucleooh/advertisers/requests/arts/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }

    updateRequest(id: number, data?: any): Observable<ResponseI<NucleoohRequest>> {
        const endpoint = `nucleooh/advertisers/requests/${id}`;
        return this.http.put<ResponseI<NucleoohRequest>>(endpoint, data);
    }

    addRequestCampaign(data: any) {
        const endpoint = 'nucleooh/advertisers/requests/campaigns';
        return this.http.post<ResponseI>(endpoint, data);
    }

    //HTTP methods for faces requests
    getRequestsFaces(params?: QueryParams): Observable<PaginatedResponse<RequestFace[]>> {
        const endpoint = `nucleooh/advertisers/requests/faces${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<RequestFace[]>>(endpoint);
    }

    getUnassignedRequestsFaces(params?: QueryParams): Observable<PaginatedResponse<Face[]>> {
        const endpoint = `nucleooh/advertisers/units/faces${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Face[]>>(endpoint);
    }

    assignRequestsFaces(data?: any): Observable<ResponseI> {
        const endpoint = 'nucleooh/advertisers/requests/faces';
        return this.http.post<ResponseI>(endpoint, data);
    }

    deleteRequestFaces(id: number) {
        const endpoint = `nucleooh/advertisers/requests/faces/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }

    // Basic HTTP methods for arts assigned to faces
    getNucleoohRequestsFaceArt(params?: QueryParams): Observable<ResponseI<RequestsFaceArts[]>> {
        const endpoint = `nucleooh/advertisers/requests/faces/arts${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RequestsFaceArts[]>>(endpoint);
    }

    addArtToCampaignFace(
        data: RequestsAddArtBody | RequestsAddArtBody[]
    ): Observable<ResponseI<RequestsFaceArts | RequestsFaceArts[]>> {
        const endpoint = 'nucleooh/advertisers/requests/faces/arts';
        return this.http.post<ResponseI<RequestsFaceArts | RequestsFaceArts[]>>(endpoint, data);
    }

    deleteCampaignFaceArt(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/advertisers/requests/faces/arts/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    assignArtToMultipleFaces(
        body: DistributionCriteriaAddArtsRequests
    ): Observable<ResponseI<DistributionCriteriaAddArtsResponse>> {
        const endpoint = 'nucleooh/advertisers/custom/requests/distribution';
        return this.http.post<ResponseI<DistributionCriteriaAddArtsResponse>>(endpoint, body);
    }

    replaceArtAssignedToFaces(
        campaignId: number,
        body: DistributionCriteriaAddArtsRequests
    ): Observable<ResponseI<DistributionCriteriaAddArtsResponse>> {
        const endpoint = `nucleooh/advertisers/custom/requests/distribution/${campaignId}`;

        return this.http.put<ResponseI<DistributionCriteriaAddArtsResponse>>(endpoint, body);
    }

    unassignArtToMultipleFaces(
        campaignId: number,
        body: DistributionCriteriaAddArtsRequests
    ): Observable<ResponseI<DistributionCriteriaAddArtsResponse>> {
        const endpoint = `nucleooh/advertisers/custom/requests/distribution/${campaignId}`;
        return this.http.delete<ResponseI<DistributionCriteriaAddArtsResponse>>(endpoint, {
            body,
        });
    }

    assignGroupedFaces(data: DistributionTypeAddFacesRequest): Observable<ResponseI> {
        const endpoint = 'custom/requests/faces/indeterminates';
        return this.http.post<ResponseI<DistributionTypeResponse[]>>(endpoint, data);
    }

    // Basic HTTP methods for reports
    uploadReport(data: FormData): Observable<ResponseI> {
        const endpoint = `${environment.uploadsUrl}/nucleooh/advertisers/requests/reports`;
        return this.http.post<ResponseI>(endpoint, data);
    }

    editReportLog(id: number, data?: any): Observable<ResponseI> {
        const endpoint = `nucleooh/advertisers/requests/reports/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }

    deleteReportLog(id: number): Observable<ResponseI> {
        const endpoint = `nucleooh/advertisers/requests/reports/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }
}
