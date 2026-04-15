/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatAccordion, MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianHtmlTranslateDirective } from '@invian/directives/html-translate/html-translate.directive';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { FormInputPermissions } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.model';
import { ApprovalArtsComponent } from '@modules/nucleooh/opportunities/opportunities-elements/flow/approval-arts/approval-arts.component';
import { OpportunityFlowApprovalComponent } from '@modules/nucleooh/opportunities/opportunities-elements/flow/dialogs/approval/approval.component';
import { OpportunityFlowObservationComponent } from '@modules/nucleooh/opportunities/opportunities-elements/flow/dialogs/observation/observation.component';
import { OpportunityFlowRejectionComponent } from '@modules/nucleooh/opportunities/opportunities-elements/flow/dialogs/rejection/rejection.component';
import {
    OpportunityFlow,
    OpportunityFlowForm,
    OpportunityFlowUpdate,
} from '@modules/nucleooh/opportunities/opportunities-elements/flow/opportunities-flow.model';
import { NucleoohOpportunitiesFlowService } from '@modules/nucleooh/opportunities/opportunities-elements/flow/opportunities-flow.service';
import { OpportunitiesService } from '@modules/nucleooh/opportunities/opportunities.service';
import { Opportunity, OpportunitySettings } from '@modules/nucleooh/opportunities/opportunity.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormInputsComponent } from '@shared/components/form-inputs/form-inputs.component';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { ProfileService } from '@shared/services/profile.service';
import { isUndefined, last, set } from 'lodash-es';
import { Observable, Subject, of, takeUntil } from 'rxjs';

