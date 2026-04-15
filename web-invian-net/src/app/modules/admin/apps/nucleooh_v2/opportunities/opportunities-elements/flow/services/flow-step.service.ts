import { Injectable } from '@angular/core';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { OpportunityType } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import { ProfileService } from '@shared/services/profile.service';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class FlowStepService {
    /**
     * Store the last step pending of approbal
     * 0 means every step is pending for approval
     * flows.length means every step is approved|rejected|observed
     */
    private currentStep$ = new BehaviorSubject<number>(0);

    public get currentStep(): Observable<number> {
        return this.currentStep$.asObservable();
    }

    public set currentStep(value: number) {
        this.currentStep$.next(value);
    }

    /**
     * Emits the active step. Its the step that the user is in now.
     */
    private activeStep$ = new BehaviorSubject<number>(0);

    public get activeStep(): Observable<number> {
        return this.activeStep$.asObservable();
    }

    public set activeStep(value: number) {
        this.activeStep$.next(value);
    }

    /**
     * Store the position of every flow
     * key: flow id
     * value: [x, y] , where X is the step the flow its in and Y is position the flow its in the step
     */
    public flowStep: Map<number, number[]> = new Map<number, number[]>();

    public userIsOpportunityCreator = false;

    public userIsEditor = false;

    /**
     * Constructor
     */
    constructor(private profileService: ProfileService) {}

    public checkOpportunityCreator(opportunity: Opportunity) {
        this.userIsOpportunityCreator =
            opportunity.generated.id === this.profileService.profile.id ||
            opportunity.responsable.id === this.profileService.profile.person.id;
    }

    public checkOpportunityEditor(opportunityType: Partial<OpportunityType>): boolean {
        const userCategoriesIds = this.profileService.profile.categories.map((c) => c.id);
        this.userIsEditor =
            opportunityType.options?.editors_categories?.some((category) => userCategoriesIds.includes(category)) ??
            false;

        return this.userIsEditor;
    }

    public isActive(opportunityFlowId: number): boolean {
        return this.flowStep.get(opportunityFlowId)?.[0] === this.activeStep$.getValue();
    }

    public isCurrent(opportunityFlowId: number): boolean {
        return this.flowStep.get(opportunityFlowId)?.[0] === this.currentStep$.getValue();
    }

    public isHigherStepThanCurrent(opportunityFlowId: number): boolean {
        if (!this.flowStep.get(opportunityFlowId)) return false;
        return this.flowStep.get(opportunityFlowId)![0] > this.currentStep$.getValue();
    }

    public clear() {
        this.currentStep$.next(0);
        this.activeStep$.next(0);
        this.flowStep = new Map<number, number[]>();
        this.userIsOpportunityCreator = false;
    }
}
