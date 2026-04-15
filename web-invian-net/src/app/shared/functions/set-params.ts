import { QueryParams } from '@shared/models/query-params';
import { merge } from 'lodash-es';

/**
 *
 * @param defaultParams type QueryParams
 * @param params type QueryParams
 * @returns type QueryParams
 */
export function setParams(defaultParams: QueryParams, params?: QueryParams): QueryParams {
    merge(defaultParams, params);

    /**
     * if there is no search
     */
    if (defaultParams['contains'] && !defaultParams['contains']['text']) {
        delete defaultParams['contains'];
    }

    /**
     * if there is no pagination
     */
    if (defaultParams['paginate'] === false) {
        delete defaultParams['offset'];
        delete defaultParams['limit'];
    }

    return defaultParams;
}
