/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable } from '@angular/core';
import { WorkOrders } from '@modules/admin/apps/task/work-order-results/work-order-map.model';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class WorkOrdersDetailsService {
    /**
     * WorkOrderId
     */
    private _workOrderId = new Subject<WorkOrders>();
    getWorkOrderIdObservable(): Observable<WorkOrders> {
        return this._workOrderId.asObservable();
    }
    setWorkOrderIdObservable(value: WorkOrders): void {
        this._workOrderId.next(value);
    }

    /**
     * WorkOrder
     */
    private _workOrder = new Subject<WorkOrders>();
    getWorkOrderObservable(): Observable<WorkOrders> {
        return this._workOrder.asObservable();
    }
    setWorkOrderObservable(value: WorkOrders): void {
        this._workOrder.next(value);
    }

    /**
     * WorkOrderTasks
     */
    private _workOrderTasks = new BehaviorSubject<any>(null);
    getworkOrderTasksObservable(): Observable<any> {
        return this._workOrderTasks.asObservable();
    }
    setworkOrderTasksObservable(value: any): void {
        this._workOrderTasks.next(value);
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
}
