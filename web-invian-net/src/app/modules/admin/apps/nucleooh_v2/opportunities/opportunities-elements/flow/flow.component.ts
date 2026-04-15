import { NgClass } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatDividerModule } from '@angular/material/divider';
import { MatAccordion, MatExpansionModule } from '@angular/material/expansion';
import { InvianHtmlTranslateDirective } from '@invian/directives/html-translate/html-translate.directive';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { FlowContentComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/flow-content/flow-content.component';
import { FlowHeaderComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/flow-header/flow-header.component';
import { FlowSidebarComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/flow-sidebar/flow-sidebar.component';
import { OpportunityFlow } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.model';
import { OpportunitiesFlowService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.service';
import {
    createGraphFromData,
    findPositionById,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunity-flows.helper';
import { FlowTunnelService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/services/flow-tunnel.service';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { isFuture } from 'date-fns';
import { Subject, map, takeUntil } from 'rxjs';

@Component({
    selector: 'opportunities-flows',
    templateUrl: './flow.component.html',
    imports: [
        NgClass,
        MatDividerModule,
        MatAccordion,
        MatExpansionModule,
        TranslateModule,
        InvianHtmlTranslateDirective,
        // Components
        FlowSidebarComponent,
        FlowHeaderComponent,
        FlowContentComponent,
    ],
})
export class FlowComponent implements OnInit, OnDestroy {
    /**
     * Destroy observable
     */
    private onDestroy = new Subject<void>();

    /**
     * Flows of the opportunity.
     * Each flow represents a step that has to be finalized to approve the opportunity
     */
    public flows: OpportunityFlow[][] = [];

    public loading = true;

    public activeFlows: Map<number, OpportunityFlow> = new Map<number, OpportunityFlow>();

    public opportunity!: Opportunity;

    public activeFlowId: number | null = null;

    /**
     * Constructor
     */
    constructor(
        private opportunitiesFlowService: OpportunitiesFlowService,
        private opportunitiesService: OpportunitiesService,
        private flowTunnelService: FlowTunnelService
    ) {}

    ngOnInit(): void {
        this.onOpportunity();
        this.onFlowStateChange();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private onOpportunity(): void {
        this.opportunitiesService.opportunity.pipe(takeUntil(this.onDestroy)).subscribe((opportunity) => {
            if (!opportunity) return;

            if (this.opportunity?.id !== opportunity?.id) {
                this.getOpportunityFlows(opportunity.id);
            }

            this.opportunity = opportunity;
        });
    }

    private getOpportunityFlows(opportunityId: number): void {
        this.loading = true;
        const params = {
            fields: [
                'id',
                'flow',
                'closure_category',
                'opportunity',
                'opportunity_type_flow',
                'status',
                'verified',
                'updated_at',
                'dependencies',
            ],
            sort: { ['opportunity_type_flow.position']: SortDirection.ASC },
            paginate: false,
            opportunities: opportunityId,
        };
        this.opportunitiesFlowService.getAll(params).subscribe({
            next: (response) => {
                if (response.data.length === 0) {
                    this.loading = false;
                    this.flows = [];
                    return;
                }

                this.flows = createGraphFromData(response.data);

                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private onFlowStateChange(): void {
        this.flowTunnelService.flowStateChange
            .pipe(
                takeUntil(this.onDestroy),
                map((response) => response.event)
            )
            .subscribe((flowStateChange) => {
                const flow = findPositionById(this.flows, flowStateChange.opportunityFlow.id);

                if (!flow) return;

                this.flows[flow[0]][flow[1]] = {
                    ...this.flows[flow[0]][flow[1]],
                    status: flowStateChange.status,
                    verified: flowStateChange.opportunityFlow.verified,
                    updated_at: this.computeUpdatedAt(flowStateChange.opportunityFlow),
                };

                this.activeFlows.set(flowStateChange.opportunityFlow.id, this.flows[flow[0]][flow[1]]);

                this.opportunitiesService.opportunity = {
                    ...this.opportunity,
                    observation: flowStateChange.observation ?? '',
                    status: flowStateChange.status,
                };
            });
    }

    private computeUpdatedAt(flow: OpportunityFlow): string {
        if (!flow.verified?.at) return Dates.format(new Date(), DateFormat.DATETIME_01);
        const updatedAtInAPI = new Date(flow.verified.at);
        if (isFuture(updatedAtInAPI)) return Dates.format(new Date(), DateFormat.DATETIME_01);
        return flow.verified.at;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onFlowChange(opportunityFlowId: number): void {
        // Get the position because in the future we may need to set the active flow in
        // an specific position, so the scroll can work correctly.
        // Currently there is no scroll
        const flow = findPositionById(this.flows, opportunityFlowId);

        if (!flow) return;
        this.activeFlowId = opportunityFlowId;
        this.activeFlows.set(opportunityFlowId, this.flows[flow[0]][flow[1]]);
    }

    public computeDisabledReason(): string | undefined {
        if (this.loading) {
            return 'loading.label';
        }

        if (this.opportunity.status === ProcessStatus.APPROVED) {
            return 'opportunity.already_approved';
        }

        if (this.opportunity.status === ProcessStatus.REJECTED) {
            return 'opportunity.already_rejected';
        }

        if (this.opportunity.status === ProcessStatus.EXPIRED) {
            return 'opportunity.already_expired';
        }

        return undefined;
    }
}
