import { Injectable } from '@angular/core';
import { StepHandler } from '@shared/models/simple.model';
import { Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class StepperService {
    private stepper: Subject<StepHandler> = new Subject<StepHandler>();

    /**
     * Returns the stepper as an observable
     */
    get stepper$() {
        return this.stepper.asObservable();
    }

    /**
     * Emits an event to move to the next step
     * @param currentStep : string - current step name
     */
    next(currentStep: string) {
        this.stepper.next({ currentStep, direction: 'next' });
    }

    /**
     * Emits an event to move to the previous step
     * @param currentStep : string - current step name
     */
    back(currentStep: string) {
        this.stepper.next({ currentStep, direction: 'back' });
    }
}
