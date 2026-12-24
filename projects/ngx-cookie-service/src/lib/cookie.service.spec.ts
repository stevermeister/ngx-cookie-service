/// <reference types="vitest/globals" />
import { ɵPLATFORM_BROWSER_ID, ɵPLATFORM_SERVER_ID } from '@angular/common';
import { DOCUMENT, EnvironmentProviders, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { CookieEncoding, provideCookieEncoding, provideCookieOptions } from './cookie.config';
import { CookieOptions, CookieService, SameSite } from './cookie.service';

describe('NgxCookieServiceService', () => {
  let cookieService: CookieService;
  let platformId: string;
  const documentMock: Document = document;
  let documentCookieGetterSpy: ReturnType<typeof vi.spyOn>;
  let documentCookieSetterSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // Store original descriptors to call through
    const originalCookieDescriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')!;
    documentCookieGetterSpy = vi.spyOn(documentMock, 'cookie', 'get').mockImplementation(originalCookieDescriptor.get!);
    documentCookieSetterSpy = vi.spyOn(documentMock, 'cookie', 'set').mockImplementation(originalCookieDescriptor.set!);

    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useFactory: () => platformId },
        { provide: DOCUMENT, useFactory: () => documentMock },
      ],
    });
    cookieService = TestBed.inject(CookieService);
  });

  afterEach(() => {
    cookieService.deleteAll();
    documentCookieGetterSpy.mockClear();
    documentCookieSetterSpy.mockClear();
  });

  it('should be created', () => {
    expect(cookieService).toBeTruthy();
  });

  describe('Platform browser', () => {
    beforeAll(() => {
      platformId = ɵPLATFORM_BROWSER_ID;
    });
    describe('#check', () => {
      it('should return true if cookie exists on document', () => {
        documentCookieGetterSpy.mockReturnValue('foo=bar;');

        expect(cookieService.check('foo')).toEqual(true);
      });
      it('should look up cookie by encoded name', () => {
        documentCookieGetterSpy.mockReturnValue('%3B%2C%2F%3F%3A%40%26%3D%2B%24=exists;');

        expect(cookieService.check(';,/?:@&=+$')).toEqual(true);
      });
      it('should return false if cookie does not exist on document', () => {
        documentCookieGetterSpy.mockReturnValue('foo=bar;');

        expect(cookieService.check('bar')).toEqual(false);
      });
      it('should check for values and not for keys', () => {
        documentCookieGetterSpy.mockReturnValue('foo=bar; test1=test123;');

        expect(cookieService.check('foo')).toEqual(true);
        expect(cookieService.check('bar')).toEqual(false);
        expect(cookieService.check('test1')).toEqual(true);
        expect(cookieService.check('test123')).toEqual(false);
      });
    });
    describe('#get', () => {
      it('should return value of cookie', () => {
        documentCookieGetterSpy.mockReturnValue('foo=bar;');

        expect(cookieService.get('foo')).toEqual('bar');
      });
      it('should return decoded value of cookie', () => {
        const cookieString = [
          '%3B%2C%2F%3F%3A%40%26%3D%2B%24=%3B%2C%2F%3F%3A%40%26%3D%2B%24',
          '-H%40ll%C3%B6_%20W%C3%B6rld-=-H%40ll%C3%B6_%20W%C3%B6rld-',
          '%24uper%5ETEST(123)=%24uper%5ETEST(123)',
          'F()!!()%2Fbar=F()!!()%2Fbar',
          '*F.)%2Fo(o*=*F.)%2Fo(o*',
          '-O_o%7B1%2C2%7D=-O_o%7B1%2C2%7D',
          'B%3Far%7CFo%2Bo=B%3Far%7CFo%2Bo',
          'Hello%3DWorld%3B=Hello%3DWorld%3B',
          '%5Bfoo-_*.%5Dbar=%5Bfoo-_*.%5Dbar',
        ].join('; ');
        documentCookieGetterSpy.mockReturnValue(cookieString);

        expect(cookieService.get(';,/?:@&=+$')).toEqual(';,/?:@&=+$');
        expect(cookieService.get('-H@llö_ Wörld-')).toEqual('-H@llö_ Wörld-');
        expect(cookieService.get('$uper^TEST(123)')).toEqual('$uper^TEST(123)');
        expect(cookieService.get('F()!!()/bar')).toEqual('F()!!()/bar');
        expect(cookieService.get('*F.)/o(o*')).toEqual('*F.)/o(o*');
        expect(cookieService.get('-O_o{1,2}')).toEqual('-O_o{1,2}');
        expect(cookieService.get('B?ar|Fo+o')).toEqual('B?ar|Fo+o');
        expect(cookieService.get('Hello=World;')).toEqual('Hello=World;');
        expect(cookieService.get('[foo-_*.]bar')).toEqual('[foo-_*.]bar');
      });
      it('should fallback to original value if decoding fails', () => {
        documentCookieGetterSpy.mockReturnValue('foo=%E0%A4%A');

        expect(cookieService.get('foo')).toEqual('%E0%A4%A');
      });
      it('should return empty string for not set cookie', () => {
        documentCookieGetterSpy.mockReturnValue('foo=bar;');

        expect(cookieService.get('bar')).toEqual('');
      });
    });
    describe('#getAll', () => {
      it('should return empty object if cookies not set', () => {
        documentCookieGetterSpy.mockReturnValue('');

        expect(cookieService.getAll()).toEqual({});
      });
      it('should return object with decoded cookie names and values', () => {
        documentCookieGetterSpy.mockReturnValue('foo=bar; Hello=World; %3B%2C%2F%3F%3A%40%26%3D%2B%24=%3B%2C%2F%3F%3A%40%26%3D%2B%24');

        expect(cookieService.getAll()).toEqual({ foo: 'bar', Hello: 'World', ';,/?:@&=+$': ';,/?:@&=+$' });
      });
      it('should return object with safely decoded cookie names and values', () => {
        documentCookieGetterSpy.mockReturnValue('foo=%E0%A4%A; %E0%A4%A=%E0%A4%A; Hello=World; %3B%2C%2F%3F%3A%40%26%3D%2B%24=%3B%2C%2F%3F%3A%40%26%3D%2B%24');

        expect(cookieService.getAll()).toEqual({
          foo: '%E0%A4%A',
          '%E0%A4%A': '%E0%A4%A',
          Hello: 'World',
          ';,/?:@&=+$': ';,/?:@&=+$',
        });
      });
      it('should preserve cookie values that contain "="', () => {
        documentCookieGetterSpy.mockReturnValue('token=YWJj==; q=x=1&y=2');

        expect(cookieService.getAll()).toEqual({ token: 'YWJj==', q: 'x=1&y=2' });
      });
      it('should skip cookie entries without "="', () => {
        documentCookieGetterSpy.mockReturnValue('token=YWJj==; flag; foo=bar');

        expect(cookieService.getAll()).toEqual({ token: 'YWJj==', foo: 'bar' });
      });
      it('should keep the first cookie when several share a name, like get()', () => {
        documentCookieGetterSpy.mockReturnValue('foo=specific; bar=baz; foo=root');

        expect(cookieService.getAll()).toEqual({ foo: 'specific', bar: 'baz' });
        expect(cookieService.get('foo')).toEqual('specific');
      });
      it('should include cookies whose names match Object.prototype members', () => {
        documentCookieGetterSpy.mockReturnValue('__proto__=x; hasOwnProperty=y; constructor=z; b=1');
        const cookies = cookieService.getAll();

        expect(Object.keys(cookies)).toEqual(['__proto__', 'hasOwnProperty', 'constructor', 'b']);
        expect(Object.getOwnPropertyDescriptor(cookies, '__proto__')?.value).toEqual('x');
        expect(Object.getPrototypeOf(cookies)).toBe(Object.prototype);
      });
      it('should not let a percent-encoded name pose as a __Host- or __Secure- cookie', () => {
        // A sibling subdomain can set "%5F_Host-csrf" with a longer path, so the browser lists it first
        documentCookieGetterSpy.mockReturnValue('%5F_Host-csrf=ATTACKER; __Host-csrf=REAL; %5F_Secure-sid=ATTACKER; __Secure-sid=REAL');

        expect(cookieService.getAll()).toEqual({ '__Host-csrf': 'REAL', '__Secure-sid': 'REAL' });
        expect(cookieService.get('__Host-csrf')).toEqual('REAL');
      });
      it('should match the __Host- and __Secure- prefixes case-insensitively, like browsers', () => {
        documentCookieGetterSpy.mockReturnValue('%5F_host-csrf=ATTACKER; _%5FSECURE-sid=ATTACKER; %5F%5FHost-x=ATTACKER');

        expect(cookieService.getAll()).toEqual({});
      });
      it('should still decode other percent-encoded names, and keep literal prefixed names', () => {
        documentCookieGetterSpy.mockReturnValue('my%20cookie=1; %5Fsecure=2; __Host-csrf=REAL; __Secure-sid=REAL');

        expect(cookieService.getAll()).toEqual({ 'my cookie': '1', _secure: '2', '__Host-csrf': 'REAL', '__Secure-sid': 'REAL' });
      });
      it('should keep genuine __Host- and __Secure- cookies with encoded characters after the prefix', () => {
        documentCookieGetterSpy.mockReturnValue('__Host-a%20b=REAL; __Secure-my%20sid=REAL; %5F_Host-a%20b=ATTACKER; __Host%2Da%20b=ATTACKER');

        expect(cookieService.getAll()).toEqual({ '__Host-a b': 'REAL', '__Secure-my sid': 'REAL' });
        expect(cookieService.get('__Host-a b')).toEqual('REAL');
      });
    });
    describe('#set', () => {
      it('should set cookie with default SameSite option', () => {
        cookieService.set('foo', 'bar');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;SameSite=Lax;');
      });
      it('should set cookie with encoded name and value', () => {
        cookieService.set(';,/?:@&=+$', ';,/?:@&=+$');
        cookieService.set('-H@llö_ Wörld-', '-H@llö_ Wörld-');
        cookieService.set('$uper^TEST(123)', '$uper^TEST(123)');
        cookieService.set('F()!!()/bar', 'F()!!()/bar');
        cookieService.set('*F.)/o(o*', '*F.)/o(o*');
        cookieService.set('-O_o{1,2}', '-O_o{1,2}');
        cookieService.set('B?ar|Fo+o', 'B?ar|Fo+o');
        cookieService.set('Hello=World;', 'Hello=World;');
        cookieService.set('[foo-_*.]bar', '[foo-_*.]bar');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('%3B%2C%2F%3F%3A%40%26%3D%2B%24=%3B%2C%2F%3F%3A%40%26%3D%2B%24;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('-H%40ll%C3%B6_%20W%C3%B6rld-=-H%40ll%C3%B6_%20W%C3%B6rld-;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('%24uper%5ETEST(123)=%24uper%5ETEST(123);SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('F()!!()%2Fbar=F()!!()%2Fbar;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('*F.)%2Fo(o*=*F.)%2Fo(o*;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('-O_o%7B1%2C2%7D=-O_o%7B1%2C2%7D;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('B%3Far%7CFo%2Bo=B%3Far%7CFo%2Bo;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('Hello%3DWorld%3B=Hello%3DWorld%3B;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('%5Bfoo-_*.%5Dbar=%5Bfoo-_*.%5Dbar;SameSite=Lax;');
      });
      it('should set cookie with expires options in days', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('Sun, 15 Mar 2020 10:00:00 GMT'));
        cookieService.set('foo', 'bar', 2);

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Expires=Tue, 17 Mar 2020 10:00:00 GMT;SameSite=Lax;');
        vi.useRealTimers();
      });
      it('should set cookie with expires option in options body', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('Sun, 30 Aug 2020 10:00:00 GMT'));
        cookieService.set('foo', 'bar', { expires: 2 });

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Expires=Tue, 01 Sep 2020 10:00:00 GMT;SameSite=Lax;');
        vi.useRealTimers();
      });
      it('should set cookie with expires option from Date object', () => {
        const expiresDate = new Date('Mon, 15 Mar 2021 10:00:00 GMT');
        cookieService.set('foo', 'bar', expiresDate);

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Expires=Mon, 15 Mar 2021 10:00:00 GMT;SameSite=Lax;');
      });
      it('should set cookie with expires option from Date object in options body', () => {
        const expires = new Date('Mon, 15 Mar 2021 10:00:00 GMT');
        cookieService.set('foo', 'bar', { expires });

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Expires=Mon, 15 Mar 2021 10:00:00 GMT;SameSite=Lax;');
      });
      it('should set cookie with path option', () => {
        cookieService.set('foo', 'bar', undefined, '/test');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Path=/test;SameSite=Lax;');
      });
      it('should set cookie with path option in options body', () => {
        cookieService.set('foo', 'bar', { path: '/test' });

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Path=/test;SameSite=Lax;');
      });
      it('should set cookie with domain option', () => {
        cookieService.set('foo', 'bar', undefined, undefined, 'example.com');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Domain=example.com;SameSite=Lax;');
      });
      it('should set cookie with domain option in options body', () => {
        cookieService.set('foo', 'bar', { domain: 'example.com' });

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Domain=example.com;SameSite=Lax;');
      });
      it('should set cookie with secure option', () => {
        cookieService.set('foo', 'bar', undefined, undefined, undefined, true, 'Lax');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Secure;SameSite=Lax;');
      });
      it('should set cookie with secure option in options body', () => {
        cookieService.set('foo', 'bar', { secure: true, sameSite: 'Lax' });

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Secure;SameSite=Lax;');
      });
      it('should set cookie with forced secure flag when SameSite option is "None"', () => {
        cookieService.set('foo', 'bar', undefined, undefined, undefined, false, 'None');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Secure;SameSite=None;');
      });
      it('should set cookie with forced secure flag when SameSite option is "None" in options body', () => {
        cookieService.set('foo', 'bar', { secure: false, sameSite: 'None' });

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Secure;SameSite=None;');
      });
      it('should force secure flag when SameSite option is "None" and secure is omitted', () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        cookieService.set('foo', 'bar', { sameSite: 'None' });
        cookieService.set('baz', 'qux', undefined, '/', undefined, undefined, 'None');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Secure;SameSite=None;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('baz=qux;Path=/;Secure;SameSite=None;');
        expect(warnSpy).toHaveBeenCalledTimes(2);
        warnSpy.mockRestore();
      });
      it('should not modify the options object passed by the caller', () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const options: CookieOptions = { path: '/' };
        const sameSiteNone: CookieOptions = { sameSite: 'None', secure: false };
        cookieService.set('foo', 'bar', options);
        cookieService.set('baz', 'qux', sameSiteNone);

        expect(options).toStrictEqual({ path: '/' });
        expect(sameSiteNone).toStrictEqual({ sameSite: 'None', secure: false });
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Path=/;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('baz=qux;Secure;SameSite=None;');
        warnSpy.mockRestore();
      });
      it('should force secure flag for Partitioned cookies', () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        cookieService.set('foo', 'bar', { partitioned: true });

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Secure;SameSite=Lax;Partitioned;');
        expect(warnSpy).toHaveBeenCalledTimes(1);
        warnSpy.mockRestore();
      });
      it('should keep partitioned when it is the only positional option', () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        cookieService.set('foo', 'bar', undefined, undefined, undefined, undefined, undefined, true);

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Secure;SameSite=Lax;Partitioned;');
        warnSpy.mockRestore();
      });
      it('should treat a null, false or empty expires as the positional form', () => {
        cookieService.set('foo', 'bar', null as unknown as undefined, '/');
        cookieService.set('baz', 'qux', null as unknown as undefined);
        cookieService.set('a', 'b', false as unknown as undefined, '/p');
        cookieService.set('c', 'd', '' as unknown as undefined, '/p');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Path=/;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('baz=qux;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('a=b;Path=/p;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('c=d;Path=/p;SameSite=Lax;');
      });
      it('should not warn for Partitioned cookies that are already secure', () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        cookieService.set('foo', 'bar', { partitioned: true, secure: true, sameSite: 'None' });

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Secure;SameSite=None;Partitioned;');
        expect(warnSpy).not.toHaveBeenCalled();
        warnSpy.mockRestore();
      });
      it('should skip the whole write when path or domain contains ";" or a control character', () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        cookieService.set('a', 'b', { path: '/; Domain=evil.example; Max-Age=999999' });
        cookieService.set('c', 'd', { domain: 'example.com; Partitioned' });
        cookieService.set('e', 'f', undefined, '/x;HttpOnly');
        cookieService.set('g', 'h', { path: '/a\nb' });
        cookieService.delete('i', '/; Max-Age=1');

        expect(documentCookieSetterSpy).not.toHaveBeenCalled();
        expect(warnSpy).toHaveBeenCalledTimes(5);
        warnSpy.mockRestore();
      });
      it('should write unusual but harmless path and domain values as given', () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        cookieService.set('foo', 'bar', { path: '/café', domain: 'my_app.example.com' });
        cookieService.set('baz', 'qux', { path: '/a-b/c_d.e', domain: '.sub.example.com.' });

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Path=/café;Domain=my_app.example.com;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('baz=qux;Path=/a-b/c_d.e;Domain=.sub.example.com.;SameSite=Lax;');
        expect(warnSpy).not.toHaveBeenCalled();
        warnSpy.mockRestore();
      });
      it('should drop an invalid expires value with a warning', () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        cookieService.set('e', 'f', { expires: new Date('not a date') });
        cookieService.set('g', 'h', '2030-01-01' as unknown as undefined, '/p');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('e=f;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('g=h;Path=/p;SameSite=Lax;');
        expect(warnSpy).toHaveBeenCalledTimes(2);
        warnSpy.mockRestore();
      });
      it('should match sameSite case-insensitively and fall back to Lax for unknown values', () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        cookieService.set('a', 'b', { sameSite: 'strict' as SameSite });
        cookieService.set('c', 'd', { sameSite: 'none' as SameSite });
        cookieService.set('q', '1', { sameSite: 'Lax; Domain=evil.example' as SameSite });

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('a=b;SameSite=Strict;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('c=d;Secure;SameSite=None;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('q=1;SameSite=Lax;');
        expect(warnSpy).toHaveBeenCalledTimes(2);
        warnSpy.mockRestore();
      });
      it('should leave the caller options unchanged when values are dropped', () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const options: CookieOptions = { expires: new Date('not a date'), sameSite: 'bad' as SameSite, path: '/' };
        const snapshot = { ...options };
        cookieService.set('foo', 'bar', options);

        expect(options).toStrictEqual(snapshot);
        warnSpy.mockRestore();
      });
      it('should set cookie with SameSite option', () => {
        cookieService.set('foo', 'bar', undefined, undefined, undefined, false, 'Strict');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;SameSite=Strict;');
      });
      it('should set cookie with SameSite option in options body', () => {
        cookieService.set('foo', 'bar', { secure: false, sameSite: 'Strict' });

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;SameSite=Strict;');
      });
      it('should set cookie with all options', () => {
        const expiresDate = new Date('Mon, 15 Mar 2021 10:00:00 GMT');
        cookieService.set('foo', 'bar', expiresDate, '/test', 'example.com', true, 'Strict');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith(
          'foo=bar;Expires=Mon, 15 Mar 2021 10:00:00 GMT;Path=/test;Domain=example.com;Secure;SameSite=Strict;'
        );
      });
      it('should set cookie with all options in options body', () => {
        const expiresDate = new Date('Mon, 15 Mar 2021 10:00:00 GMT');

        cookieService.set('foo', 'bar', {
          expires: expiresDate,
          path: '/test',
          domain: 'example.com',
          secure: true,
          sameSite: 'Strict',
        });

        expect(documentCookieSetterSpy).toHaveBeenCalledWith(
          'foo=bar;Expires=Mon, 15 Mar 2021 10:00:00 GMT;Path=/test;Domain=example.com;Secure;SameSite=Strict;'
        );
      });
    });
    describe('#delete', () => {
      it('should delete cookie', () => {
        documentMock.cookie = 'foo=bar';
        expect(documentMock.cookie).toContain('foo=bar');
        cookieService.delete('foo');

        expect(documentMock.cookie).not.toContain('foo=bar');
      });
      it('should invoke set method with fixed date and and pass other params through', () => {
        vi.spyOn(cookieService, 'set');
        cookieService.delete('foo', '/test', 'example.com', true, 'Lax');

        const expiresDate = new Date('Thu, 01 Jan 1970 00:00:01 GMT');
        expect(cookieService.set).toHaveBeenCalledWith('foo', '', {
          expires: expiresDate,
          path: '/test',
          domain: 'example.com',
          secure: true,
          sameSite: 'Lax',
        });
      });
      it('should not write a Path attribute when path is omitted', () => {
        cookieService.delete('foo');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=;Expires=Thu, 01 Jan 1970 00:00:01 GMT;SameSite=Lax;');
      });
      it('should accept an options object', () => {
        cookieService.delete('foo', { path: '/', domain: 'example.com', secure: true, sameSite: 'Strict' });

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=;Expires=Thu, 01 Jan 1970 00:00:01 GMT;Path=/;Domain=example.com;Secure;SameSite=Strict;');
      });
      it('should delete Partitioned cookies', () => {
        cookieService.delete('foo', { path: '/', secure: true, sameSite: 'None', partitioned: true });

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=;Expires=Thu, 01 Jan 1970 00:00:01 GMT;Path=/;Secure;SameSite=None;Partitioned;');
      });
    });
    describe('#deleteAll', () => {
      it('should delete all cookies', () => {
        documentMock.cookie = 'foo=bar';
        documentMock.cookie = 'test=test123';
        expect(documentMock.cookie).toEqual('foo=bar; test=test123');
        cookieService.deleteAll();

        expect(documentMock.cookie).toEqual('');
      });
      it('should invoke delete method for each cookie and path params through', () => {
        vi.spyOn(cookieService, 'delete');
        documentMock.cookie = 'foo=bar';
        documentMock.cookie = 'test=test123';
        expect(documentMock.cookie).toEqual('foo=bar; test=test123');
        cookieService.deleteAll('/test', 'example.com', true, 'Lax');

        expect(cookieService.delete).toHaveBeenCalledWith('foo', '/test', 'example.com', true, 'Lax');
        expect(cookieService.delete).toHaveBeenCalledWith('test', '/test', 'example.com', true, 'Lax');
      });
      it('should accept an options object, including partitioned', () => {
        const deleteSpy = vi.spyOn(cookieService, 'delete');
        documentCookieGetterSpy.mockReturnValue('foo=bar; test=test123');
        cookieService.deleteAll({ path: '/', secure: true, sameSite: 'None', partitioned: true });

        const options = { path: '/', secure: true, sameSite: 'None', partitioned: true };
        expect(deleteSpy).toHaveBeenCalledWith('foo', options);
        expect(deleteSpy).toHaveBeenCalledWith('test', options);
      });
      it('should delete cookies named "hasOwnProperty" and "__proto__" too', () => {
        const deleteSpy = vi.spyOn(cookieService, 'delete');
        documentCookieGetterSpy.mockReturnValue('hasOwnProperty=x; __proto__=y; b=1');
        cookieService.deleteAll();

        expect(deleteSpy.mock.calls.map((call) => call[0])).toEqual(['hasOwnProperty', '__proto__', 'b']);
      });
      it('should not treat a percent-encoded name as a __Host- cookie', () => {
        const deleteSpy = vi.spyOn(cookieService, 'delete');
        documentCookieGetterSpy.mockReturnValue('%5F_Host-csrf=ATTACKER; b=1');
        cookieService.deleteAll();

        expect(deleteSpy.mock.calls.map((call) => call[0])).toEqual(['b']);
      });
    });
    const configure = (provider: EnvironmentProviders): void => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [{ provide: PLATFORM_ID, useFactory: () => platformId }, { provide: DOCUMENT, useFactory: () => documentMock }, provider],
      });
      cookieService = TestBed.inject(CookieService);
    };

    describe('with provideCookieOptions()', () => {
      const useDefaults = (options: CookieOptions): void => configure(provideCookieOptions(options));

      it('should apply the defaults to set()', () => {
        useDefaults({ path: '/', secure: true, sameSite: 'Strict' });
        cookieService.set('foo', 'bar');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=bar;Path=/;Secure;SameSite=Strict;');
      });
      it('should let call options win and ignore undefined ones', () => {
        useDefaults({ path: '/', domain: 'example.com' });
        cookieService.set('a', 'b', { path: '/x', domain: undefined });
        cookieService.set('c', 'd', undefined, undefined, 'sub.example.com');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('a=b;Path=/x;Domain=example.com;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('c=d;Path=/;Domain=sub.example.com;SameSite=Lax;');
      });
      it('should apply the defaults to delete() and deleteAll()', () => {
        useDefaults({ path: '/', secure: true, sameSite: 'None', partitioned: true });
        cookieService.delete('foo');
        documentCookieGetterSpy.mockReturnValue('a=1');
        cookieService.deleteAll();

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('foo=;Expires=Thu, 01 Jan 1970 00:00:01 GMT;Path=/;Secure;SameSite=None;Partitioned;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('a=;Expires=Thu, 01 Jan 1970 00:00:01 GMT;Path=/;Secure;SameSite=None;Partitioned;');
      });
      it('should use a default expires for set() only', () => {
        useDefaults({ expires: new Date('Tue, 01 Jan 2030 00:00:00 GMT') });
        cookieService.set('a', 'b');
        cookieService.set('c', 'd', { expires: 0 });
        cookieService.delete('e');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('a=b;Expires=Tue, 01 Jan 2030 00:00:00 GMT;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('c=d;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('e=;Expires=Thu, 01 Jan 1970 00:00:01 GMT;SameSite=Lax;');
      });
      it('should not modify the defaults passed to provideCookieOptions()', () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const defaults: CookieOptions = { sameSite: 'None' };
        useDefaults(defaults);
        cookieService.set('a', 'b');

        expect(defaults).toStrictEqual({ sameSite: 'None' });
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('a=b;Secure;SameSite=None;');
        warnSpy.mockRestore();
      });
    });
    describe('with provideCookieEncoding()', () => {
      const useEncoding = (encoding: CookieEncoding): void => configure(provideCookieEncoding(encoding));

      it("should write cookie-octet values as-is with 'minimal' and encode the rest", () => {
        useEncoding('minimal');
        cookieService.set('token', 'ab+/cd==:x@y');
        cookieService.set('text', 'a b;c%');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('token=ab+/cd==:x@y;SameSite=Lax;');
        expect(documentCookieSetterSpy).toHaveBeenCalledWith('text=a%20b%3Bc%25;SameSite=Lax;');
      });
      it("should read values written with 'minimal' back unchanged", () => {
        useEncoding('minimal');
        documentCookieGetterSpy.mockReturnValue('token=ab+/cd==:x@y; text=a%20b%3Bc%25');

        expect(cookieService.get('token')).toEqual('ab+/cd==:x@y');
        expect(cookieService.get('text')).toEqual('a b;c%');
        expect(cookieService.getAll()).toEqual({ token: 'ab+/cd==:x@y', text: 'a b;c%' });
      });
      it('should use a custom codec for set(), get() and getAll()', () => {
        const codec = { encode: vi.fn((value: string) => btoa(value)), decode: vi.fn((value: string) => atob(value)) };
        useEncoding(codec);
        cookieService.set('greeting', 'hello');
        documentCookieGetterSpy.mockReturnValue('greeting=aGVsbG8=');

        expect(documentCookieSetterSpy).toHaveBeenCalledWith('greeting=aGVsbG8=;SameSite=Lax;');
        expect(cookieService.get('greeting')).toEqual('hello');
        expect(cookieService.getAll()).toEqual({ greeting: 'hello' });
        expect(codec.encode).toHaveBeenCalledWith('hello', 'greeting');
        expect(codec.decode).toHaveBeenCalledWith('aGVsbG8=', 'greeting');
      });
      it('should skip the write when a custom codec returns ";" or a control character', () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        useEncoding({ encode: (value) => value, decode: (value) => value });
        cookieService.set('a', 'x; Domain=evil.example');
        cookieService.set('b', 'x\ny');

        expect(documentCookieSetterSpy).not.toHaveBeenCalled();
        expect(warnSpy).toHaveBeenCalledTimes(2);
        warnSpy.mockRestore();
      });
      it('should return the raw value when a custom decode throws', () => {
        useEncoding({
          encode: (value) => value,
          decode: () => {
            throw new Error('cannot decode');
          },
        });
        documentCookieGetterSpy.mockReturnValue('a=raw');

        expect(cookieService.get('a')).toEqual('raw');
        expect(cookieService.getAll()).toEqual({ a: 'raw' });
      });
    });
  });
  describe('Platform server', () => {
    beforeAll(() => {
      platformId = ɵPLATFORM_SERVER_ID;
    });
    describe('#check', () => {
      it('should always return false ', () => {
        cookieService.set('foo', 'bar');

        expect(cookieService.check('foo')).toEqual(false);
        expect(cookieService.check('bar')).toEqual(false);
      });
    });
    describe('#get', () => {
      it('should always return empty string', () => {
        cookieService.set('foo', 'bar');

        expect(cookieService.get('foo')).toEqual('');
        expect(cookieService.get('bar')).toEqual('');
      });
    });
    describe('#getAll', () => {
      it('should always return empty object', () => {
        cookieService.set('foo', 'bar');

        expect(cookieService.getAll()).toEqual({});
      });
    });
    describe('#set', () => {
      it('should not set cookie', () => {
        cookieService.set('foo', 'bar');

        expect(documentCookieSetterSpy).not.toHaveBeenCalled();
      });
    });
    describe('#delete', () => {
      it('should not invoke set method to delete cookie', () => {
        cookieService.delete('foo');

        expect(documentCookieSetterSpy).not.toHaveBeenCalled();
      });
    });
    describe('#deleteAll', () => {
      it('should not invoke delete method', () => {
        cookieService.deleteAll();

        expect(documentCookieSetterSpy).not.toHaveBeenCalled();
      });
    });
  });
});
