/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import {
    Component,
    computed,
    effect,
    input,
    OnChanges,
    OnDestroy,
    OnInit,
    signal,
    SimpleChanges,
    WritableSignal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import {
    FlowErrorDialogComponent,
    FlowErrorDialogData,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/flow-header/flow-error-dialog/flow-error-dialog.component';
import {
    everyFormCompleted,
    getStatusChangeDialog,
    needControls,
    summarizeState,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/flow-header/flow-header.helper';
import {
    OpportunityFlow,
    OpportunityFlowUpdate,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.model';
import { OpportunitiesFlowService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.service';
import { FlowStepService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/services/flow-step.service';
import {
    FlowMetadata,
    FlowTunnelEvent,
    FlowTunnelService,
    FlowTunnelStatus,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/services/flow-tunnel.service';
import { CategoriesService } from '@modules/admin/settings/users/categories/categories.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ProfileService } from '@shared/services/profile.service';
import { isEqual, isNil, partition } from 'lodash-es';
import { filter, map, pairwise, startWith, Subject, takeUntil } from 'rxjs';

interface LoadingParams {
    approve: boolean;
    reject: boolean;
    observe: boolean;
    general: boolean;
}

@Component({
    selector: 'opportunity-flow-header',
    templateUrl: './flow-header.component.html',
    imports: [
        NgClass,
        MatTooltipModule,
        TranslateModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatButtonModule,
        InvianMediaFilesComponent,
        InvianTimeAgoPipe,
        InvianDatesPipe,
    ],
})
export class FlowHeaderComponent implements OnInit, OnChanges, OnDestroy {
    /**
     * Store the disabled reason. If there is a reason, then disable.
     */
    public disabledReason = input<string | undefined>(undefined);
    /**
     * Store the current flow
     */
    public flow = input<OpportunityFlow | undefined>(undefined);
    /**
     * Process Status enum
     */
    public ProcessStatus = ProcessStatus;
    /**
     * Store the loading params.The first 3 are for the buttons and the last one for the general loading
     */
    public loading: WritableSignal<LoadingParams> = signal<LoadingParams>({
        approve: false,
        reject: false,
        observe: false,
        general: false,
    });
    /**
     * Check if the state is changing
     */
    public stateIsChanging = computed(() => this.loading().approve || this.loading().reject || this.loading().observe);
    /**
     * Compute the reason to disable the approval arts
     */
    public approvalDisabledReason = computed(() => {
        return (
            this.metadata().canApprove &&
            (!this.requiredAreCompleted() ? this.translateService.instant('forms.not_all_filled') : '')
        );
    });
    /**
     * Compute the reason to disable the actions (Approve, Observe, Reject)
     */
    public actionsDisabledReason = computed(() => {
        if (this.metadata().higherStepThanCurrent) {
            return this.translateService.instant('flows.approved_all_previous');
        }
        if (!this.metadata().canApprove) {
            if (
                (isNil(this.metadata().approvalCategory) || this.metadata().approvalCategory.length === 0) &&
                !this.flow()?.flow.options?.approve_by_creator
            ) {
                return this.translateService.instant('flows.nobody_can');
            }
            return this.translateService.instant('flows.disabled_action', {
                creator_too: this.metadata().creatorCanApprove
                    ? this.translateService.instant('flows.creator_too')
                    : '',
                value: this.metadata().approvalCategory,
                action: this.translateService.instant('flows.actions.category_not_match'),
            });
        }
        return '';
    });
    /**
     * Subject to detect when the component is destroyed
     */
    private onDestroy = new Subject<void>();
    /**
     * Store the metadata
     */
    private metadata = signal<FlowMetadata>({
        higherStepThanCurrent: true,
        canApprove: false,
        approvalCategory: '',
        creatorCanApprove: false,
    });
    /**
     * Check if the user is the creator
     */
    public isCreator = this.flowStepService.userIsOpportunityCreator;
    /**
     * Store the flow form status
     */
    private flowFormStatus: FlowTunnelStatus<OpportunityFlow>[] = [];
    /**
     * Check if the flow needs controls. If the flows does not have an approvel type.
     */
    public needControls = false;
    /**
     * Check if the required forms are completed
     */
    private requiredAreCompleted = signal(false);
    /**
     * Store the observation
     */
    public observation?: string;

    /**
     * Constructor
     */
    constructor(
        private flowStepService: FlowStepService,
        private flowTunnelService: FlowTunnelService,
        private categoryService: CategoriesService,
        private profileService: ProfileService,
        private matDialog: MatDialog,
        private opportunitiesFlowService: OpportunitiesFlowService,
        private translateService: TranslateService
    ) {
        this.handleMetadataChanges();
    }

    ngOnInit(): void {
        this.listenFlowStepChange();
        this.listenFlowFormStatus();
        this.listenFlowStateChange();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['flow'] && changes['flow'].currentValue) {
            if (this.hasToRecomputeMetadata(changes['flow'].previousValue, changes['flow'].currentValue)) {
                this.computeMetadata();
            }
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private handleMetadataChanges(): void {
        effect(
            () => {
                this.flowTunnelService.metadata = {
                    listenerId: this.flow()!.id,
                    event: this.metadata(),
                };

                this.loading.update((current) => ({ ...current, general: false }));
            },
            {
                allowSignalWrites: true,
            }
        );
    }

    /**
     * Listen to the flow step change
     */
    private listenFlowStepChange(): void {
        this.flowStepService.currentStep
            .pipe(
                filter(() => this.metadata().higherStepThanCurrent === true),
                takeUntil(this.onDestroy)
            )
            .subscribe(() => {
                this.metadata.update((current) => ({
                    ...current,
                    higherStepThanCurrent: this.flowStepService.isHigherStepThanCurrent(this.flow()!.id || 0),
                }));
            });
    }

    /**
     * Listen to the flow form status
     */
    private listenFlowFormStatus(): void {
        this.flowTunnelService.flowFormsStatus
            .pipe(
                takeUntil(this.onDestroy),
                filter((response) => {
                    return response.listenerId === this.flow()!.id && this.disabledReason() === undefined;
                }),
                startWith({ event: [], listenerId: undefined }),
                pairwise(),
                map(([previous, current]) => {
                    const customFlowState = this.getCustomFlowState(
                        previous as FlowTunnelEvent<FlowTunnelStatus<OpportunityFlow>[]>,
                        current as FlowTunnelEvent<FlowTunnelStatus<OpportunityFlow>[]>
                    );
                    return {
                        flowFormStatus: current.event,
                        customFlowState: customFlowState,
                    };
                })
            )
            .subscribe(({ flowFormStatus, customFlowState }) => {
                this.flowFormStatus = flowFormStatus;

                this.requiredAreCompleted.set(everyFormCompleted(flowFormStatus));

                this.needControls = needControls(flowFormStatus, customFlowState ?? this.flow()!.status);

                if (this.needControls) return;

                if (!customFlowState) return;

                this.handleEmitFlowStateChange(customFlowState);
            });
    }

    private getCustomFlowState(
        previous: FlowTunnelEvent<FlowTunnelStatus<OpportunityFlow>[]>,
        current: FlowTunnelEvent<FlowTunnelStatus<OpportunityFlow>[]>
    ): ProcessStatus | undefined {
        // Si no hay listener previo o
        // Si el estado actual del flujo no es pendiente
        // no se devuelve un estado personalizado
        if (!previous.listenerId || this.flow()?.status !== ProcessStatus.PENDING) {
            return undefined;
        }

        // Del nuevo dato nos quedamos solo con los formularios que tienen tipo (aprobacion de artes) y se obtiene un array con sus estados
        const currentNonDefaultStatuses = current.event.filter((form) => form.type).map((form) => form.status);

        // Se obtiene el status actual del proceso de los formularios con tipo (aprobacion de artes)
        const customCurrentState = summarizeState(currentNonDefaultStatuses);

        // Si no hay estado actual personalizado, no se devuelve un estado personalizado
        if (!customCurrentState) {
            return undefined;
        }

        // previousDefault = Formularios sin tipo
        // previousNonDefault = Formularios con tipo (aprobacion de artes)
        const [previousDefault, previousNonDefault] = partition(previous.event, (form) => !form.type);

        // Se obtiene el status previo del proceso de los formularios con tipo (aprobacion de artes)
        const customPreviousState = summarizeState(previousNonDefault.map((form) => form.status));

        // Si el estado previo y el actual de los formularios con tipo (aprobacion de artes) son iguales,
        // no se devuelve un estado personalizado
        if (isEqual(customPreviousState, customCurrentState)) {
            return undefined;
        }

        // Si el estado actual de los formularios con tipo (aprobacion de artes) es aprobado y
        // todos los formularios sin tipo están completados,
        // se devuelve un estado personalizado
        if (
            customCurrentState === ProcessStatus.APPROVED &&
            previousDefault.every((form) => form.status === ProcessStatus.COMPLETED)
        ) {
            return customCurrentState;
        }

        // Si el estado actual de los formularios con tipo (aprobacion de artes) es observado, rechazado o pendiente,
        // se devuelve un estado personalizado
        if ([ProcessStatus.OBSERVED, ProcessStatus.REJECTED, ProcessStatus.PENDING].includes(customCurrentState)) {
            return customCurrentState;
        }

        // En cualquier otro caso, no se devuelve un estado personalizado
        return undefined;
    }

    /**
     *  Cambio en los casos:
     *  - Se completan todos los formularios predeterminados y se aprueba un formulario no predeterminado (tiene un tipo).
     *  - Se observa o se rechaza el formulario no predeterminado (tiene un tipo).
     * @param flowFormStatus : FlowTunnelStatus<OpportunityFlow>[]
     * @returns
     */
    private handleEmitFlowStateChange(customState: ProcessStatus): void {
        this.flowTunnelService.flowStateChange = {
            listenerId: this.flow()!.id,
            event: {
                status: customState,
                opportunityFlow: this.flow()!,
            },
        };
    }

    /**
     * Listen to the flow state change
     */
    private listenFlowStateChange(): void {
        this.flowTunnelService.flowStateChange
            .pipe(
                takeUntil(this.onDestroy),
                filter((response) => response.listenerId === this.flow()!.id && this.disabledReason() === undefined),
                map((response) => response.event)
            )
            .subscribe((flowStateChange) => {
                if (flowStateChange.status !== ProcessStatus.APPROVED) return;
                this.observation = flowStateChange.observation;
            });
    }

    /**
     * Used to check if the metadata needs to be re-computed
     * @param previous : Previous flow - used to check if the metadata needs to be re-computed
     * @param current : Current flow - used to check if the metadata needs to be re-computed
     * @returns boolean: true if the metadata needs to be re-computed
     */
    private hasToRecomputeMetadata(previous?: OpportunityFlow, current?: OpportunityFlow): boolean {
        if (!previous || !current) return true;
        return (
            previous.flow.approval_type !== current.flow.approval_type ||
            previous.flow.user_category_id !== current.flow.user_category_id ||
            previous.flow.options?.approve_by_creator !== current.flow.options?.approve_by_creator
        );
    }

    /**
     * Compute the metadata to be sended to the content
     */
    private computeMetadata(): void {
        this.loading.update(() => ({ ...this.loading(), general: true }));
        const blueprint = {
            higherStepThanCurrent: this.flowStepService.isHigherStepThanCurrent(this.flow()!.id || 0),
            canApprove: false,
            approvalCategory: '',
            creatorCanApprove: this.flow()?.flow.options?.approve_by_creator ?? false,
        };

        if (this.isCreator && this.flow()?.flow.options?.approve_by_creator) {
            this.metadata.set({
                ...blueprint,
                canApprove: true,
            });

            return;
        }

        if (this.flow()?.flow.user_category_id) {
            const userCategories = this.profileService.profile.categories.map((category) => category.id);
            const hasCategory = userCategories.includes(this.flow()!.flow.user_category_id!);

            if (hasCategory) {
                this.metadata.set({
                    ...blueprint,
                    canApprove: true,
                });
                return;
            }

            this.categoryService.get(this.flow()!.flow.user_category_id!).subscribe((category) => {
                this.metadata.set({
                    ...blueprint,
                    approvalCategory: category.data.name,
                });
            });
            return;
        }

        this.metadata.set({
            ...blueprint,
            canApprove: false,
        });
    }

    /**
     * Update the opportunity flow, then emit a flow state change
     * @param id : number - Opportunity Flow id
     * @param flow : Partial<OpportunityFlowUpdate> - Flow data
     */
    private updateOpportunityFlow(id: number, flow: Partial<OpportunityFlowUpdate>): void {
        switch (flow.status) {
            case ProcessStatus.APPROVED:
                this.loading.update((current) => ({ ...current, approve: true }));
                break;
            case ProcessStatus.OBSERVED:
                this.loading.update((current) => ({ ...current, observe: true }));
                break;
            case ProcessStatus.REJECTED:
                this.loading.update((current) => ({ ...current, reject: true }));
                break;
            default:
                this.loading.update((current) => ({ ...current, approve: true }));
                break;
        }

        this.flowTunnelService.metadata = {
            listenerId: this.flow()!.id,
            event: {
                ...this.metadata(),
                disableForLoading: true,
            },
        };

        this.opportunitiesFlowService.update(id, flow).subscribe({
            next: (response) => {
                this.flowTunnelService.flowStateChange = {
                    listenerId: this.flow()!.id,
                    event: {
                        opportunityFlow: response.data,
                        status: response.data.status,
                    },
                };

                this.flowTunnelService.metadata = {
                    listenerId: this.flow()!.id,
                    event: {
                        ...this.metadata(),
                        disableForLoading: false,
                    },
                };

                switch (flow.status) {
                    case ProcessStatus.APPROVED:
                        this.loading.update((current) => ({ ...current, approve: false }));
                        break;
                    case ProcessStatus.OBSERVED:
                        this.loading.update((current) => ({ ...current, observe: false }));
                        break;
                    case ProcessStatus.REJECTED:
                        this.loading.update((current) => ({ ...current, reject: false }));
                        break;
                    default:
                        this.loading.update((current) => ({ ...current, approve: false }));
                        break;
                }
            },
            error: (error) => {
                switch (flow.status) {
                    case ProcessStatus.APPROVED:
                        this.loading.update((current) => ({ ...current, approve: false }));
                        break;
                    case ProcessStatus.OBSERVED:
                        this.loading.update((current) => ({ ...current, observe: false }));
                        break;
                    case ProcessStatus.REJECTED:
                        this.loading.update((current) => ({ ...current, reject: false }));
                        break;
                    default:
                        this.loading.update((current) => ({ ...current, approve: false }));
                        break;
                }
                if (error.error.code !== 406) {
                    return;
                }

                this.matDialog.open(FlowErrorDialogComponent, {
                    width: '100%',
                    maxWidth: '1000px',
                    autoFocus: false,
                    data: {
                        faceIds: error.error.data?.units_faces,
                        startDate: this.flow()?.opportunity.start_date,
                        endDate: this.flow()?.opportunity.finish_date,
                        opportunity: this.flow()?.opportunity || 0,
                        error: error,
                    } as FlowErrorDialogData,
                });
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Open the corresponding dialog depending on the flow status, and then update the flow
     * @param status : ProcessStatus - Flow status
     */
    public changeFlowStatus(status: ProcessStatus): void {
        let dialogRef: MatDialogRef<any> | null = null;

        if (status === ProcessStatus.APPROVED && (!this.requiredAreCompleted || !this.metadata().canApprove)) {
            return;
        }

        const dialogComponent = getStatusChangeDialog(status);

        if (!dialogComponent) {
            this.updateOpportunityFlow(this.flow()!.id, {
                status: status as Pick<OpportunityFlowUpdate, 'status'>['status'],
            });
            return;
        }

        dialogRef = this.matDialog.open(dialogComponent, {
            maxWidth: '750px',
            width: '100%',
            autoFocus: false,
            panelClass: 'p-0-dialog',
            data: {
                finishedForms:
                    status === ProcessStatus.APPROVED
                        ? this.flowFormStatus?.every((form) => form.status !== ProcessStatus.PENDING)
                        : undefined,
                flow: this.flow(),
            },
        });

        if (!dialogRef) return;

        dialogRef.afterClosed().subscribe((response) => {
            if (!response) return;

            this.updateOpportunityFlow(this.flow()!.id, {
                status: status as 'approved' | 'rejected' | 'observed' | 'pending',
                observation: response.observation,
                closure_categories_id: response.closure_categories_id,
            });
        });
    }
}
