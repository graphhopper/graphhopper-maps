import PathDetailsStore from '@/stores/PathDetailsStore'
import RouteStore from '@/stores/RouteStore'
import { QueryPoint, QueryPointType } from '@/stores/QueryStore'
import Api from '@/api/Api'
import {
    ApiInfo,
    Bbox,
    GeocodingResult,
    Path,
    ReverseGeocodingHit,
    RoutingArgs,
    RoutingResult,
} from '@/api/graphhopper'
import Dispatcher, { Action } from '@/stores/Dispatcher'
import {
    ClearPoints,
    ClearRoute,
    RemovePoint,
    PathDetailsElevationSelected,
    RouteRequestFailed,
    RouteRequestSuccess,
    SetPoint,
    SetSelectedPath,
} from '@/actions/Actions'
import { POIQuery } from '@/pois/AddressParseResult'

describe('RouteStore', () => {
    afterEach(() => {
        Dispatcher.clear()
    })

    describe('clear route information', () => {
        it('should revert to initial state on ClearPoints Action', () => {
            executeTest(new SetPoint(createEmptyQueryPoint(), true))
        })
        it('should revert to initial state on ClearRoute Action', () => {
            executeTest(new ClearRoute())
        })
        it('should revert to initial state on SetPoint Action', () => {
            executeTest(new ClearPoints())
        })
        it('should revert to initial state on RemovePoint Action', () => {
            executeTest(new RemovePoint(createEmptyQueryPoint()))
        })

        function executeTest(action: Action) {
            const store = createStore()
            const initialState = store.state

            Dispatcher.dispatch(action)

            expect(store.state).toEqual(initialState)
        }
    })

    it('removes the previous route and alternatives when the next profile fails', () => {
        const store = createStore()
        const details = new PathDetailsStore()
        Dispatcher.register(details)
        const initial = store.state
        const request: RoutingArgs = {
            points: [
                [8, 49],
                [9, 50],
            ],
            pointHints: [],
            profile: 'car',
            maxAlternativeRoutes: 2,
            customModel: null,
        }
        const paths = [1000, 1200].map(distance => ({ ...initial.selectedPath, distance }))
        const result = { ...initial.routingResult, paths }
        Dispatcher.dispatch(new RouteRequestSuccess(request, true, result))
        Dispatcher.dispatch(new SetSelectedPath(paths[1]))
        expect(store.state.selectedPath.distance).toBe(1200)
        Dispatcher.dispatch(
            new PathDetailsElevationSelected([
                [
                    { lat: 49, lng: 8 },
                    { lat: 50, lng: 9 },
                ],
            ]),
        )
        expect(details.state.pathDetailsHighlightedSegments).toHaveLength(1)

        Dispatcher.dispatch(new RouteRequestFailed({ ...request, profile: 'bike' }, false, 'No connection'))
        expect(store.state).toEqual(initial)
        expect(details.state.pathDetailsHighlightedSegments).toEqual([])

        Dispatcher.dispatch(new RouteRequestSuccess(request, false, result))
        expect(store.state.selectedPath).toEqual(paths[0])
    })

    it('Should set selected path', () => {
        const store = createStore()
        const pathToSelect: Path = {
            ...store.state.selectedPath,
            distance: 1000,
        }

        Dispatcher.dispatch(new SetSelectedPath(pathToSelect))

        expect(store.state.selectedPath).toEqual(pathToSelect)
    })
})

function createStore() {
    const store = new RouteStore()
    Dispatcher.register(store)
    return store
}

function createEmptyQueryPoint(): QueryPoint {
    return {
        isInitialized: false,
        queryText: '',
        streetName: '',
        coordinate: { lat: 0, lng: 0 },
        id: 0,
        color: '',
        type: QueryPointType.To,
    }
}

class DummyApi implements Api {
    geocode(query: string): Promise<GeocodingResult> {
        throw Error('not implemented')
    }

    reverseGeocode(query: POIQuery, bbox: Bbox): Promise<ReverseGeocodingHit[]> {
        throw Error('not implemented')
    }

    info(): Promise<ApiInfo> {
        throw Error('not implemented')
    }

    route(args: RoutingArgs): Promise<RoutingResult> {
        throw Error('not implemented')
    }

    routeWithDispatch(args: RoutingArgs): void {}

    supportsGeocoding(): boolean {
        return false
    }
}
