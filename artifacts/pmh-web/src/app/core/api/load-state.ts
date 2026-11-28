import { Observable, catchError, map, of, startWith } from 'rxjs';
import { describeHttpError } from './platform-api.service';

export type LoadState<T> = { state: 'loading' } | { state: 'ok'; value: T } | { state: 'error'; message: string };

/** Wraps a request into a loading/ok/error stream for template rendering. */
export function toLoadState<T>(source: Observable<T>): Observable<LoadState<T>> {
  return source.pipe(
    map((value): LoadState<T> => ({ state: 'ok', value })),
    catchError((err) => of<LoadState<T>>({ state: 'error', message: describeHttpError(err) })),
    startWith<LoadState<T>>({ state: 'loading' }),
  );
}
