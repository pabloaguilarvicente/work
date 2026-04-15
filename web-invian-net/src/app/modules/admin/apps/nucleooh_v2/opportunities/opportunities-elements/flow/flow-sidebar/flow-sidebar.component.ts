import { NgClass } from '@angular/common';
import {
    AfterViewInit,
    Component,
    ElementRef,
    input,
    OnChanges,
    OnDestroy,
    OnInit,
    output,
    QueryList,
    SimpleChanges,
    ViewChild,
    ViewChildren,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { OpportunityFlow } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.model';
import { findPositionById } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunity-flows.helper';
import { FlowStepService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/services/flow-step.service';
import {
    FlowStatusChangeEvent,
    FlowTunnelService,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/services/flow-tunnel.service';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { FlowApprovalType } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/flows.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ProfileService } from '@shared/services/profile.service';
import { last } from 'lodash-es';
import { map, Subject, take, takeUntil } from 'rxjs';

@Component({
    selector: 'opportunity-flow-sidebar',
    standalone: true,
    imports: [
        NgClass,
        MatTooltipModule,
        TranslateModule,
        MatIconModule,
        InvianMediaFilesComponent,
        InvianTimeAgoPipe,
        InvianDatesPipe,
        InvianCallbackPipe,
    ],
    templateUrl: './flow-sidebar.component.html',
})
export class FlowSidebarComponent implements OnInit, OnChanges, OnDestroy, AfterViewInit {
    public readonly flows = input<OpportunityFlow[][] | undefined>(undefined);
    public currentStep = 0;
    public ProcessStatus = ProcessStatus;
    public currentFlow?: number;
    public flowChange = output<number>();

    // Referencias para el scroll
    @ViewChild('scrollContainer') scrollContainer!: ElementRef<HTMLElement>;
    @ViewChildren('flowStep') flowSteps!: QueryList<ElementRef<HTMLElement>>;

    private onDestroy = new Subject<void>();

    public isCreator = this.flowStepService.userIsOpportunityCreator;

    private hasChangeArtPermission = false;
    private opportunity: Opportunity | null = null;

    /**
     * Constructor
     */
    constructor(
        private flowStepService: FlowStepService,
        private flowTunnelService: FlowTunnelService,
        private opportunitiesService: OpportunitiesService,
        private profileService: ProfileService,
        private translateService: TranslateService
    ) {}

    ngOnInit(): void {
        this.listenFlowStateChange();

        this.opportunitiesService.opportunity.pipe(take(1)).subscribe((opportunity) => {
            this.opportunity = opportunity;

            if (!opportunity) return;

            this.flowStepService.checkOpportunityCreator(opportunity);
            this.isCreator = this.flowStepService.userIsOpportunityCreator;
        });
    }

    ngAfterViewInit(): void {
        setTimeout(() => {
            this.scrollToCurrentStep();
        }, 100);
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['flows']?.currentValue) {
            const step = this.getCurrentStep(changes['flows'].currentValue);
            this.setFlowStep(changes['flows'].currentValue);
            const currentFlow = this.getCurrentFlow(step, changes['flows'].currentValue);

            this.currentStep = step;
            this.goToStep(currentFlow, step === changes['flows'].currentValue?.length ? step - 1 : step);

            this.flowStepService.currentStep = step;

            setTimeout(() => {
                this.scrollToCurrentStep();
            }, 100);
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private listenFlowStateChange(): void {
        this.flowTunnelService.flowStateChange
            .pipe(
                takeUntil(this.onDestroy),
                map((response) => response.event)
            )
            .subscribe((flowStateChange) => {
                const location = findPositionById(this.flows()!, flowStateChange.opportunityFlow.id);

                if (!location) return;

                // The inputs signal is inmutable, so we need to modify it by reference.
                this.flows()![location[0]][location[1]] = {
                    ...this.flows()![location[0]][location[1]],
                    status: flowStateChange.status,
                    verified: flowStateChange.opportunityFlow.verified,
                    updated_at:
                        flowStateChange.opportunityFlow?.verified?.at ??
                        Dates.format(new Date(), DateFormat.DATETIME_01),
                };

                this.handleStepState();

                // Compute the status of the opportunity
                this.computeOpportunityStatus(this.flows()!, flowStateChange);

                // Scroll al paso actual después de un cambio de estado
                setTimeout(() => {
                    this.scrollToCurrentStep();
                }, 100);
            });
    }

    private scrollToCurrentStep(): void {
        if (window.innerWidth >= 1024 || !this.scrollContainer || !this.currentFlow) return;

        const currentStepElement = document.getElementById(`flow-step-${this.currentFlow}`);
        const scrollContainer = this.scrollContainer.nativeElement;

        if (currentStepElement && scrollContainer) {
            const containerWidth = scrollContainer.offsetWidth;
            const elementOffsetLeft = currentStepElement.offsetLeft;
            const elementWidth = currentStepElement.offsetWidth;

            const scrollPosition = elementOffsetLeft - containerWidth / 2 + elementWidth / 2;

            scrollContainer.scrollTo({
                left: scrollPosition,
                behavior: 'smooth',
            });
        }
    }

    /**
     * If every flow in the same step is approved, then we need to go to the next step
     */
    private handleStepState(): void {
        if (this.flows()![this.currentStep].every((flow) => flow.status === ProcessStatus.APPROVED)) {
            this.currentStep = this.currentStep + 1;
            this.flowStepService.currentStep = this.currentStep;
        }
    }

    private setFlowStep(flows: OpportunityFlow[][]): void {
        if (this.flowStepService.flowStep.size > 0) return;
        this.flowStepService.flowStep = this.mapFlowStep(flows);
    }

    private mapFlowStep(flows: OpportunityFlow[][]): Map<number, number[]> {
        const map = new Map<number, number[]>();
        flows.forEach((innerFlows, m) => {
            innerFlows.forEach((flow, n) => {
                if (!map.has(flow.id)) {
                    map.set(flow.id, [m, n]);
                }
            });
        });
        return map;
    }

    private getCurrentFlow(step: number, flows: OpportunityFlow[][]): number {
        if (step === flows.length) {
            return last(last(flows))?.id || 0;
        }
        return flows[step].find((flow) => flow.status !== ProcessStatus.APPROVED)?.id || 0;
    }

    private getCurrentStep(flows: OpportunityFlow[][]): number {
        let currentStep = 0;

        for (const flow of flows) {
            if (flow.some((flow) => flow.status !== ProcessStatus.APPROVED)) {
                break;
            }
            currentStep++;
        }

        return currentStep;
    }

    private computeOpportunityStatus(flows: OpportunityFlow[][], flowStateChangeEvent: FlowStatusChangeEvent): void {
        let addedProperties: Partial<Opportunity> = {
            status: undefined,
            observation: undefined,
        };

        if (this.currentStep === this.flows()!.length) {
            addedProperties = {
                status: ProcessStatus.APPROVED,
                observation: undefined,
            };
            this.updateOpportunity(addedProperties);
            return;
        }
        const currentStepFlow = flows[this.currentStep] ?? last(flows);

        if (currentStepFlow.some((flow) => flow.status === ProcessStatus.REJECTED)) {
            addedProperties = {
                status: ProcessStatus.REJECTED,
                observation: flowStateChangeEvent.observation,
            };
            this.updateOpportunity(addedProperties);
            return;
        }
        if (currentStepFlow.some((flow) => flow.status === ProcessStatus.OBSERVED)) {
            addedProperties = {
                status: ProcessStatus.OBSERVED,
                observation: flowStateChangeEvent.observation,
            };
        }
        this.updateOpportunity(addedProperties);
    }

    private updateOpportunity(newProperties: Partial<Opportunity>): void {
        this.opportunitiesService.opportunity.pipe(take(1)).subscribe((opportunity) => {
            if (!opportunity) return;
            this.opportunitiesService.opportunity = { ...opportunity, ...newProperties };
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public goToStep(flowId: number, step: number): void {
        if (step > this.currentStep && !this.isCreator) return;

        this.flowStepService.activeStep = step;
        this.currentFlow = flowId;

        setTimeout(() => {
            this.changeEditArtPermissions();
        });

        this.flowChange.emit(flowId);

        // Scroll al paso seleccionado
        setTimeout(() => {
            this.scrollToCurrentStep();
        }, 50);
    }

    public changeEditArtPermissions(): void {
        this.opportunitiesService.opportunitiesSettings.pipe(take(1)).subscribe((settings) => {
            if (!settings || (!this.hasChangeArtPermission && settings.editable.arts)) return;

            this.hasChangeArtPermission = true;

            const activeFlow = this.flows()
                ?.flat()!
                .find((f) => f.id === this.currentFlow);

            if (activeFlow?.flow.approval_type !== FlowApprovalType.APPROVAL_ART) {
                this.opportunitiesService.setSettingsByKey('editable.arts', false);
                return;
            }

            if (activeFlow?.flow.approval_type === FlowApprovalType.APPROVAL_ART && this.opportunity) {
                if (
                    this.opportunity.status === 'expired' ||
                    (this.opportunity.status === 'approved' && this.opportunity.campaigns_id_ref)
                ) {
                    this.opportunitiesService.setSettingsByKey('editable.arts', false);
                    return;
                }
            }

            const userCategories = this.profileService.profile.categories.map((c) => c.id);

            const userCanEditArts =
                (activeFlow?.flow.user_category_id
                    ? userCategories.includes(activeFlow?.flow.user_category_id)
                    : true) ||
                (activeFlow?.flow.options?.approve_by_creator && this.isCreator);

            this.opportunitiesService.setSettingsByKey('editable.arts', userCanEditArts);
        });
    }

    public getAvatarTooltip = (flow: OpportunityFlow): string => {
        if (!flow || !flow.verified) return '';
        const actionByText = this.translateService.instant(`${flow.status}_by`);
        return `${actionByText} ${flow.verified.name} ${flow.verified.lastname}`.trim();
    };
}
