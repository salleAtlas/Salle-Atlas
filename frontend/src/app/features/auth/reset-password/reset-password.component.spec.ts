import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ResetPasswordComponent } from './reset-password.component';
import { AuthService } from '../../../core/services/auth.service';

describe('ResetPasswordComponent', () => {
  let component: ResetPasswordComponent;
  let fixture: ComponentFixture<ResetPasswordComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['resetPassword']);

    await TestBed.configureTestingModule({
      imports: [ResetPasswordComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (key: string) => (key === 'token' ? 'sample-reset-token' : null),
              },
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ResetPasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and read token from route', () => {
    expect(component).toBeTruthy();
    expect(component.token).toBe('sample-reset-token');
  });

  it('should reject when passwords do not match', () => {
    component.resetForm.setValue({
      password: 'newpassword123',
      confirmPassword: 'differentpassword',
    });

    component.onSubmit();

    expect(component.errorMessage).toBe('Les mots de passe ne correspondent pas.');
    expect(authServiceSpy.resetPassword).not.toHaveBeenCalled();
  });

  it('should call authService.resetPassword and show success message', () => {
    component.resetForm.setValue({
      password: 'newpassword123',
      confirmPassword: 'newpassword123',
    });

    authServiceSpy.resetPassword.and.returnValue(
      of({ message: 'Password has been reset successfully' })
    );

    component.onSubmit();

    expect(authServiceSpy.resetPassword).toHaveBeenCalledWith(
      'sample-reset-token',
      'newpassword123'
    );
    expect(component.successMessage).toBe('Password has been reset successfully');
    expect(component.isLoading).toBeFalse();
  });

  it('should display error message when reset fails', () => {
    component.resetForm.setValue({
      password: 'newpassword123',
      confirmPassword: 'newpassword123',
    });

    authServiceSpy.resetPassword.and.returnValue(
      throwError(() => ({ error: { error: 'Invalid or expired reset token' } }))
    );

    component.onSubmit();

    expect(component.isLoading).toBeFalse();
    expect(component.errorMessage).toBe('Invalid or expired reset token');
  });
});
