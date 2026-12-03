import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ForgotPasswordComponent } from './forgot-password.component';
import { AuthService } from '../../../core/services/auth.service';

describe('ForgotPasswordComponent', () => {
  let component: ForgotPasswordComponent;
  let fixture: ComponentFixture<ForgotPasswordComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['forgotPassword']);

    await TestBed.configureTestingModule({
      imports: [ForgotPasswordComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ForgotPasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have invalid form when empty', () => {
    expect(component.forgotForm.valid).toBeFalse();
  });

  it('should validate email format', () => {
    const email = component.forgotForm.get('email');
    email?.setValue('not-an-email');
    expect(email?.hasError('email')).toBeTrue();

    email?.setValue('alice@example.com');
    expect(email?.hasError('email')).toBeFalse();
  });

  it('should call authService.forgotPassword and show success message', () => {
    component.forgotForm.setValue({ email: 'alice@example.com' });
    authServiceSpy.forgotPassword.and.returnValue(
      of({ message: 'If an account exists with this email, a password reset link has been sent.' })
    );

    component.onSubmit();

    expect(authServiceSpy.forgotPassword).toHaveBeenCalledWith('alice@example.com');
    expect(component.isLoading).toBeFalse();
    expect(component.successMessage).toContain('reset link');
  });

  it('should show error message on failure', () => {
    component.forgotForm.setValue({ email: 'alice@example.com' });
    authServiceSpy.forgotPassword.and.returnValue(
      throwError(() => ({ error: { error: 'Server error' } }))
    );

    component.onSubmit();

    expect(component.isLoading).toBeFalse();
    expect(component.errorMessage).toBe('Server error');
  });
});
