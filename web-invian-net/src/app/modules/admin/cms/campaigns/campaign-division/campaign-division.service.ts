/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { FormControlStatus } from '@angular/forms';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { NotificationData } from '@shared/components/dialogs/notification-dialog/notification-dialog.model';
import { BehaviorSubject, Observable } from 'rxjs';

export interface SubmittedData {
    is_notified: boolean;
    notification: NotificationData | null;
}

@Injectable({
    providedIn: 'root',
})
export class CampaignDivisionService {
    private campaign = new BehaviorSubject<Campaign | null>(null);
    private campaignArts = new BehaviorSubject<any[]>([]);
    private campaignFaces = new BehaviorSubject<any[]>([]);
    private campaignDistribution = new BehaviorSubject<any[]>([]);
    private campaignReports = new BehaviorSubject<any[]>([]);

    private campaignDivisions = new BehaviorSubject<any[]>([]);
    private campaignArtsSelectionMap = new BehaviorSubject<Map<number, number[]>>(new Map<number, number[]>());
    private campaignFacesSelectionMap = new BehaviorSubject<Map<number, number[]>>(new Map<number, number[]>());
    private campaignReportsMap = new BehaviorSubject<Map<number, number[]>>(new Map<number, any[]>());

    private _submitted = new BehaviorSubject<SubmittedData | null>(null);
    private _divisionFormGroupStatus = new BehaviorSubject<FormControlStatus | null>(null);

    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    getCampaign(): Observable<Campaign | null> {
        return this.campaign.asObservable();
    }

    setCampaign(data: Campaign | null): void {
        this.campaign.next(data);
    }

    getCampaignArts(): Observable<any[]> {
        return this.campaignArts.asObservable();
    }

    setCampaignArts(data: any[]): void {
        this.campaignArts.next(data);
    }

    getCampaignFaces(): Observable<any[]> {
        return this.campaignFaces.asObservable();
    }

    setCampaignFaces(data: any[]): void {
        this.campaignFaces.next(data);
    }

    getCampaignDistribution(): Observable<any[]> {
        return this.campaignDistribution.asObservable();
    }

    setCampaignDistribution(data: any[]): void {
        this.campaignDistribution.next(data);
    }

    getCampaignReports(): Observable<any[]> {
        return this.campaignReports.asObservable();
    }

    setCampaignReports(data: any[]): void {
        this.campaignReports.next(data);
    }

    getCampaignDivisions(): Observable<any[]> {
        return this.campaignDivisions.asObservable();
    }

    setCampaignDivisions(data: any[]): void {
        this.campaignDivisions.next(data);
    }

    getCampaignArtsSelectionMap(): Observable<Map<number, number[]>> {
        return this.campaignArtsSelectionMap.asObservable();
    }

    setCampaignArtsSelectionMap(data: Map<number, number[]>): void {
        this.campaignArtsSelectionMap.next(data);
    }

    getCampaignFacesSelectionMap(): Observable<Map<number, number[]>> {
        return this.campaignFacesSelectionMap.asObservable();
    }

    setCampaignFacesSelectionMap(data: Map<number, number[]>): void {
        this.campaignFacesSelectionMap.next(data);
    }

    getCampaignReportsMap(): Observable<Map<number, any>> {
        return this.campaignReportsMap.asObservable();
    }

    setCampaignReportsMap(data: Map<number, any>): void {
        this.campaignReportsMap.next(data);
    }

    get submitted(): Observable<SubmittedData | null> {
        return this._submitted.asObservable();
    }

    set submitted(value: SubmittedData | null) {
        this._submitted.next(value);
    }

    get divisionFormGroupStatus(): Observable<FormControlStatus | null> {
        return this._divisionFormGroupStatus.asObservable();
    }

    set divisionFormGroupStatus(status: FormControlStatus | null) {
        this._divisionFormGroupStatus.next(status);
    }

    clear(): void {
        this.campaign.next(null);
        this.campaignArts.next([]);
        this.campaignFaces.next([]);
        this.campaignDistribution.next([]);

        this.campaignDivisions.next([]);
        this.campaignArtsSelectionMap.next(new Map<number, number[]>());
        this.campaignFacesSelectionMap.next(new Map<number, number[]>());

        this._submitted.next(null);
        this._divisionFormGroupStatus.next(null);
    }
}
