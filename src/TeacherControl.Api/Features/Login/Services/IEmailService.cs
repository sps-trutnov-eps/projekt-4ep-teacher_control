namespace TeacherControl.Api.Features.Login.Services;

public interface IEmailService
{
    Task SendConfirmationCodeAsync(string recipientEmail, string code, CancellationToken cancellationToken = default);
    Task SendPasswordResetCodeAsync(string recipientEmail, string code, CancellationToken cancellationToken = default);
}
