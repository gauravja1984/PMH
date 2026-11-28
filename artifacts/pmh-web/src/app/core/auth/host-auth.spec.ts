import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom, of } from 'rxjs';
import { HOST_AUTH_CONTEXT, NoHostAuthContext, hostAuthInterceptor } from './host-auth';

describe('host auth adapter', () => {
  it('default adapter yields no token (no fake login)', async () => {
    expect(await firstValueFrom(new NoHostAuthContext().getAccessToken())).toBeNull();
    TestBed.configureTestingModule({});
    expect(TestBed.inject(HOST_AUTH_CONTEXT).kind).toBe('none');
  });

  it('attaches a host token to /api calls only', () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: HOST_AUTH_CONTEXT, useValue: { kind: 'test-host', getAccessToken: () => of('tkn') } },
        provideHttpClient(withInterceptors([hostAuthInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    const client = TestBed.inject(HttpClient);
    const http = TestBed.inject(HttpTestingController);
    client.get('/api/v1/platform/context').subscribe();
    client.get('https://elsewhere.example/x').subscribe();
    expect(http.expectOne('/api/v1/platform/context').request.headers.get('Authorization')).toBe('Bearer tkn');
    expect(http.expectOne('https://elsewhere.example/x').request.headers.has('Authorization')).toBe(false);
    http.verify();
  });
});
