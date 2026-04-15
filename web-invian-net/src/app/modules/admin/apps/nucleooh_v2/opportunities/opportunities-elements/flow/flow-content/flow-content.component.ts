/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, computed, input, OnChanges, OnDestroy, OnInit, signal, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { ApprovalArtsComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/approval-arts/approval-arts.component';
import { FlowResponsiblesDialogComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/flow-content/flow-responsibles-dialog/flow-responsibles-dialog.component';
import {
    OpportunityFlow,
    OpportunityFlowForm,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.model';
import { OpportunitiesFlowService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.service';
import { FlowStepService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/services/flow-step.service';
import {
    FlowMetadata,
    FlowTunnelService,
    FlowTunnelStatus,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/services/flow-tunnel.service';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { FlowApprovalType } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/flows.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormInputsComponent } from '@shared/components/form-inputs/form-inputs.component';
import { objectDiff } from '@shared/functions/map-process';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { cloneDeep, isNil } from 'lodash';
import { filter, map, Observable, of, pairwise, startWith, Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'opportunity-flow-content',
    templateUrl: './flow-content.component.html',
    styleUrls: ['./flow-content.component.scss'],
    imports: [
        MatTooltipModule,
        TranslateModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatButtonModule,
        MatExpansionModule,
        ApprovalArtsComponent,
        FormInputsComponent,
        MatDividerModule,
        MatDialogModule,
    ],
})
export class FlowContentComponent implements OnInit, OnChanges, OnDestroy {
    /**
     * Disabled reason.
     * Currently the only reason is the oportunity is not pending
     */
    public disabledReason = input<string | undefined>(undefined);
    /**
     * Flow data
     */
    public flow = input<OpportunityFlow | undefined>(undefined);
    /**
     * Whether the flow forms are loading
     */
    public loading = signal({
        general: false,
        changingState: false,
    });
    /**
     * Process statuses
     */
    public ProcessStatus = ProcessStatus;

    /**
     * Store the forms of the current flow
     */
    public flowFormsMap: Map<number, OpportunityFlowForm> = new Map<number, OpportunityFlowForm>();
    /**
     * Store the forms that are required
     */
    public requiredForms = new Set<number>();
    /**
     * Store the forms that are not default
     */
    private onDestroy = new Subject<void>();

    public formsDisabledReasons: Record<string, string | undefined> = {
        default: undefined,
        approvalArt: undefined,
    };

    /**
     * Store whether the forms had been loaded or not
     */
    public lazyLoadingForms: Record<number, boolean> = {};

    public FlowApprovalType = FlowApprovalType;

    /**
     * Store the non default forms statuses.
     * Now there is only one
     */
    public nonDefaultFormsStates: Record<FlowApprovalType, ProcessStatus> = {
        [FlowApprovalType.APPROVAL_ART]: ProcessStatus.PENDING,
    };

    /**
     * Store the modified opportunity flow of the non default forms.
     * It just in the case the flow has no forms. Otherwirse, undefined will be stored
     */
    private nonDefaultFormsFlows: Record<FlowApprovalType, OpportunityFlow | undefined> = {
        [FlowApprovalType.APPROVAL_ART]: undefined,
    };

    /**
     * Store the user category name that can complete a form. Store null if the user has the right category
     */
    public onlyThisUserCategoryCanComplete = signal<string | null>(null);

    private canEditArts = signal<boolean>(false);
    public flowResponsable = signal<string | undefined>(undefined);

    public canReplace = computed(() => this.flowResponsable() === undefined || this.canEditArts());

    public isFlowResponsible = signal<any>({});

    /**
     * Constructor
     */
    constructor(
        private opportunitiesFlowService: OpportunitiesFlowService,
        private flowTunnelService: FlowTunnelService,
        private translateService: TranslateService,
        public flowStepService: FlowStepService,
        private opportunitiesService: OpportunitiesService,
        private matDialog: MatDialog
    ) {}

    ngOnInit(): void {
        this.listenMetadata();
        this.listenFlowStateChange();
        this.listenToOpportunitySettings();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['flow'] && changes['flow'].currentValue) {
            if (changes['flow'].currentValue.id !== changes['flow'].previousValue?.id) {
                this.getFormsFlow(this.flow()!.id || 0);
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

    private listenMetadata(): void {
        this.flowTunnelService.metadata
            .pipe(
                takeUntil(this.onDestroy),
                filter((response) => response.listenerId === this.flow()!.id && this.disabledReason() === undefined),
                startWith(undefined),
                pairwise()
            )
            .subscribe(([prev, curr]) => {
                if (!curr) return;
                this.flowResponsable.set(
                    curr.event.approvalCategory.length > 0 ? curr.event.approvalCategory : undefined
                );
                const metadata = curr.event;

                this.isFlowResponsible.set({
                    responsables: {
                        user_category: metadata.approvalCategory,
                        creator_too: metadata.creatorCanApprove,
                    },
                    valid: metadata.canApprove,
                });

                const diff = objectDiff(prev?.event, metadata);

                if (!diff || diff.size === 0) return;

                if (diff.has('disableForLoading')) {
                    this.loading.update((current) => ({
                        ...current,
                        changingState: metadata?.disableForLoading ?? false,
                    }));

                    if (diff.size === 1 && metadata?.disableForLoading) return;
                }

                this.computeFormDisabledReasons(metadata);

                this.onlyThisUserCategoryCanComplete.set(metadata.canApprove ? null : metadata.approvalCategory);
            });
    }

    /**
     * Computes and sets the reasons why forms are disabled based on the provided flow metadata.
     *
     * This method updates the `formsDisabledReasons` property with appropriate messages
     * depending on the user's ability to approve, the current flow status, and approval category.
     * It uses the translation service to localize the messages.
     *
     * @param metadata - The metadata object containing information about the current flow,
     *                   including approval permissions and category.
     */
    private computeFormDisabledReasons(metadata: FlowMetadata): void {
        this.formsDisabledReasons = {
            default: undefined,
            approvalArt: undefined,
        };

        if ([ProcessStatus.REJECTED].includes(this.flow()!.status)) {
            this.formsDisabledReasons = {
                default: this.translateService.instant('flows.only_pending'),
                approvalArt: this.translateService.instant('flows.only_pending'),
            };

            return;
        }

        if ([ProcessStatus.APPROVED].includes(this.flow()!.status)) {
            if (this.flowStepService.userIsEditor) {
                this.formsDisabledReasons = {
                    default: undefined,
                    approvalArt: this.translateService.instant('flows.only_pending'),
                };
                return;
            }

            this.formsDisabledReasons = {
                default: this.translateService.instant('flows.only_pending'),
                approvalArt: this.translateService.instant('flows.only_pending'),
            };

            return;
        }

        if (!metadata.canApprove) {
            if (
                (isNil(metadata.approvalCategory) || metadata.approvalCategory.length === 0) &&
                !this.flow()?.flow.options?.approve_by_creator
            ) {
                this.formsDisabledReasons = {
                    default: this.translateService.instant('flows.nobody_can'),
                    approvalArt: this.translateService.instant('flows.nobody_can'),
                };
                return;
            }

            if (!this.flowStepService.userIsOpportunityCreator) {
                this.formsDisabledReasons = {
                    default: this.translateService.instant('flows.disabled_action', {
                        creator_too: metadata.creatorCanApprove
                            ? this.translateService.instant('flows.creator_too')
                            : '',
                        value: metadata.approvalCategory,
                        action: this.translateService.instant('flows.actions.fill_form'),
                    }),
                    approvalArt: this.translateService.instant('flows.disabled_action', {
                        creator_too: metadata.creatorCanApprove
                            ? this.translateService.instant('flows.creator_too')
                            : '',
                        value: metadata.approvalCategory,
                        action: this.translateService.instant('flows.actions.category_not_match'),
                    }),
                };
                return;
            }

            if (metadata.higherStepThanCurrent) {
                this.formsDisabledReasons['approvalArt'] = this.translateService.instant('flows.approved_all_previous');
                return;
            }

            this.formsDisabledReasons['approvalArt'] = this.translateService.instant('flows.disabled_action', {
                creator_too: metadata.creatorCanApprove ? this.translateService.instant('flows.creator_too') : '',
                value: metadata.approvalCategory,
                action: this.translateService.instant('flows.actions.category_not_match'),
            });
            this.formsDisabledReasons['default'] = undefined;
            return;
        }

        if (metadata.higherStepThanCurrent) {
            this.formsDisabledReasons['approvalArt'] = this.translateService.instant('flows.approved_all_previous');
            return;
        }

        if (!this.flow()) return;

        this.formsDisabledReasons = {
            default: undefined,
            approvalArt: undefined,
        };
    }

    private listenFlowStateChange(): void {
        this.flowTunnelService.flowStateChange
            .pipe(
                takeUntil(this.onDestroy),
                filter((response) => response.listenerId === this.flow()!.id && this.disabledReason() === undefined),
                map((response) => response.event)
            )
            .subscribe((flowStateChange) => {
                if ([ProcessStatus.REJECTED].includes(flowStateChange.status)) {
                    this.formsDisabledReasons = {
                        default: this.translateService.instant('flows.only_pending'),
                        approvalArt: this.translateService.instant('flows.only_pending'),
                    };
                }

                if ([ProcessStatus.APPROVED].includes(this.flow()!.status)) {
                    if (this.flowStepService.userIsEditor) {
                        this.formsDisabledReasons = {
                            default: undefined,
                            approvalArt: this.translateService.instant('flows.only_pending'),
                        };
                        return;
                    }

                    this.formsDisabledReasons = {
                        default: this.translateService.instant('flows.only_pending'),
                        approvalArt: this.translateService.instant('flows.only_pending'),
                    };

                    return;
                }

                if (flowStateChange.status !== ProcessStatus.APPROVED) return;
                Array.from(this.flowFormsMap.keys()).forEach((id) => {
                    this.flowFormsMap.get(id)!.status = ProcessStatus.COMPLETED;
                });

                this.flowFormsMap = cloneDeep(this.flowFormsMap);
            });
    }

    private listenToOpportunitySettings(): void {
        this.opportunitiesService.opportunitiesSettings.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            if (!settings) return;
            if (settings.editable.arts) {
                this.canEditArts.set(true);
            }
        });
    }

    private getFormsFlow(flowId: number): void {
        this.loading.update((state) => ({ ...state, general: true }));
        this.requiredForms = new Set();

        let flowForm$: Observable<ResponseI<OpportunityFlowForm[]>>;

        if (this.flowFormsMap.has(flowId)) {
            flowForm$ = of({
                data: Object.values(this.flowFormsMap),
                error: false,
                message: '',
                code: 0,
            });
        } else {
            flowForm$ = this.opportunitiesFlowService.getFlowForms({
                opportunities_flows: flowId,
                sort: {
                    id: SortDirection.DESC,
                },
            });
        }

        flowForm$.subscribe((response) => {
            response.data.forEach((form) => {
                if (form.required) {
                    this.requiredForms.add(form.id);
                }
                this.flowFormsMap.set(form.id, form);
            });

            this.loading.update((state) => ({ ...state, general: false }));

            if (this.flow()?.flow.approval_type === FlowApprovalType.APPROVAL_ART) {
                return;
            }

            this.emitFlowTunnelStatus();
        });
    }

    /**
     * Emite el estado actual de los formularios de flujo al servicio del túnel de flujo.
     * Este método utiliza la propiedad @property nonDefaultFormsStates para determinar el estado de los formularios que no son predeterminados.
     * Si se añaden nuevos formularios que no sean los predeterminados, se incluirán en el estado emitido.
     */
    private emitFlowTunnelStatus(): void {
        const states: FlowTunnelStatus<OpportunityFlow>[] = [];

        Array.from(this.flowFormsMap.values()).forEach((flowForms: OpportunityFlowForm) => {
            states.push({ required: flowForms.required, status: flowForms.status as ProcessStatus });
        });

        Object.entries(this.nonDefaultFormsStates).forEach(([key, value]) => {
            if (this.flow()?.flow.approval_type !== key) return;

            states.push({
                required: true,
                status: value,
                type: key as FlowApprovalType,
                metadata: this.nonDefaultFormsFlows[key as FlowApprovalType],
            });
        });

        const flowFormsStatus = {
            listenerId: this.flow()!.id,
            event: states,
        };

        this.flowTunnelService.flowFormsStatus = flowFormsStatus;
    }

    /**
     * Cambio de estado de formularios por defecto
     */
    private onDefaultChanged(formId: number, status: ProcessStatus): boolean {
        if (this.flowFormsMap.get(formId)!.status === status) return false;
        this.flowFormsMap.get(formId)!.status = status;
        return true;
    }

    /**
     * Cambio de estado específico para el formulario de aprobación de artes
     */
    private onApprovalArtChanged(status: ProcessStatus): boolean {
        this.nonDefaultFormsStates[FlowApprovalType.APPROVAL_ART] = status;
        return true;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public openDialogToSeeFlowResponsibles(): void {
        this.matDialog.open(FlowResponsiblesDialogComponent, {
            width: '100%',
            maxWidth: '700px',
            maxHeight: '90vh',
            autoFocus: false,
            data: this.flow(),
        });
    }

    public onFormOpened(id: number): void {
        this.lazyLoadingForms[id] = true;
    }

    public onOpportunityFlowChange(flowApprovalType: string, flow: OpportunityFlow): void {
        this.nonDefaultFormsFlows[flowApprovalType as FlowApprovalType] = flow;
    }

    public onFormStatusChange(type: 'default' | 'art_approval', status: ProcessStatus, formId?: number): void {
        let hasChanged = false;

        switch (type) {
            case 'default':
                hasChanged = this.onDefaultChanged(formId!, status);
                break;
            case 'art_approval':
                hasChanged = this.onApprovalArtChanged(status);
                break;
        }

        if (!hasChanged) return;

        // Si es que hubo cambio de estado en el formulario, se emite el nuevo estado al túnel de flujo
        this.emitFlowTunnelStatus();
    }
}
