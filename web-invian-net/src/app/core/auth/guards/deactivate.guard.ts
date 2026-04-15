import { CanDeactivateFn } from '@angular/router';
import { Observable } from 'rxjs';

export interface IDeactivateComponent {
    canExit: () => Observable<boolean> | Promise<boolean> | boolean;
}

export const DeactivateGuard: CanDeactivateFn<IDeactivateComponent> = (
    component,
    currentRoute,
    currentState,
    nextState
) => {
    // entry to error path
    if (nextState.url === '/errors') {
        return true;
    }

    // undefined method
    if (component.canExit === undefined) {
        console.warn('DeactivateGuard: canExit method is not implemented');
        return true;
    }

    // call canExit method
    return component.canExit();
};
