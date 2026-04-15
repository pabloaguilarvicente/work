import { Injectable } from '@angular/core';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { FlowApprovalType } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/flows.model';
import { Observable, Subject } from 'rxjs';
import { OpportunityFlow } from '../opportunities-flow.model';

export interface FlowMetadata {
    higherStepThanCurrent: boolean;
    canApprove: boolean;
    approvalCategory: string;
    creatorCanApprove: boolean;
    disableForLoading?: boolean;
}

export interface FlowTunnelStatus<T> {
    required: boolean;
    status: ProcessStatus;
    type?: FlowApprovalType;
    metadata?: T;
}

export interface FlowStatusChangeEvent {
    opportunityFlow: OpportunityFlow;
    status: ProcessStatus;
    observation?: string;
}

export interface FlowTunnelEvent<T> {
    listenerId: number;
    event: T;
}

@Injectable({
    providedIn: 'root',
})
export class FlowTunnelService {
    /**
     * Flow forms status
     * pending: Means that all forms are pending
     * completed: Means that all forms are completed and its waiting for an action
     * other: Modified the status of the flow
     */
    private flowFormsStatus$ = new Subject<FlowTunnelEvent<FlowTunnelStatus<OpportunityFlow>[]>>();

    /**
     * Get flow forms status
     * Used by:
     *  - Flow Header Component
     */
    public get flowFormsStatus(): Observable<FlowTunnelEvent<FlowTunnelStatus<OpportunityFlow>[]>> {
        return this.flowFormsStatus$.asObservable();
    }

    /**
     * Set flow forms status
     * Used by:
     *  - Flow Content Component
     */
    public set flowFormsStatus(flowForms: FlowTunnelEvent<FlowTunnelStatus<OpportunityFlow>[]>) {
        this.flowFormsStatus$.next(flowForms);
    }

    private metadata$ = new Subject<FlowTunnelEvent<FlowMetadata>>();

    public get metadata(): Observable<FlowTunnelEvent<FlowMetadata>> {
        return this.metadata$.asObservable();
    }

    public set metadata(metadata: FlowTunnelEvent<FlowMetadata>) {
        this.metadata$.next(metadata);
    }

    private flowStateChange$ = new Subject<FlowTunnelEvent<FlowStatusChangeEvent>>();

    public get flowStateChange(): Observable<FlowTunnelEvent<FlowStatusChangeEvent>> {
        return this.flowStateChange$.asObservable();
    }

    public set flowStateChange(flow: FlowTunnelEvent<FlowStatusChangeEvent>) {
        this.flowStateChange$.next(flow);
    }
}
