/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { TasksActivity } from '@modules/admin/apps/task/settings/general/task/task-details/activities/activities.model';
import { UsersGroups, UsersGroupUser } from '@modules/admin/apps/task/settings/general/users-groups/users-groups';
import { TaskLicence } from '@modules/admin/apps/task/settings/licences/licence.model';
import { WorkOrders } from '@modules/admin/apps/task/work-order-results/work-order-map.model';
import { CampaignsTask, RoutesTask } from '@modules/admin/apps/task/work-orders/work-orders.model';
import { ResponseI } from '@shared/models/response.models';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class WorkOrdersCreationService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    /**
     * get and set loading
     */
    get loading(): boolean {
        return this._loading.getValue();
    }
    set loading(val: boolean) {
        this._loading.next(val);
    }
    get loading$(): Observable<boolean> {
        return this._loading.asObservable();
    }
    private readonly _loading = new BehaviorSubject<boolean>(false);

    /**
     * View Licences
     */
    private _viewLicences = new Subject<string>();
    getViewLicences(): Observable<string> {
        return this._viewLicences.asObservable();
    }
    setViewLicences(value: string): void {
        this._viewLicences.next(value);
    }

    /**
     * WorkOrder
     */
    private workOrderObservable = new Subject<WorkOrders>();
    getWorkOrderObservable(): Observable<WorkOrders> {
        return this.workOrderObservable.asObservable();
    }
    setWorkOrderObservable(data: WorkOrders): void {
        this.workOrderObservable.next(data);
    }

    /**
     * Activities
     */
    private _activities = new Subject<TasksActivity[]>();
    getActivitiesObservable(): Observable<TasksActivity[]> {
        return this._activities.asObservable();
    }
    setActivitiesObservable(value: TasksActivity[]): void {
        this._activities.next(value);
    }

    /**
     * Tasks
     */
    private tasks = new Subject<any[]>();
    getTasksObservable(): Observable<any[]> {
        return this.tasks.asObservable();
    }
    setTasksObservable(value: any[]): void {
        this.tasks.next(value);
    }

    /**
     * Users
     */
    private _users = new Subject<UsersGroupUser[]>();
    getUsersObservable(): Observable<UsersGroupUser[]> {
        return this._users.asObservable();
    }
    setUsersObservable(value: UsersGroupUser[]): void {
        this._users.next(value);
    }

    /**
     * UsersGroups
     */
    private _usersGroups = new Subject<UsersGroups[]>();
    getUsersGroupsObservable(): Observable<UsersGroups[]> {
        return this._usersGroups.asObservable();
    }
    setUsersGroupsObservable(value: UsersGroups[]): void {
        this._usersGroups.next(value);
    }

    /**
     * Units
     */
    private _units = new Subject<TaskLicence[]>();
    getUnitsObservable(): Observable<TaskLicence[]> {
        return this._units.asObservable();
    }
    setUnitsObservable(value: TaskLicence[]): void {
        this._units.next(value);
    }

    /**
     * Routes
     */
    private _routes = new Subject<RoutesTask[]>();
    getRoutesObservable(): Observable<RoutesTask[]> {
        return this._routes.asObservable();
    }
    setRoutesObservable(value: RoutesTask[]): void {
        this._routes.next(value);
    }

    /**
     * Campaigns
     */
    private _campaigns = new Subject<CampaignsTask[]>();
    getCampaignsObservable(): Observable<CampaignsTask[]> {
        return this._campaigns.asObservable();
    }
    setCampaignsObservable(value: CampaignsTask[]): void {
        this._campaigns.next(value);
    }

    /**
     * Complete
     */
    private _complete = new Subject<string>();
    getCompleteStepObservable(): Observable<string> {
        return this._complete.asObservable();
    }
    setCompleteStepObservable(value: string): void {
        this._complete.next(value);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    addWorkOrder(data: any): Observable<ResponseI> {
        const endpoint = 'task/custom/workorders';
        return this.http.post<ResponseI>(endpoint, data);
    }

    uploadWorkOrder(data: any): Observable<ResponseI> {
        const endpoint = `${environment.uploadsUrl}/task/custom/workorders`;
        return this.http.post<ResponseI>(endpoint, data);
    }
}