@Component({
    selector: 'nucleooh-opportunities-flows',
    templateUrl: './flow.component.html',
    standalone: true,
    imports: [
        NgClass,
        NgTemplateOutlet,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatDividerModule,
        MatExpansionModule,
        TranslateModule,
        InvianTimeAgoPipe,
        InvianDatesPipe,
        InvianMediaFilesComponent,
        InvianHtmlTranslateDirective,
        FormInputsComponent,
        ApprovalArtsComponent,
    ],
})
export class FlowComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();
    public requiredForms = new Set<number>();

    @ViewChild(MatAccordion, {
        static: false,
    })
    public accordion!: MatAccordion;

    public ProcessStatus = ProcessStatus;
    /**
     * Store the last approved step
     */
    public currentStep = -1;
    public permissions: FormInputPermissions = {
        finished_forms: false,
        approval_category: '',
        can_not_approve_reason: '',
        can_not_modifiy_arts_reason: '',
        user_is_creator: false,
        user_can_approve: false,
    };
    /**
     * Current forms being showed
     */
    public flowForms: OpportunityFlowForm[] | null = null;
    /**
     * Store the forms of each step of the flow
     */
    public flowFormsMap = new Map<number, OpportunityFlowForm[]>();
    /**
     * Flows of the opportunity.
     * Each flow represents a step that has to be finalized to approve the opportunity
     */
    public flows: OpportunityFlow[][] = [];
    /**
     * Store whether the forms had been loaded or not
     */
    public lazyLoadingForms: Record<number, boolean> = {};
    public loading: any = {
        flows: true,
        forms: false,
        approve: false,
    };
    public opportunity!: Opportunity;
    /**
     * Map the flow id to the index of the flow in the flows array
     * key: flow id
     * value: number[] = [index of the column, index in the column]
     */
    public opportunityFlowsIdMap = new Map<number, number[]>();
    public opportunitySettings!: OpportunitySettings;

    /**
     * Store the id of the current step being showed
     */
    public viewingFlow = 0;

    get viewFlow(): OpportunityFlow {
        const location = this.opportunityFlowsIdMap.get(this.viewingFlow)!;
        return this.flows[location[0]][location[1]];
    }

    public currentArtsApprovalStatus: ProcessStatus = ProcessStatus.PENDING;

    constructor(
        private oportunitiesFlows: NucleoohOpportunitiesFlowService,
        private opportunityService: OpportunitiesService,
        private profileService: ProfileService,
        private matDialog: MatDialog,
        private translationService: TranslateService
    ) {}

    ngOnInit(): void {
        this.opportunityService.opportunity.pipe(takeUntil(this.onDestroy)).subscribe((opportunity) => {
            if (!opportunity) return;

            if (this.opportunity && this.opportunity.id === opportunity.id) return;

            this.opportunity = opportunity;

            this.loading.flows = true;

            this.oportunitiesFlows
                .getAll({
                    opportunities: this.opportunity.id,
                    paginate: false,
                    sort: {
                        ['opportunity_type_flow.position']: SortDirection.ASC,
                    },
                    fields: [
                        'id',
                        'flow',
                        'closure_category',
                        'opportunity',
                        'opportunity_type_flow',
                        'status',
                        'verified',
                        'updated_at',
                    ],
                })
                .subscribe((response) => {
                    if (response.data.length === 0) {
                        this.loading.flows = false;
                        this.flows = [];
                        return;
                    }

                    this.flows = this.createGraphFromData(response.data);

                    this.flows.forEach((value, columnIndex) => {
                        value.forEach((flow, flowIndex) => {
                            this.opportunityFlowsIdMap.set(flow.id, [columnIndex, flowIndex]);
                        });
                    });

                    for (let i = 0; i < this.flows.length; i++) {
                        if (this.flows[i].some((flow) => flow.status !== ProcessStatus.APPROVED)) {
                            this.currentStep = i;
                            break;
                        }
                    }
                    // If there is no pending flow, the current step is the last one
                    if (this.currentStep === -1) {
                        this.currentStep = this.flows.length;
                        this.viewingFlow = last(last(this.flows))?.id || 0;
                    } else {
                        this.viewingFlow = this.flows[this.currentStep][0].id;
                    }

                    this.loading.flows = false;

                    this.getFormsFlow(this.viewingFlow);
                });
        });

        this.opportunityService.opportunitiesSettings.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.opportunitySettings = settings;
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    public onAllApproved(opportunityFlow: OpportunityFlow): void {
        const location = this.opportunityFlowsIdMap.get(this.viewingFlow)!;
        this.flows[location[0]][location[1]] = {
            ...this.flows[location[0]][location[1]],
            ...opportunityFlow,
        };

        if (this.flows[location[0]].every((flow) => flow.status === ProcessStatus.APPROVED)) {
            this.currentStep++;
        }

        this.loading.approve = false;
    }

    public changeFlowStatus(status: ProcessStatus): void {
        const location = this.opportunityFlowsIdMap.get(this.viewingFlow)!;
        const currentFlow = this.flows[location[0]][location[1]];

        const userHasApprovingCategory = this.profileService.profile.categories.some(
            (category) => category.id === currentFlow.flow.user_category_id
        );

        if (!userHasApprovingCategory) return;

        let dialogRef: MatDialogRef<any> | null = null;

        if (status === ProcessStatus.APPROVED) {
            dialogRef = this.matDialog.open(OpportunityFlowApprovalComponent, {
                maxWidth: '750px',
                width: '100%',
                autoFocus: false,
                panelClass: 'p-0-dialog',
                data: {
                    finishedForms: this.flowForms?.every((form) => form.status !== ProcessStatus.PENDING),
                    flow: currentFlow,
                },
            });
        }

        if (status === ProcessStatus.REJECTED) {
            dialogRef = this.matDialog.open(OpportunityFlowRejectionComponent, {
                maxWidth: '750px',
                width: '100%',
                autoFocus: false,
                panelClass: 'p-0-dialog',
                data: {
                    flow: currentFlow,
                },
            });
        }

        if (status === ProcessStatus.OBSERVED) {
            dialogRef = this.matDialog.open(OpportunityFlowObservationComponent, {
                maxWidth: '750px',
                width: '100%',
                autoFocus: false,
                panelClass: 'p-0-dialog',
                data: {
                    flow: currentFlow,
                },
            });
        }

        if (!dialogRef) return;

        dialogRef.afterClosed().subscribe((response) => {
            if (!response) return;

            this.updateOpportunityFlow(currentFlow.id, location, {
                status: status as 'approved' | 'rejected' | 'observed',
                observation: response.observation,
                closure_categories_id: response.closure_categories_id,
            });
        });
    }

    public onArtApprovalStatusChange(status: ProcessStatus): void {
        if (this.currentArtsApprovalStatus === status) return;

        this.currentArtsApprovalStatus = status;

        if (
            status === ProcessStatus.APPROVED &&
            this.flowForms &&
            this.flowForms.length > 0 &&
            !this.permissions['finished_forms']
        ) {
            return;
        }

        const location = this.opportunityFlowsIdMap.get(this.viewingFlow)!;
        const currentFlow = this.flows[location[0]][location[1]];

        this.flows[location[0]][location[1]] = {
            ...currentFlow,
            status,
        };

        if (this.flows[location[0]].every((flow) => flow.status === ProcessStatus.APPROVED)) {
            this.currentStep++;
        }

        this.recalculateOpportunityStatus();
    }

    private recalculateOpportunityStatus(observation?: string): void {
        const location = this.opportunityFlowsIdMap.get(this.viewingFlow)!;
        const currentStepFlow = this.flows[location[0]];

        if (currentStepFlow.some((flow) => flow.status === ProcessStatus.REJECTED)) {
            this.opportunity = {
                ...this.opportunity,
                status: ProcessStatus.REJECTED,
                observation: observation ?? '',
            };
        } else if (currentStepFlow.some((flow) => flow.status === ProcessStatus.OBSERVED)) {
            this.opportunity = {
                ...this.opportunity,
                status: ProcessStatus.OBSERVED,
                observation: observation ?? '',
            };
        } else if (this.currentStep === this.flows.length) {
            this.opportunity = {
                ...this.opportunity,
                status: ProcessStatus.APPROVED,
                observation: '',
            };
        } else {
            this.opportunity = {
                ...this.opportunity,
                status: ProcessStatus.PENDING,
                observation: '',
            };
        }
        this.opportunityService.opportunity = this.opportunity;
    }

    public onStatusChange(status: ProcessStatus): void {
        const location = this.opportunityFlowsIdMap.get(this.viewingFlow)!;
        this.flows[location[0]][location[1]] = {
            ...this.flows[location[0]][location[1]],
            status: status,
        };

        if (this.flows[location[0]].every((flow) => flow.status === ProcessStatus.APPROVED)) {
            this.currentStep++;
        }

        this.loading.approve = false;
    }

    private updateOpportunityFlow(id: number, location: number[], flow: Partial<OpportunityFlowUpdate>): void {
        this.loading.approve = true;
        this.oportunitiesFlows.update(id, flow).subscribe({
            next: (response) => {
                if (this.accordion) this.accordion.closeAll();

                this.flows[location[0]][location[1]] = response.data;

                if (this.flows[location[0]].every((flow) => flow.status === ProcessStatus.APPROVED)) {
                    this.currentStep++;
                }

                this.loading.approve = false;
            },
        });
    }

    /**
     * Go to given step
     *
     * @param step
     */
    public goToStep(flowId: number): void {
        // Check if the step is valid
        const step = this.opportunityFlowsIdMap.get(flowId)?.[0] ?? -1;
        if (isUndefined(step)) return;
        if (step < 0 || step >= this.flows.length) return;
        // Check if the step is finished
        if (this.currentStep < step) return;

        // Set the current step
        this.viewingFlow = flowId;
        this.getFormsFlow(flowId);
    }

    public onFormOpened(id: number): void {
        this.lazyLoadingForms[id] = true;
    }

    /**
     * After a click on the save button in a form, that component send an event to execute this function
     * in order to determine if all the forms are finalized
     */
    public onFormStatusChange(status: ProcessStatus, formId: number): void {
        const formIndex = this.flowForms?.findIndex((f) => f.id === formId);
        if (isUndefined(formIndex) || !this.flowForms) return;
        set(this.flowForms, `[${formIndex}].status`, status);

        this.checkAllRequiredFormsAreComplete();
    }

    /**
     * Track by function for ngFor loops
     *
     * @param index
     * @param item
     */
    public trackByFn(index: number, item: any): any {
        return item.id || index;
    }

    private checkAllRequiredFormsAreComplete(): void {
        if (!this.flowForms || this.flowForms.length === 0) {
            this.permissions['finished_forms'] = true;
            return;
        }

        this.permissions['finished_forms'] = this.flowForms
            .filter((form) => this.requiredForms.has(form.id))
            .every((form) => form.status === ProcessStatus.COMPLETED);
    }

    private createGraphFromData(data: OpportunityFlow[]): OpportunityFlow[][] {
        const adjacencyList = new Map<number, OpportunityFlow[]>();
        const root: OpportunityFlow[] = [];
        data.forEach((flow) => {
            const dependencies = flow.opportunity_type_flow.dependencies || [];
            if (dependencies.length === 0) {
                root.push(flow);
                return;
            }
            dependencies.forEach((dependency) => {
                if (!adjacencyList.has(dependency)) {
                    adjacencyList.set(dependency, []);
                }
                adjacencyList.get(dependency)?.push(flow);
            });
        });

        if (root.length === 0) {
            console.error('Flows has no root');
            return [];
        }

        const result: OpportunityFlow[][] = [];

        result.push(root);

        while (adjacencyList.size > 0) {
            const key = result[result.length - 1][0].opportunity_type_flow.id;
            const nextLevel: OpportunityFlow[] = adjacencyList.get(key) || [];

            adjacencyList.delete(key);

            if (nextLevel.length === 0) break;
            const nextLevelIndexed = nextLevel.map((flow) => flow);
            result.push(nextLevelIndexed);
            for (let i = 1; i < nextLevel.length; i++) {
                adjacencyList.delete(nextLevel[i].id);
            }
        }

        return result;
    }

    private getFormsFlow(flowId: number): void {
        this.loading.forms = true;
        this.requiredForms = new Set();

        let flowForm$: Observable<ResponseI<OpportunityFlowForm[]>>;

        if (this.flowFormsMap.has(flowId)) {
            flowForm$ = of({
                data: this.flowFormsMap.get(flowId)!,
                error: false,
                message: '',
                code: 0,
            });
        } else {
            flowForm$ = this.oportunitiesFlows.getFlowForms({
                opportunities_flows: flowId,
                sort: {
                    id: SortDirection.DESC,
                },
            });
        }

        flowForm$.subscribe((response) => {
            this.flowFormsMap.set(flowId, response.data);
            this.flowForms = response.data;
            response.data.forEach((form) => {
                if (form.required) {
                    this.requiredForms.add(form.id);
                }
            });
            this.loading.forms = false;
            this.checkAllRequiredFormsAreComplete();
        });
    }
    public computeDisabledReason(): string | null {
        if (this.viewFlow.status === ProcessStatus.APPROVED) {
            return 'flows.is_approved';
        }
        if (this.loading.approve) {
            return 'loading.label';
        }

        if (this.opportunity.status === ProcessStatus.APPROVED) {
            return 'opportunity.already_approved';
        }
        if (this.opportunity.status === ProcessStatus.REJECTED) {
            return 'opportunity.already_rejected';
        }

        if (!this.permissions['user_can_approve'] && !this.permissions['user_is_creator']) {
            return this.translationService.instant('flows.disabled_action', {
                action: this.translationService.instant('flows.actions.fill_form'),
                creator_too: this.translationService.instant('flows.creator_too'),
                value: this.permissions['approval_category'],
            });
        }

        return null;
    }
}
